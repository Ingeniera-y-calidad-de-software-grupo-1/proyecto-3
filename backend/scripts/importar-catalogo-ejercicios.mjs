#!/usr/bin/env node
/**
 * Script local idempotente para importar el catálogo de ejercicios desde gym_db local
 * hacia la API pública de producción (o un entorno local de prueba) respetando DDD,
 * autenticación por cookies HttpOnly, CSRF y permisos del rol PROFESOR.
 *
 * Uso:
 *   node backend/scripts/importar-catalogo-ejercicios.mjs --mode=dry-run
 *   node backend/scripts/importar-catalogo-ejercicios.mjs --mode=import
 *   node backend/scripts/importar-catalogo-ejercicios.mjs --mode=dry-run --url=https://proyecto-3-6jxg.onrender.com
 *
 * Garantías:
 * - Lee EXCLUSIVAMENTE la tabla `ejercicios` de la base local en modo READ ONLY.
 * - Nunca lee ni importa cuentas, contraseñas, alumnos, profesores, planes ni sesiones.
 * - Nunca escribe directamente en la base de producción: opera 100% vía HTTP API.
 * - Solicita credenciales del profesor por entrada interactiva ocultando la contraseña.
 * - Procesa secuencialmente (1 a 1) para respetar Render Free y Filess Free.
 * - Idempotente: detecta duplicados contra todo el catálogo remoto y nunca sobrescribe datos.
 */

import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import path from 'node:path';
import { execSync } from 'node:child_process';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar variables de conexión local desde backend/.env (y fallback a .env raíz)
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_PROD_URL = 'https://proyecto-3-6jxg.onrender.com';
const PAUSA_ENTRE_POST_MS = 150;

function parsearArgumentos(argv) {
  let mode = 'dry-run';
  let url = DEFAULT_PROD_URL;
  let correoArg = null;

  for (const arg of argv) {
    if (arg.startsWith('--mode=')) {
      mode = arg.slice('--mode='.length).trim().toLowerCase();
    } else if (arg === '--dry-run') {
      mode = 'dry-run';
    } else if (arg === '--import') {
      mode = 'import';
    } else if (arg.startsWith('--url=')) {
      url = arg.slice('--url='.length).trim();
    } else if (arg.startsWith('--correo=')) {
      correoArg = arg.slice('--correo='.length).trim();
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
Uso:
  node backend/scripts/importar-catalogo-ejercicios.mjs --mode=dry-run [--url=URL]
  node backend/scripts/importar-catalogo-ejercicios.mjs --mode=import  [--url=URL]

Opciones:
  --mode=dry-run   Simula la importación sin modificar datos en destino (por defecto).
  --mode=import    Ejecuta la importación efectiva vía API.
  --url=URL        URL base del servidor destino (por defecto: ${DEFAULT_PROD_URL}).
`);
      process.exit(0);
    }
  }

  if (mode !== 'dry-run' && mode !== 'import') {
    throw new Error(`Modo inválido "${mode}". Use --mode=dry-run o --mode=import.`);
  }

  const baseUrl = url.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(baseUrl)) {
    throw new Error(`URL destino inválida: "${baseUrl}". Debe iniciar con http:// o https://.`);
  }

  return { mode, baseUrl, correoArg };
}

function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function claveEjercicio(ej) {
  const nombreNorm = normalizarTexto(ej.nombre);
  const grupoNorm = normalizarTexto(ej.grupoMuscular);
  const modalidad = String(ej.modalidad ?? '').trim().toUpperCase();
  const admiteCarga = Boolean(ej.admiteCarga) ? '1' : '0';
  const convencion = ej.convencionCarga ? String(ej.convencionCarga).trim().toUpperCase() : '';
  return `${nombreNorm}|${grupoNorm}|${modalidad}|${admiteCarga}|${convencion}`;
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function solicitarCredencialesInteractivas(correoArg) {
  // Caso 1: terminal interactivo TTY real (oculta contraseña silenciando stdout)
  if (process.stdin.isTTY) {
    const leerVisible = (pregunta) =>
      new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        rl.question(pregunta, (resp) => {
          rl.close();
          resolve(resp.trim());
        });
      });

    const leerOculta = (pregunta) =>
      new Promise((resolve) => {
        let silenciado = false;
        const salidaSilenciada = new Writable({
          write(chunk, encoding, callback) {
            if (!silenciado) {
              process.stdout.write(chunk, encoding);
            }
            callback();
          },
        });
        const rl = readline.createInterface({
          input: process.stdin,
          output: salidaSilenciada,
          terminal: true,
        });
        rl.question(pregunta, (resp) => {
          rl.close();
          process.stdout.write('\n');
          resolve(resp);
        });
        silenciado = true;
      });

    const correo = correoArg || (await leerVisible('Correo del profesor en destino: '));
    const contrasena = await leerOculta('Contraseña del profesor (oculta): ');
    return { correo, contrasena };
  }

  // Caso 2: Git Bash / Mintty o stdin no-TTY (cola de líneas sin pérdida en lectura rápida)
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const colaLineas = [];
  const pendientes = [];
  let cerrado = false;

  rl.on('line', (linea) => {
    if (pendientes.length > 0) {
      const resolver = pendientes.shift();
      resolver(linea);
    } else {
      colaLineas.push(linea);
    }
  });
  rl.on('close', () => {
    cerrado = true;
    while (pendientes.length > 0) {
      const resolver = pendientes.shift();
      resolver('');
    }
  });

  const siguienteLinea = () => {
    if (colaLineas.length > 0) {
      return Promise.resolve(colaLineas.shift());
    }
    if (cerrado) {
      return Promise.resolve('');
    }
    return new Promise((resolve) => pendientes.push(resolve));
  };

  try {
    let correo = correoArg;
    if (!correo) {
      process.stdout.write('Correo del profesor en destino: ');
      correo = (await siguienteLinea()).trim();
    }

    let sttyUsado = false;
    try {
      execSync('stty -echo < /dev/tty', { stdio: 'ignore' });
      sttyUsado = true;
    } catch {
      sttyUsado = false;
    }

    process.stdout.write('Contraseña del profesor (oculta): ');
    let contrasena = '';
    try {
      contrasena = (await siguienteLinea()).replace(/\r$/, '');
    } finally {
      if (sttyUsado) {
        try {
          execSync('stty echo < /dev/tty', { stdio: 'ignore' });
        } catch {
          // ignorar
        }
        process.stdout.write('\n');
      }
    }

    return { correo, contrasena };
  } finally {
    rl.close();
  }
}

class ClienteApiGimnasio {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
    this.csrfToken = '';
  }

  actualizarCookiesDesdeRespuesta(res) {
    const setCookies =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : res.headers.get('set-cookie')
          ? [res.headers.get('set-cookie')]
          : [];

    for (const raw of setCookies) {
      if (!raw) continue;
      const par = raw.split(';')[0];
      const idx = par.indexOf('=');
      if (idx <= 0) continue;
      const nombre = par.slice(0, idx).trim();
      const valor = par.slice(idx + 1).trim();
      if (valor === '') {
        this.cookies.delete(nombre);
      } else {
        this.cookies.set(nombre, valor);
      }
    }
  }

  cabeceraCookie() {
    if (this.cookies.size === 0) return '';
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  async solicitar(ruta, opciones = {}) {
    const metodo = (opciones.method ?? 'GET').toUpperCase();
    const headers = {
      Accept: 'application/json',
      ...(opciones.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    };

    const cookieHeader = this.cabeceraCookie();
    if (cookieHeader) {
      headers.Cookie = cookieHeader;
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(metodo) && this.csrfToken) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const res = await fetch(`${this.baseUrl}${ruta}`, {
      method: metodo,
      headers,
      body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
    });

    this.actualizarCookiesDesdeRespuesta(res);

    const texto = await res.text();
    let json = null;
    try {
      json = texto ? JSON.parse(texto) : null;
    } catch {
      json = null;
    }

    return { status: res.status, ok: res.ok, json, texto };
  }

  async iniciarSesionProfesor(correo, contrasena) {
    const resCsrf = await this.solicitar('/api/auth/csrf', { method: 'GET' });
    if (!resCsrf.ok || !resCsrf.json?.csrfToken) {
      throw new Error(
        `No se pudo obtener token CSRF en ${this.baseUrl}/api/auth/csrf (HTTP ${resCsrf.status}).`,
      );
    }
    this.csrfToken = resCsrf.json.csrfToken;

    const resLogin = await this.solicitar('/api/auth/login', {
      method: 'POST',
      body: { correo, contrasena },
    });

    if (!resLogin.ok || !resLogin.json?.cuenta) {
      const msg = resLogin.json?.mensaje || `HTTP ${resLogin.status}`;
      throw new Error(`Error de autenticación: ${msg}`);
    }

    if (resLogin.json.csrfToken) {
      this.csrfToken = resLogin.json.csrfToken;
    }

    const cuenta = resLogin.json.cuenta;
    if (cuenta.rol !== 'PROFESOR') {
      await this.cerrarSesion();
      throw new Error(
        `La cuenta autenticada tiene rol "${cuenta.rol}". El catálogo (/api/ejercicios) requiere una cuenta activa con rol PROFESOR.`,
      );
    }

    return cuenta;
  }

  async cerrarSesion() {
    try {
      if (this.cookies.size > 0) {
        await this.solicitar('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // cierre silencioso al finalizar
    }
  }

  async listarCatalogoCompleto() {
    const acumulados = [];
    const idsVistos = new Set();
    let pagina = 1;

    // Soporta tanto respuesta sin paginar ({ ejercicios: [...] }) como paginada ({ items, totalPaginas })
    while (true) {
      const query = pagina === 1 ? '' : `?pagina=${pagina}`;
      const res = await this.solicitar(`/api/ejercicios${query}`, { method: 'GET' });
      if (!res.ok) {
        const msg = res.json?.mensaje || `HTTP ${res.status}`;
        throw new Error(`No se pudo consultar el catálogo remoto (página ${pagina}): ${msg}`);
      }

      const lista = Array.isArray(res.json?.ejercicios)
        ? res.json.ejercicios
        : Array.isArray(res.json?.items)
          ? res.json.items
          : [];

      let nuevos = 0;
      for (const item of lista) {
        if (!idsVistos.has(item.id)) {
          idsVistos.add(item.id);
          acumulados.push(item);
          nuevos += 1;
        }
      }

      const totalPaginas =
        typeof res.json?.totalPaginas === 'number' ? res.json.totalPaginas : 1;
      if (pagina >= totalPaginas || nuevos === 0) {
        break;
      }
      pagina += 1;
    }

    return acumulados;
  }

  async crearEjercicio(payload) {
    const res = await this.solicitar('/api/ejercicios', {
      method: 'POST',
      body: payload,
    });
    if (!res.ok || !res.json?.ejercicio) {
      const msg = res.json?.mensaje || `HTTP ${res.status}`;
      const codigo = res.json?.codigo ? `[${res.json.codigo}] ` : '';
      throw new Error(`${codigo}${msg}`);
    }
    return res.json.ejercicio;
  }

  async desactivarEjercicio(ejercicioId) {
    const res = await this.solicitar(`/api/ejercicios/${encodeURIComponent(ejercicioId)}/desactivar`, {
      method: 'PATCH',
    });
    if (!res.ok) {
      const msg = res.json?.mensaje || `HTTP ${res.status}`;
      const codigo = res.json?.codigo ? `[${res.json.codigo}] ` : '';
      throw new Error(`${codigo}${msg}`);
    }
    return res.json?.ejercicio ?? null;
  }
}

async function leerEjerciciosLocalesSoloLectura() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = parseInt(process.env.DB_PORT || '3307', 10);
  const user = process.env.DB_USER || 'gym_user';
  const password = process.env.DB_PASSWORD || 'gym_password';
  const database = process.env.DB_NAME || 'gym_db';

  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
  });

  try {
    // Garantiza conexión estrictamente de solo lectura sobre gym_db local
    await conn.query('SET SESSION TRANSACTION READ ONLY');

    const [rows] = await conn.query(`
      SELECT
        id,
        nombre,
        grupo_muscular,
        modalidad,
        admite_carga,
        convencion_carga,
        indicaciones,
        video_id,
        activo
      FROM ejercicios
      ORDER BY nombre_normalizado ASC, id ASC
    `);

    return rows.map((row) => ({
      idLocal: row.id,
      nombre: row.nombre,
      grupoMuscular: row.grupo_muscular,
      modalidad: row.modalidad,
      admiteCarga: Boolean(row.admite_carga),
      convencionCarga: row.convencion_carga ?? null,
      indicaciones: row.indicaciones ?? null,
      videoId: row.video_id ?? null,
      urlVideo: row.video_id ? `https://www.youtube.com/watch?v=${row.video_id}` : null,
      activo: Boolean(row.activo),
    }));
  } finally {
    await conn.end();
  }
}

async function main() {
  const { mode, baseUrl, correoArg } = parsearArgumentos(process.argv.slice(2));
  const esDryRun = mode === 'dry-run';

  console.log('===================================================================');
  console.log(' Importador de Catálogo de Ejercicios (gym_db local -> API remota)');
  console.log('===================================================================');
  console.log(`Modo:         ${esDryRun ? 'DRY-RUN (simulación sin escrituras)' : 'IMPORT (importación efectiva)'}`);
  console.log(`Destino API:  ${baseUrl}`);
  console.log(`Origen BD:    ${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || '3307'}/${process.env.DB_NAME || 'gym_db'} (SOLO LECTURA)`);
  console.log('');

  // 1. Leer ejercicios locales en modo solo lectura
  const ejerciciosLocales = await leerEjerciciosLocalesSoloLectura();
  console.log(`[1/4] Ejercicios leídos desde gym_db local: ${ejerciciosLocales.length}`);

  if (ejerciciosLocales.length === 0) {
    console.log('No hay ejercicios para importar en la base local. Finalizando.');
    return;
  }

  // 2. Solicitar credenciales del profesor (sin guardar ni mostrar contraseña)
  let { correo, contrasena } = await solicitarCredencialesInteractivas(correoArg);
  if (!correo) {
    throw new Error('Debe ingresar el correo de una cuenta PROFESOR activa.');
  }
  if (!contrasena) {
    throw new Error('Debe ingresar la contraseña del profesor.');
  }

  const cliente = new ClienteApiGimnasio(baseUrl);

  try {
    console.log('[2/4] Autenticando cuenta de profesor en destino...');
    const cuenta = await cliente.iniciarSesionProfesor(correo, contrasena);
    // Limpiar referencia local a la contraseña inmediatamente tras autenticar
    contrasena = '';
    console.log(`      Sesión iniciada como ${cuenta.nombre} (${cuenta.rol}).`);

    // 3. Consultar catálogo completo en destino para detección de duplicados
    console.log('[3/4] Consultando catálogo existente en destino...');
    const ejerciciosRemotos = await cliente.listarCatalogoCompleto();
    console.log(`      Ejercicios ya presentes en destino: ${ejerciciosRemotos.length}`);

    const clavesExistentes = new Set(ejerciciosRemotos.map((e) => claveEjercicio(e)));
    const nombresExistentes = new Set(ejerciciosRemotos.map((e) => normalizarTexto(e.nombre)));

    const resumen = {
      encontrados: ejerciciosLocales.length,
      importados: 0,
      desactivados: 0,
      omitidos: 0,
      duplicados: 0,
      errores: [],
    };

    // 4. Procesamiento estrictamente secuencial (1 a 1)
    console.log(
      `[4/4] ${esDryRun ? 'Simulando' : 'Ejecutando'} procesamiento secuencial de ${ejerciciosLocales.length} ejercicio(s)...`,
    );

    for (let i = 0; i < ejerciciosLocales.length; i += 1) {
      const ej = ejerciciosLocales[i];
      const clave = claveEjercicio(ej);
      const nombreNorm = normalizarTexto(ej.nombre);
      const prefijo = `  [${i + 1}/${ejerciciosLocales.length}] "${ej.nombre}" (${ej.grupoMuscular})`;

      if (clavesExistentes.has(clave) || nombresExistentes.has(nombreNorm)) {
        resumen.duplicados += 1;
        resumen.omitidos += 1;
        console.log(`${prefijo} -> OMITIDO (duplicado ya existente en destino)`);
        continue;
      }

      const payload = {
        nombre: ej.nombre,
        grupoMuscular: ej.grupoMuscular,
        modalidad: ej.modalidad,
        admiteCarga: ej.admiteCarga,
        convencionCarga: ej.admiteCarga ? ej.convencionCarga : null,
        indicaciones: ej.indicaciones,
        urlVideo: ej.urlVideo,
      };

      if (esDryRun) {
        clavesExistentes.add(clave);
        nombresExistentes.add(nombreNorm);
        resumen.importados += 1;
        const notaEstado = ej.activo ? 'activo' : 'inactivo (se desactivaría vía PATCH)';
        const notaVideo = ej.videoId ? `video=${ej.videoId}` : 'sin video';
        console.log(`${prefijo} -> [DRY-RUN] Se importaría (${ej.modalidad}, ${notaVideo}, ${notaEstado})`);
        continue;
      }

      try {
        const creado = await cliente.crearEjercicio(payload);
        clavesExistentes.add(clave);
        nombresExistentes.add(nombreNorm);
        resumen.importados += 1;

        if (!ej.activo) {
          await cliente.desactivarEjercicio(creado.id);
          resumen.desactivados += 1;
          console.log(`${prefijo} -> IMPORTADO y DESACTIVADO (id=${creado.id})`);
        } else {
          console.log(`${prefijo} -> IMPORTADO (id=${creado.id})`);
        }

        await esperar(PAUSA_ENTRE_POST_MS);
      } catch (err) {
        const mensaje = err instanceof Error ? err.message : String(err);
        resumen.errores.push({ nombre: ej.nombre, error: mensaje });
        console.error(`${prefijo} -> ERROR: ${mensaje}`);
      }
    }

    console.log('');
    console.log('===================================================================');
    console.log(` RESUMEN (${esDryRun ? 'SIMULACIÓN DRY-RUN' : 'IMPORTACIÓN EFECTIVA'})`);
    console.log('===================================================================');
    console.log(` Ejercicios encontrados en gym_db:    ${resumen.encontrados}`);
    console.log(` Ejercicios ${esDryRun ? 'a importar' : 'importados'}:              ${resumen.importados}`);
    if (!esDryRun && resumen.desactivados > 0) {
      console.log(` Ejercicios preservados inactivos:    ${resumen.desactivados}`);
    }
    console.log(` Ejercicios omitidos:                 ${resumen.omitidos}`);
    console.log(` Duplicados detectados:               ${resumen.duplicados}`);
    console.log(` Errores encontrados:                 ${resumen.errores.length}`);
    console.log('===================================================================');

    if (resumen.errores.length > 0) {
      console.error('\nDetalle de errores:');
      for (const e of resumen.errores) {
        console.error(` - ${e.nombre}: ${e.error}`);
      }
      process.exitCode = 1;
    }
  } finally {
    await cliente.cerrarSesion();
  }
}

main().catch((err) => {
  console.error('\nError fatal en el importador:', err instanceof Error ? err.message : err);
  process.exit(1);
});
