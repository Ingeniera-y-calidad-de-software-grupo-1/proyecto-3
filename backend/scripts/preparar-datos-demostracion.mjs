#!/usr/bin/env node
/**
 * Script local idempotente para preparar los datos de demostración de la defensa
 * universitaria del Proyecto 3 contra la API pública existente.
 *
 * Restricciones respetadas:
 * - Consume exclusivamente la API pública HTTP existente (cookies HttpOnly + CSRF).
 * - Nunca accede directamente a la base de datos ni ejecuta SQL.
 * - Nunca almacena, hardcodea ni registra contraseñas en código, argumentos ni logs.
 * - Procesa todas las solicitudes secuencialmente para respetar Render Free y Filess Free.
 * - Soporta --mode=dry-run (por defecto) y --mode=import.
 *
 * Uso:
 *   node backend/scripts/preparar-datos-demostracion.mjs --mode=dry-run --url=https://proyecto-3-6jxg.onrender.com
 *   node backend/scripts/preparar-datos-demostracion.mjs --mode=import --url=https://proyecto-3-6jxg.onrender.com
 */

import { execSync } from 'node:child_process';
import readline from 'node:readline';

const URL_PRODUCCION_DEFECTO = 'https://proyecto-3-6jxg.onrender.com';
const DELAY_ENTRE_PETICIONES_MS_DEFECTO = 150;

// ============================================================================
// Definición de datos de demostración (sin contraseñas)
// ============================================================================

const CORRECCIONES_ORTOGRAFICAS = [
  { buscar: /peso\s+muerton\s+tandem/gi, reemplazar: 'Peso muerto tándem', campo: 'nombre' },
  { buscar: /hip\s+trust/gi, reemplazar: 'Hip thrust', campo: 'nombre' },
  { buscar: /sentadilla\s+zumo/gi, reemplazar: 'Sentadilla sumo', campo: 'nombre' },
  { buscar: /izquiotibiales/gi, reemplazar: 'Isquiotibiales', campo: 'ambos' },
];

const PROFESOR_VALENTINA = {
  nombre: 'Valentina Rodríguez',
  correo: 'valentina.profesor@example.com',
};

const ALUMNOS_DEMO = {
  pablo: {
    nombre: 'Pablo Maschio',
    correo: 'pablo.alumno@example.com',
    objetivo: 'Hipertrofia muscular',
    profesorKey: 'juancito',
    mediciones: [
      { diasAtras: 28, pesoKg: 74.2 },
      { diasAtras: 21, pesoKg: 74.8 },
      { diasAtras: 14, pesoKg: 75.3 },
      { diasAtras: 7, pesoKg: 75.9 },
      { diasAtras: 0, pesoKg: 76.4 },
    ],
  },
  santiago: {
    nombre: 'Santiago Fernández',
    correo: 'santiago.alumno@example.com',
    objetivo: 'Mejora de fuerza',
    profesorKey: 'juancito',
    mediciones: [
      { diasAtras: 21, pesoKg: 81.5 },
      { diasAtras: 14, pesoKg: 82.0 },
      { diasAtras: 7, pesoKg: 82.3 },
      { diasAtras: 0, pesoKg: 82.8 },
    ],
  },
  camila: {
    nombre: 'Camila González',
    correo: 'camila.alumno@example.com',
    objetivo: 'Acondicionamiento físico',
    profesorKey: 'valentina',
    mediciones: [
      { diasAtras: 21, pesoKg: 65.2 },
      { diasAtras: 14, pesoKg: 64.9 },
      { diasAtras: 7, pesoKg: 64.5 },
      { diasAtras: 0, pesoKg: 64.1 },
    ],
  },
};

const NOMBRES_PLANES = {
  pabloPublicado: 'Plan de hipertrofia - Pablo',
  pabloBorrador: 'Borrador bloque fuerza - Pablo',
  santiagoPublicado: 'Plan de fuerza - Santiago',
  camilaPublicado: 'Plan de acondicionamiento - Camila',
};

// ============================================================================
// Parseo de argumentos CLI
// ============================================================================

function parsearArgumentos(argv) {
  const opciones = {
    mode: 'dry-run',
    url: URL_PRODUCCION_DEFECTO,
    delayMs: DELAY_ENTRE_PETICIONES_MS_DEFECTO,
    help: false,
  };

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      opciones.help = true;
    } else if (arg.startsWith('--mode=')) {
      opciones.mode = arg.slice('--mode='.length).trim().toLowerCase();
    } else if (arg.startsWith('--url=')) {
      opciones.url = arg.slice('--url='.length).trim().replace(/\/+$/, '');
    } else if (arg.startsWith('--delay-ms=')) {
      const parsed = Number.parseInt(arg.slice('--delay-ms='.length), 10);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        opciones.delayMs = parsed;
      }
    } else {
      throw new Error(`Argumento no reconocido: ${arg}. Usá --help para ver las opciones.`);
    }
  }

  if (opciones.mode !== 'dry-run' && opciones.mode !== 'import') {
    throw new Error(`Modo inválido "${opciones.mode}". Valores permitidos: dry-run, import.`);
  }

  if (!opciones.url.startsWith('http://') && !opciones.url.startsWith('https://')) {
    throw new Error(`URL inválida "${opciones.url}". Debe comenzar con http:// o https://.`);
  }

  return opciones;
}

function imprimirAyuda() {
  console.log(`
Uso:
  node backend/scripts/preparar-datos-demostracion.mjs [opciones]

Opciones:
  --mode=dry-run|import   Modo de ejecución (por defecto: dry-run).
  --url=<URL>             URL base de la API (por defecto: ${URL_PRODUCCION_DEFECTO}).
  --delay-ms=<ms>         Pausa entre peticiones HTTP (por defecto: ${DELAY_ENTRE_PETICIONES_MS_DEFECTO}).
  --help, -h              Muestra esta ayuda.

Notas de seguridad:
  - Las credenciales se solicitan interactivamente por terminal (contraseñas ocultas).
  - No se acepta ni registra ninguna contraseña por argumentos de línea de comandos.
`);
}

// ============================================================================
// Entrada interactiva segura (compatible con TTY, Git Bash / Mintty y pipes)
// ============================================================================

function crearLectorInteractivo() {
  const esTTY = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const colaLineas = [];
  const pendientes = [];
  let cerrado = false;
  let rl = null;

  if (!esTTY) {
    rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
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
  }

  function leerLineaNoTTY(etiqueta) {
    process.stdout.write(etiqueta);
    if (colaLineas.length > 0) {
      return Promise.resolve(colaLineas.shift());
    }
    if (cerrado) {
      return Promise.resolve('');
    }
    return new Promise((resolve) => {
      pendientes.push(resolve);
    });
  }

  async function preguntarTexto(etiqueta) {
    if (!esTTY) {
      return (await leerLineaNoTTY(etiqueta)).trim();
    }
    const interfaz = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise((resolve) => {
      interfaz.question(etiqueta, (respuesta) => {
        interfaz.close();
        resolve(respuesta.trim());
      });
    });
  }

  async function preguntarOculto(etiqueta) {
    if (!esTTY) {
      let sttyUsado = false;
      try {
        execSync('stty -echo < /dev/tty', { stdio: 'ignore' });
        sttyUsado = true;
      } catch {
        sttyUsado = false;
      }
      try {
        return (await leerLineaNoTTY(etiqueta)).replace(/\r?\n$/, '');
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
    }

    return new Promise((resolve, reject) => {
      process.stdout.write(etiqueta);
      const stdin = process.stdin;
      const modoRawPrevio = stdin.isRaw;
      let valor = '';

      const finalizar = (err) => {
        stdin.removeListener('data', alRecibirDatos);
        if (typeof stdin.setRawMode === 'function') {
          stdin.setRawMode(Boolean(modoRawPrevio));
        }
        stdin.pause();
        process.stdout.write('\n');
        if (err) reject(err);
        else resolve(valor);
      };

      const alRecibirDatos = (chunk) => {
        const texto = chunk.toString('utf8');
        for (const ch of texto) {
          if (ch === '\u0003') {
            finalizar(new Error('Operación cancelada por el usuario (Ctrl+C).'));
            return;
          }
          if (ch === '\r' || ch === '\n') {
            finalizar(null);
            return;
          }
          if (ch === '\u007f' || ch === '\b') {
            if (valor.length > 0) valor = valor.slice(0, -1);
            continue;
          }
          valor += ch;
        }
      };

      stdin.resume();
      if (typeof stdin.setRawMode === 'function') {
        stdin.setRawMode(true);
      }
      stdin.on('data', alRecibirDatos);
    });
  }

  function cerrar() {
    if (rl) rl.close();
  }

  return { preguntarTexto, preguntarOculto, cerrar };
}

async function solicitarTodasLasCredenciales() {
  const lector = crearLectorInteractivo();
  try {
    console.log('\n--- Credenciales requeridas (no se guardan ni se muestran en logs) ---');
    const adminCorreo = await lector.preguntarTexto('Correo del ADMINISTRADOR existente: ');
    const adminContrasena = await lector.preguntarOculto('Contraseña del ADMINISTRADOR (oculta): ');

    const profCorreo = await lector.preguntarTexto('Correo del PROFESOR existente (juancito): ');
    const profContrasena = await lector.preguntarOculto('Contraseña del PROFESOR existente (oculta): ');

    const demoContrasena = await lector.preguntarOculto(
      'Contraseña inicial para las nuevas cuentas de demostración (Valentina y alumnos, mín. 8 caracteres, oculta): ',
    );
    const demoContrasenaConfirm = await lector.preguntarOculto(
      'Confirmar contraseña para las nuevas cuentas de demostración (oculta): ',
    );

    if (!adminCorreo || !adminContrasena) {
      throw new Error('Debés ingresar correo y contraseña del administrador.');
    }
    if (!profCorreo || !profContrasena) {
      throw new Error('Debés ingresar correo y contraseña del profesor existente.');
    }
    if (!demoContrasena || demoContrasena.length < 8) {
      throw new Error('La contraseña para las cuentas de demostración debe tener al menos 8 caracteres.');
    }
    if (demoContrasena !== demoContrasenaConfirm) {
      throw new Error('La confirmación de la contraseña para las cuentas de demostración no coincide.');
    }

    return {
      admin: { correo: adminCorreo, contrasena: adminContrasena },
      juancito: { correo: profCorreo, contrasena: profContrasena },
      demoContrasena,
    };
  } finally {
    lector.cerrar();
  }
}

// ============================================================================
// Cliente HTTP reutilizando cookies + CSRF de importar-catalogo-ejercicios.mjs
// ============================================================================

function esperar(ms) {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

class ClienteApiGimnasio {
  constructor(urlBase, delayMs = DELAY_ENTRE_PETICIONES_MS_DEFECTO) {
    this.urlBase = urlBase.replace(/\/+$/, '');
    this.delayMs = delayMs;
    this.cookies = new Map();
    this.tokenCsrf = null;
    this.sesionActiva = false;
  }

  actualizarCookiesDesdeRespuesta(respuesta) {
    const encabezados =
      typeof respuesta.headers.getSetCookie === 'function'
        ? respuesta.headers.getSetCookie()
        : respuesta.headers.get('set-cookie')
          ? [respuesta.headers.get('set-cookie')]
          : [];

    for (const linea of encabezados) {
      if (!linea) continue;
      const [par] = linea.split(';');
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

  encabezadoCookie() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  async peticion(metodo, ruta, cuerpo) {
    await esperar(this.delayMs);
    const headers = { Accept: 'application/json' };
    const cookieHeader = this.encabezadoCookie();
    if (cookieHeader) headers.Cookie = cookieHeader;

    const esMutacion = metodo !== 'GET' && metodo !== 'HEAD';
    if (esMutacion && this.tokenCsrf) {
      headers['x-csrf-token'] = this.tokenCsrf;
    }

    let body;
    if (cuerpo !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(cuerpo);
    }

    const respuesta = await fetch(`${this.urlBase}${ruta}`, {
      method: metodo,
      headers,
      body,
    });

    this.actualizarCookiesDesdeRespuesta(respuesta);
    const texto = await respuesta.text();
    let json = null;
    if (texto) {
      try {
        json = JSON.parse(texto);
      } catch {
        json = { mensaje: texto.slice(0, 300) };
      }
    }

    return { ok: respuesta.ok, status: respuesta.status, data: json };
  }

  async iniciarSesion(correo, contrasena) {
    this.cookies.clear();
    this.tokenCsrf = null;
    this.sesionActiva = false;

    const csrfRes = await this.peticion('GET', '/api/auth/csrf');
    const csrfInicial = csrfRes.data?.csrfToken ?? csrfRes.data?.token;
    if (!csrfRes.ok || !csrfInicial) {
      throw new Error(`No se pudo obtener token CSRF (HTTP ${csrfRes.status}).`);
    }
    this.tokenCsrf = csrfInicial;

    const loginRes = await this.peticion('POST', '/api/auth/login', { correo, contrasena });
    if (!loginRes.ok) {
      const detalle = loginRes.data?.mensaje || loginRes.data?.message || `HTTP ${loginRes.status}`;
      throw new Error(`Error al iniciar sesión con ${correo}: ${detalle}`);
    }

    const csrfPost = await this.peticion('GET', '/api/auth/csrf');
    const csrfNuevo = csrfPost.data?.csrfToken ?? csrfPost.data?.token;
    if (csrfPost.ok && csrfNuevo) {
      this.tokenCsrf = csrfNuevo;
    }

    this.sesionActiva = true;
    return loginRes.data?.cuenta ?? loginRes.data;
  }

  async cerrarSesion() {
    if (!this.sesionActiva) return;
    try {
      await this.peticion('POST', '/api/auth/logout');
    } catch {
      // Ignoramos errores de cierre para no ocultar errores previos
    } finally {
      this.cookies.clear();
      this.tokenCsrf = null;
      this.sesionActiva = false;
    }
  }
}

async function conSesion(urlBase, delayMs, correo, contrasena, fn) {
  const cliente = new ClienteApiGimnasio(urlBase, delayMs);
  const cuenta = await cliente.iniciarSesion(correo, contrasena);
  try {
    return await fn(cliente, cuenta);
  } finally {
    await cliente.cerrarSesion();
  }
}

// ============================================================================
// Utilidades de fechas (Argentina) y texto
// ============================================================================

function obtenerFechaHoyArgentina() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const y = partes.find((p) => p.type === 'year')?.value;
  const m = partes.find((p) => p.type === 'month')?.value;
  const d = partes.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function sumarDiasFecha(fechaIso, deltaDias) {
  const [y, m, d] = fechaIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDias));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function normalizarClave(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function aplicarCorreccionesTexto(texto, campo) {
  let resultado = String(texto ?? '');
  for (const regla of CORRECCIONES_ORTOGRAFICAS) {
    if (regla.campo === campo || regla.campo === 'ambos') {
      resultado = resultado.replace(regla.buscar, regla.reemplazar);
    }
  }
  return resultado;
}

function describirErrorHttp(res) {
  const msg = res.data?.mensaje || res.data?.message || JSON.stringify(res.data ?? {});
  return `HTTP ${res.status}: ${msg}`;
}

// ============================================================================
// Catálogo remoto y resolución de ejercicios
// ============================================================================

async function obtenerCatalogoCompleto(cliente) {
  const todos = [];
  const idsVistos = new Set();
  let pagina = 1;
  while (true) {
    const query = pagina === 1 ? '' : `?pagina=${pagina}`;
    const res = await cliente.peticion('GET', `/api/ejercicios${query}`);
    if (!res.ok) {
      throw new Error(`No se pudo consultar el catálogo de ejercicios (${describirErrorHttp(res)}).`);
    }
    const items = Array.isArray(res.data?.ejercicios)
      ? res.data.ejercicios
      : Array.isArray(res.data?.items)
        ? res.data.items
        : [];
    let nuevos = 0;
    for (const item of items) {
      if (!idsVistos.has(item.id)) {
        idsVistos.add(item.id);
        todos.push(item);
        nuevos += 1;
      }
    }
    const totalPaginas = Number(res.data?.totalPaginas ?? 1);
    if (pagina >= totalPaginas || nuevos === 0) break;
    pagina += 1;
  }
  return todos;
}

function crearResolutorEjercicios(catalogo) {
  const porNombre = new Map();
  const activos = catalogo.filter((ej) => ej.activo !== false);

  for (const ej of activos) {
    porNombre.set(normalizarClave(ej.nombre), ej);
    const nombreCorregido = aplicarCorreccionesTexto(ej.nombre, 'nombre');
    porNombre.set(normalizarClave(nombreCorregido), ej);
  }

  function resolver(candidatos, grupoFallback = null) {
    const lista = Array.isArray(candidatos) ? candidatos : [candidatos];
    for (const nombre of lista) {
      const encontrado = porNombre.get(normalizarClave(nombre));
      if (encontrado) return encontrado;
    }
    if (grupoFallback) {
      const claveGrupo = normalizarClave(grupoFallback);
      const porGrupo = activos.find((ej) => normalizarClave(ej.grupoMuscular).includes(claveGrupo));
      if (porGrupo) return porGrupo;
    }
    throw new Error(
      `No se encontró ninguno de los ejercicios esperados en el catálogo remoto: ${lista.join(', ')}`,
    );
  }

  return { resolver };
}

// ============================================================================
// Constructores de planes de entrenamiento (usando ejercicios reales del catálogo)
// ============================================================================

function construirPlanPabloPublicado(catalogo, fechaInicio) {
  const { resolver } = crearResolutorEjercicios(catalogo);
  const ej = (nombres, grupo) => resolver(nombres, grupo);

  const ocurrencia = (nombres, bloque, cargaKg, grupo) => {
    const item = ej(nombres, grupo);
    return {
      ejercicioId: item.id,
      bloque,
      cargaKg: item.admiteCarga ? cargaKg : null,
      descansoSegundos: 30,
    };
  };

  const calentamiento = (nombres, reps, nota, grupo) => {
    const item = ej(nombres, grupo);
    return {
      ejercicioId: item.id,
      cantidadSeries: 2,
      repeticionesPrescritas: reps,
      notaCalentamiento: nota,
    };
  };

  return {
    nombre: NOMBRES_PLANES.pabloPublicado,
    modalidad: 'CIRCUITO_SEMANAL',
    objetivoEntrenamiento: 'Hipertrofia muscular',
    preparacionFisica: 'Progresión semanal de volumen e intensidad en bloques E1 y E2',
    fechaInicioPropuesta: fechaInicio,
    semanas: 4,
    configuracionEstructuras: [
      {
        estructura: 'E1',
        micropausaSegundos: 30,
        macropausaSegundos: 120,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 10, rirObjetivo: 3 },
          { semana: 2, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
          { semana: 3, vueltas: 4, repeticiones: 8, rirObjetivo: 2 },
          { semana: 4, vueltas: 4, repeticiones: 8, rirObjetivo: 1 },
        ],
      },
      {
        estructura: 'E2',
        micropausaSegundos: 30,
        macropausaSegundos: 90,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 12, rirObjetivo: 3 },
          { semana: 2, vueltas: 3, repeticiones: 12, rirObjetivo: 2 },
          { semana: 3, vueltas: 4, repeticiones: 10, rirObjetivo: 2 },
          { semana: 4, vueltas: 4, repeticiones: 10, rirObjetivo: 1 },
        ],
      },
    ],
    dias: [
      // Día 1: Espalda y bíceps
      {
        calentamiento: [
          calentamiento('aduccion escapular en maquina', 15, 'Activación escapular controlada', 'espalda'),
          calentamiento('flexion de codo en trx', 12, 'Movilidad de codo y tracción suave', 'biceps'),
        ],
        ocurrencias: [
          ocurrencia('jalon al pecho toma prona amplia', 'E1', 50, 'espalda'),
          ocurrencia('remo con barra toma prona', 'E1', 45, 'espalda'),
          ocurrencia('remo desde polea baja toma neutra', 'E1', 45, 'espalda'),
          ocurrencia('pull over en polea con soga', 'E2', 25, 'espalda'),
          ocurrencia('flexion de codo con barra W toma supina', 'E2', 25, 'biceps'),
          ocurrencia('flexion de codo con mancuernas toma neutra', 'E2', 12, 'biceps'),
        ],
      },
      // Día 2: Piernas y glúteos
      {
        calentamiento: [
          calentamiento('abduccion de cadera desde polea', 15, 'Activación de glúteo medio', 'abductores'),
          calentamiento('aduccion de cadera en maquina', 15, 'Activación progresiva de aductores', 'aductores'),
        ],
        ocurrencias: [
          ocurrencia('sentadilla con barra libre', 'E1', 70, 'cuadriceps'),
          ocurrencia('prensa mas flexion plantar', 'E1', 120, 'cuadriceps'),
          ocurrencia(['Peso muerto tándem', 'peso muerton tandem'], 'E1', 40, 'isquiotibiales'),
          ocurrencia(['Hip thrust con corebag unilateral', 'hip trust con corebag unilateral'], 'E2', 20, 'isquiotibiales'),
          ocurrencia('extension de rodillas en maquina unilateral', 'E2', 30, 'cuadriceps'),
          ocurrencia('extension de cadera desde polea mas rotacion', 'E2', 15, 'gluteo'),
        ],
      },
      // Día 3: Pecho, hombros y tríceps
      {
        calentamiento: [
          calentamiento('flexiones de brazos en barra anclada', 12, 'Activación de empuje horizontal', 'pectoral'),
          calentamiento('vuelo frontal toma neutro con soga', 15, 'Movilidad y activación de hombros', 'hombros'),
        ],
        ocurrencias: [
          ocurrencia('press banco inclinado con barra', 'E1', 55, 'pectoral'),
          ocurrencia('apertura en banco plano con mancuernas', 'E1', 16, 'pectoral'),
          ocurrencia('press arnold en sedestacion', 'E1', 14, 'hombros'),
          ocurrencia('extension de codo unilateral trasnuca en polea', 'E2', 15, 'triceps'),
          ocurrencia('flexion de codo con barra w toma prona', 'E2', 20, 'antebrazo'),
          ocurrencia('curl up en V con carga', 'E2', 10, 'core'),
        ],
      },
      // Día 4: Trabajo combinado
      {
        calentamiento: [
          calentamiento('puente frontal + rotaciones en fitball', 10, 'Estabilidad de zona media', 'core'),
          calentamiento('en sedestacion flexion plantar en smith', 15, 'Activación de tobillo y gemelos', 'gemelos'),
        ],
        ocurrencias: [
          ocurrencia(['Sentadilla sumo en maquina hack', 'sentadilla zumo en maquina hack'], 'E1', 80, 'cuadriceps'),
          ocurrencia('jalon al pecho toma neutra', 'E1', 50, 'espalda'),
          ocurrencia('remo t toma supina', 'E1', 40, 'espalda'),
          ocurrencia('subida al cajon alterna con carga', 'E2', 14, 'cuadriceps'),
          ocurrencia('remo alterno con mancuernas', 'E2', 18, 'espalda'),
          ocurrencia('sentadilla en multipower', 'E2', 60, 'cuadriceps'),
        ],
      },
    ],
  };
}

function construirPlanPabloBorrador(catalogo, fechaInicioPosterior) {
  const { resolver } = crearResolutorEjercicios(catalogo);
  const ocurrencia = (nombres, bloque, cargaKg, grupo) => {
    const item = resolver(nombres, grupo);
    return {
      ejercicioId: item.id,
      bloque,
      cargaKg: item.admiteCarga ? cargaKg : null,
      descansoSegundos: 30,
    };
  };
  const calentamiento = (nombres, reps, nota, grupo) => {
    const item = resolver(nombres, grupo);
    return {
      ejercicioId: item.id,
      cantidadSeries: 2,
      repeticionesPrescritas: reps,
      notaCalentamiento: nota,
    };
  };

  return {
    nombre: NOMBRES_PLANES.pabloBorrador,
    modalidad: 'CIRCUITO_SEMANAL',
    objetivoEntrenamiento: 'Hipertrofia muscular - Fase 2 (en preparación)',
    preparacionFisica: 'Borrador planificado para el mesociclo siguiente sin superposición de fechas',
    fechaInicioPropuesta: fechaInicioPosterior,
    semanas: 4,
    configuracionEstructuras: [
      {
        estructura: 'E1',
        micropausaSegundos: 30,
        macropausaSegundos: 120,
        semanas: [
          { semana: 1, vueltas: 4, repeticiones: 8, rirObjetivo: 2 },
          { semana: 2, vueltas: 4, repeticiones: 8, rirObjetivo: 2 },
          { semana: 3, vueltas: 4, repeticiones: 6, rirObjetivo: 1 },
          { semana: 4, vueltas: 3, repeticiones: 8, rirObjetivo: 3 },
        ],
      },
      {
        estructura: 'E2',
        micropausaSegundos: 30,
        macropausaSegundos: 90,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
          { semana: 2, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
          { semana: 3, vueltas: 4, repeticiones: 10, rirObjetivo: 1 },
          { semana: 4, vueltas: 3, repeticiones: 12, rirObjetivo: 3 },
        ],
      },
    ],
    dias: [
      {
        calentamiento: [
          calentamiento('aduccion escapular en maquina', 15, 'Activación escapular', 'espalda'),
        ],
        ocurrencias: [
          ocurrencia('press banco inclinado con barra', 'E1', 60, 'pectoral'),
          ocurrencia('remo con barra toma prona', 'E1', 50, 'espalda'),
          ocurrencia('press arnold en sedestacion', 'E2', 16, 'hombros'),
          ocurrencia('flexion de codo con barra W toma supina', 'E2', 27.5, 'biceps'),
        ],
      },
      {
        calentamiento: [
          calentamiento('abduccion de cadera desde polea', 15, 'Activación de cadera', 'abductores'),
        ],
        ocurrencias: [
          ocurrencia('sentadilla con barra libre', 'E1', 75, 'cuadriceps'),
          ocurrencia(['Peso muerto tándem', 'peso muerton tandem'], 'E1', 45, 'isquiotibiales'),
          ocurrencia('sentadilla en hack', 'E2', 70, 'cuadriceps'),
          ocurrencia('curl up en V con carga', 'E2', 12, 'core'),
        ],
      },
    ],
  };
}

function construirPlanSantiagoPublicado(catalogo, fechaInicio) {
  const { resolver } = crearResolutorEjercicios(catalogo);
  const ocurrencia = (nombres, bloque, cargaKg, grupo) => {
    const item = resolver(nombres, grupo);
    return {
      ejercicioId: item.id,
      bloque,
      cargaKg: item.admiteCarga ? cargaKg : null,
      descansoSegundos: 45,
    };
  };
  const calentamiento = (nombres, reps, nota, grupo) => {
    const item = resolver(nombres, grupo);
    return {
      ejercicioId: item.id,
      cantidadSeries: 2,
      repeticionesPrescritas: reps,
      notaCalentamiento: nota,
    };
  };

  return {
    nombre: NOMBRES_PLANES.santiagoPublicado,
    modalidad: 'CIRCUITO_SEMANAL',
    objetivoEntrenamiento: 'Mejora de fuerza',
    preparacionFisica: 'Fuerza base estructurada en E1, E2 y E3 con progresión semanal de intensidad',
    fechaInicioPropuesta: fechaInicio,
    semanas: 4,
    configuracionEstructuras: [
      {
        estructura: 'E1',
        micropausaSegundos: 45,
        macropausaSegundos: 150,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 6, rirObjetivo: 3 },
          { semana: 2, vueltas: 4, repeticiones: 6, rirObjetivo: 2 },
          { semana: 3, vueltas: 4, repeticiones: 5, rirObjetivo: 2 },
          { semana: 4, vueltas: 5, repeticiones: 5, rirObjetivo: 1 },
        ],
      },
      {
        estructura: 'E2',
        micropausaSegundos: 30,
        macropausaSegundos: 120,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 8, rirObjetivo: 3 },
          { semana: 2, vueltas: 3, repeticiones: 8, rirObjetivo: 2 },
          { semana: 3, vueltas: 4, repeticiones: 8, rirObjetivo: 2 },
          { semana: 4, vueltas: 4, repeticiones: 6, rirObjetivo: 1 },
        ],
      },
      {
        estructura: 'E3',
        micropausaSegundos: 30,
        macropausaSegundos: 90,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 10, rirObjetivo: 3 },
          { semana: 2, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
          { semana: 3, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
          { semana: 4, vueltas: 4, repeticiones: 8, rirObjetivo: 1 },
        ],
      },
    ],
    dias: [
      // Día 1: Fuerza tren inferior dominante
      {
        calentamiento: [
          calentamiento('abduccion de cadera desde polea', 12, 'Activación de cadera previa a sentadilla', 'abductores'),
          calentamiento('puente frontal + rotaciones en fitball', 10, 'Activación de core', 'core'),
        ],
        ocurrencias: [
          ocurrencia('sentadilla con barra libre', 'E1', 90, 'cuadriceps'),
          ocurrencia(['Peso muerto tándem', 'peso muerton tandem'], 'E1', 55, 'isquiotibiales'),
          ocurrencia('sentadilla en hack', 'E2', 85, 'cuadriceps'),
          ocurrencia(['Hip thrust con corebag unilateral', 'hip trust con corebag unilateral'], 'E2', 25, 'isquiotibiales'),
          ocurrencia('extension de rodillas en maquina unilateral', 'E3', 35, 'cuadriceps'),
          ocurrencia('en sedestacion flexion plantar en smith', 'E3', 45, 'gemelos'),
        ],
      },
      // Día 2: Fuerza tren superior empuje y tracción
      {
        calentamiento: [
          calentamiento('aduccion escapular en maquina', 15, 'Estabilidad escapular', 'espalda'),
          calentamiento('flexiones de brazos en barra anclada', 12, 'Preparación de cintura escapular', 'pectoral'),
        ],
        ocurrencias: [
          ocurrencia('press banco inclinado con barra', 'E1', 70, 'pectoral'),
          ocurrencia('remo con barra toma prona', 'E1', 65, 'espalda'),
          ocurrencia('jalon al pecho toma prona amplia', 'E2', 60, 'espalda'),
          ocurrencia('press arnold en sedestacion', 'E2', 18, 'hombros'),
          ocurrencia('flexion de codo con barra W toma supina', 'E3', 30, 'biceps'),
          ocurrencia('extension de codo unilateral trasnuca en polea', 'E3', 18, 'triceps'),
        ],
      },
      // Día 3: Fuerza cuerpo completo
      {
        calentamiento: [
          calentamiento('vuelo frontal toma neutro con soga', 12, 'Movilidad de hombros', 'hombros'),
          calentamiento('aduccion de cadera en maquina', 12, 'Activación de aductores', 'aductores'),
        ],
        ocurrencias: [
          ocurrencia('sentadilla en multipower', 'E1', 80, 'cuadriceps'),
          ocurrencia('remo t toma supina', 'E1', 55, 'espalda'),
          ocurrencia('prensa mas flexion plantar', 'E2', 140, 'cuadriceps'),
          ocurrencia('jalon al pecho toma neutra', 'E2', 60, 'espalda'),
          ocurrencia('apertura en banco plano con mancuernas', 'E3', 18, 'pectoral'),
          ocurrencia('curl up en V con carga', 'E3', 12, 'core'),
        ],
      },
    ],
  };
}

function construirPlanCamilaPublicado(catalogo, fechaInicio) {
  const { resolver } = crearResolutorEjercicios(catalogo);
  const ocurrenciaInd = (nombres, series, reps, descanso, cargaKg, grupo) => {
    const item = resolver(nombres, grupo);
    return {
      ejercicioId: item.id,
      cantidadSeries: series,
      repeticionesPrescritas: reps,
      descansoSegundos: descanso,
      cargaKg: item.admiteCarga ? cargaKg : null,
    };
  };
  const calentamiento = (nombres, reps, nota, grupo) => {
    const item = resolver(nombres, grupo);
    return {
      ejercicioId: item.id,
      cantidadSeries: 2,
      repeticionesPrescritas: reps,
      notaCalentamiento: nota,
    };
  };

  return {
    nombre: NOMBRES_PLANES.camilaPublicado,
    modalidad: 'INDIVIDUAL',
    objetivoEntrenamiento: 'Acondicionamiento físico',
    preparacionFisica: 'Acondicionamiento general con prescripción individualizada por ejercicio',
    fechaInicioPropuesta: fechaInicio,
    semanas: 4,
    dias: [
      // Día 1: Tren inferior y core
      {
        calentamiento: [
          calentamiento('abduccion de cadera desde polea', 15, 'Activación de glúteo medio', 'abductores'),
        ],
        ocurrencias: [
          ocurrenciaInd(['Sentadilla sumo en maquina hack', 'sentadilla zumo en maquina hack'], 3, 12, 60, 40, 'cuadriceps'),
          ocurrenciaInd(['Hip thrust con corebag unilateral', 'hip trust con corebag unilateral'], 3, 12, 60, 15, 'isquiotibiales'),
          ocurrenciaInd('subida al cajon alterna con carga', 3, 10, 60, 10, 'cuadriceps'),
          ocurrenciaInd('extension de cadera desde polea mas rotacion', 3, 12, 45, 10, 'gluteo'),
          ocurrenciaInd('puente frontal + rotaciones en fitball', 3, 10, 45, null, 'core'),
        ],
      },
      // Día 2: Tren superior integral
      {
        calentamiento: [
          calentamiento('aduccion escapular en maquina', 15, 'Activación escapular suave', 'espalda'),
        ],
        ocurrencias: [
          ocurrenciaInd('jalon al pecho toma neutra', 3, 12, 60, 30, 'espalda'),
          ocurrenciaInd('flexiones de brazos en barra anclada', 3, 12, 60, null, 'pectoral'),
          ocurrenciaInd('remo alterno con mancuernas', 3, 12, 60, 10, 'espalda'),
          ocurrenciaInd('vuelo frontal toma neutro con soga', 3, 12, 45, 10, 'hombros'),
          ocurrenciaInd('flexion de codo en trx', 3, 12, 45, null, 'biceps'),
        ],
      },
      // Día 3: Acondicionamiento global
      {
        calentamiento: [
          calentamiento('aduccion de cadera en maquina', 15, 'Movilidad y activación de cadera', 'aductores'),
        ],
        ocurrencias: [
          ocurrenciaInd('prensa mas flexion plantar', 3, 15, 60, 70, 'cuadriceps'),
          ocurrenciaInd('remo desde polea baja toma neutra', 3, 12, 60, 30, 'espalda'),
          ocurrenciaInd('apertura en banco plano con mancuernas', 3, 12, 60, 8, 'pectoral'),
          ocurrenciaInd('extension de rodillas en maquina unilateral', 3, 12, 45, 20, 'cuadriceps'),
          ocurrenciaInd('curl up en V con carga', 3, 15, 45, 5, 'core'),
        ],
      },
    ],
  };
}

// ============================================================================
// Escenarios de sesiones, Wellness y valoraciones (flujo simplificado vigente)
// ============================================================================

const ESCENARIOS_SESIONES = {
  pablo: [
    // Semana 1: 4 de 4 días realizados (100%) con Wellness verde, amarillo y rojo
    {
      semana: 1,
      diaIndice: 0,
      dejarEnCurso: false,
      etiqueta: 'Pablo - Semana 1, Día 1',
      wellness: { fatiga: 5, calidadSueno: 5, dolorMuscular: 4, nivelEstres: 5, estadoAnimico: 5 },
      percepciones: ['FACIL', 'ADECUADA', 'ADECUADA', 'FACIL', 'ADECUADA', 'ADECUADA'],
    },
    {
      semana: 1,
      diaIndice: 1,
      dejarEnCurso: false,
      etiqueta: 'Pablo - Semana 1, Día 2',
      wellness: { fatiga: 3, calidadSueno: 3, dolorMuscular: 3, nivelEstres: 3, estadoAnimico: 4 },
      percepciones: ['ADECUADA', 'DIFICIL', 'ADECUADA', 'DIFICIL', 'ADECUADA', 'FACIL'],
    },
    {
      semana: 1,
      diaIndice: 2,
      dejarEnCurso: false,
      etiqueta: 'Pablo - Semana 1, Día 3',
      wellness: { fatiga: 2, calidadSueno: 1, dolorMuscular: 2, nivelEstres: 2, estadoAnimico: 2 },
      percepciones: ['ADECUADA', 'DIFICIL', 'NO_COMPLETADO', 'ADECUADA', 'DIFICIL', 'NO_COMPLETADO'],
    },
    {
      semana: 1,
      diaIndice: 3,
      dejarEnCurso: false,
      etiqueta: 'Pablo - Semana 1, Día 4',
      wellness: { fatiga: 4, calidadSueno: 5, dolorMuscular: 4, nivelEstres: 4, estadoAnimico: 5 },
      percepciones: ['FACIL', 'ADECUADA', 'DIFICIL', 'ADECUADA', 'FACIL', 'ADECUADA'],
    },
    // Semana 2: Días 1 y 2 finalizados
    {
      semana: 2,
      diaIndice: 0,
      dejarEnCurso: false,
      etiqueta: 'Pablo - Semana 2, Día 1',
      wellness: { fatiga: 4, calidadSueno: 4, dolorMuscular: 4, nivelEstres: 5, estadoAnimico: 4 },
      percepciones: ['ADECUADA', 'ADECUADA', 'FACIL', 'DIFICIL', 'ADECUADA', 'ADECUADA'],
    },
    {
      semana: 2,
      diaIndice: 1,
      dejarEnCurso: false,
      etiqueta: 'Pablo - Semana 2, Día 2',
      wellness: { fatiga: 3, calidadSueno: 3, dolorMuscular: 2, nivelEstres: 3, estadoAnimico: 3 },
      percepciones: ['ADECUADA', 'DIFICIL', 'ADECUADA', 'NO_COMPLETADO', 'ADECUADA', 'DIFICIL'],
    },
  ],
  santiago: [
    // Semana 1: Días 1 y 2 finalizados, Día 3 EN_CURSO con Wellness y avance parcial
    {
      semana: 1,
      diaIndice: 0,
      dejarEnCurso: false,
      etiqueta: 'Santiago - Semana 1, Día 1',
      wellness: { fatiga: 5, calidadSueno: 4, dolorMuscular: 4, nivelEstres: 4, estadoAnimico: 5 },
      percepciones: ['ADECUADA', 'ADECUADA', 'FACIL', 'ADECUADA', 'DIFICIL', 'ADECUADA'],
    },
    {
      semana: 1,
      diaIndice: 1,
      dejarEnCurso: false,
      etiqueta: 'Santiago - Semana 1, Día 2',
      wellness: { fatiga: 2, calidadSueno: 2, dolorMuscular: 1, nivelEstres: 2, estadoAnimico: 2 },
      percepciones: ['DIFICIL', 'NO_COMPLETADO', 'ADECUADA', 'DIFICIL', 'ADECUADA', 'NO_COMPLETADO'],
    },
    {
      semana: 1,
      diaIndice: 2,
      dejarEnCurso: true,
      etiqueta: 'Santiago - Semana 1, Día 3 (EN_CURSO)',
      wellness: { fatiga: 3, calidadSueno: 4, dolorMuscular: 3, nivelEstres: 3, estadoAnimico: 3 },
      percepcionesParciales: ['ADECUADA', 'DIFICIL'],
    },
  ],
  camila: [
    // Plan INDIVIDUAL (semana = null): Día 1 finalizado, días 2 y 3 pendientes
    {
      semana: null,
      diaIndice: 0,
      dejarEnCurso: false,
      etiqueta: 'Camila - Plan Individual, Día 1',
      wellness: { fatiga: 5, calidadSueno: 5, dolorMuscular: 4, nivelEstres: 4, estadoAnimico: 5 },
      percepciones: ['FACIL', 'ADECUADA', 'DIFICIL', 'ADECUADA', 'FACIL'],
    },
  ],
};

// ============================================================================
// Lógica de fases idempotentes
// ============================================================================

async function asegurarProfesorValentina(opciones, credenciales, resumen) {
  console.log('\n[Fase 1/7] Verificando profesores (Admin)...');
  return conSesion(
    opciones.url,
    opciones.delayMs,
    credenciales.admin.correo,
    credenciales.admin.contrasena,
    async (cliente) => {
      const res = await cliente.peticion('GET', '/api/profesores');
      if (!res.ok) {
        throw new Error(`No se pudo listar profesores (${describirErrorHttp(res)}).`);
      }
      const profesores = Array.isArray(res.data?.profesores) ? res.data.profesores : [];
      const existente = profesores.find(
        (p) => normalizarClave(p.correo) === normalizarClave(PROFESOR_VALENTINA.correo),
      );

      if (existente) {
        console.log(`  = Profesor ya existente: ${existente.nombre} (${existente.correo}) [omitido]`);
        resumen.profesores.omitidos += 1;
        return { valentinaExiste: true, valentina: existente };
      }

      if (opciones.mode === 'dry-run') {
        console.log(
          `  [DRY-RUN] Crearía profesor: ${PROFESOR_VALENTINA.nombre} (${PROFESOR_VALENTINA.correo})`,
        );
        resumen.profesores.creados += 1;
        return { valentinaExiste: false, valentina: null };
      }

      const crearRes = await cliente.peticion('POST', '/api/profesores', {
        nombre: PROFESOR_VALENTINA.nombre,
        correo: PROFESOR_VALENTINA.correo,
        contrasenaInicial: credenciales.demoContrasena,
      });
      if (!crearRes.ok) {
        throw new Error(`No se pudo crear a ${PROFESOR_VALENTINA.nombre} (${describirErrorHttp(crearRes)}).`);
      }

      console.log(`  + Profesor creado: ${PROFESOR_VALENTINA.nombre} (${PROFESOR_VALENTINA.correo})`);
      resumen.profesores.creados += 1;
      return { valentinaExiste: true, valentina: crearRes.data?.profesor ?? crearRes.data };
    },
  );
}

async function corregirCatalogoOrtografia(cliente, opciones, resumen) {
  console.log('\n[Fase 2/7] Revisando errores ortográficos del catálogo...');
  const catalogo = await obtenerCatalogoCompleto(cliente);
  console.log(`  Catálogo remoto consultado: ${catalogo.length} ejercicio(s).`);

  for (const ej of catalogo) {
    const nombreNuevo = aplicarCorreccionesTexto(ej.nombre, 'nombre');
    const grupoNuevo = aplicarCorreccionesTexto(ej.grupoMuscular, 'ambos');
    const cambioNombre = nombreNuevo !== ej.nombre;
    const cambioGrupo = grupoNuevo !== ej.grupoMuscular;

    if (!cambioNombre && !cambioGrupo) continue;

    if (ej.usadoEnPlanPublicado) {
      console.log(
        `  ! Omitido (protegido por plan publicado): "${ej.nombre}" [${ej.grupoMuscular}]`,
      );
      resumen.catalogo.protegidos += 1;
      continue;
    }

    const descripcionCambio = [
      cambioNombre ? `nombre: "${ej.nombre}" -> "${nombreNuevo}"` : null,
      cambioGrupo ? `grupo: "${ej.grupoMuscular}" -> "${grupoNuevo}"` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    if (opciones.mode === 'dry-run') {
      console.log(`  [DRY-RUN] Corregiría ejercicio #${ej.id}: ${descripcionCambio}`);
      resumen.catalogo.corregidos += 1;
      continue;
    }

    const res = await cliente.peticion('PUT', `/api/ejercicios/${ej.id}`, {
      nombre: nombreNuevo,
      grupoMuscular: grupoNuevo,
      modalidad: ej.modalidad,
      admiteCarga: ej.admiteCarga,
      convencionCarga: ej.convencionCarga ?? null,
      indicaciones: ej.indicaciones ?? '',
      videoUrl: ej.videoUrl ?? null,
    });
    if (!res.ok) {
      console.log(`  ! No se pudo corregir "${ej.nombre}": ${describirErrorHttp(res)}`);
      resumen.errores.push(`Catálogo (${ej.nombre}): ${describirErrorHttp(res)}`);
      continue;
    }

    ej.nombre = nombreNuevo;
    ej.grupoMuscular = grupoNuevo;
    console.log(`  ~ Corregido: ${descripcionCambio}`);
    resumen.catalogo.corregidos += 1;
  }

  if (resumen.catalogo.corregidos === 0 && resumen.catalogo.protegidos === 0) {
    console.log('  = Sin errores ortográficos pendientes en el catálogo.');
  }

  return catalogo;
}

async function asegurarAlumnoParaProfesor(cliente, alumnoSpec, opciones, demoContrasena, resumen) {
  const resLista = await cliente.peticion('GET', '/api/alumnos');
  if (!resLista.ok) {
    throw new Error(`No se pudo listar alumnos (${describirErrorHttp(resLista)}).`);
  }
  const alumnos = Array.isArray(resLista.data?.alumnos) ? resLista.data.alumnos : [];
  const existente = alumnos.find(
    (a) => normalizarClave(a.correo) === normalizarClave(alumnoSpec.correo),
  );

  if (existente) {
    console.log(`  = Alumno ya existente: ${existente.nombre} (${existente.correo}) [omitido]`);
    resumen.alumnos.omitidos += 1;
    return existente;
  }

  if (opciones.mode === 'dry-run') {
    console.log(`  [DRY-RUN] Crearía alumno: ${alumnoSpec.nombre} (${alumnoSpec.correo})`);
    resumen.alumnos.creados += 1;
    return null;
  }

  const resCrear = await cliente.peticion('POST', '/api/alumnos', {
    nombre: alumnoSpec.nombre,
    correo: alumnoSpec.correo,
    contrasenaInicial: demoContrasena,
  });
  if (!resCrear.ok) {
    throw new Error(`No se pudo crear al alumno ${alumnoSpec.nombre} (${describirErrorHttp(resCrear)}).`);
  }

  const creado = resCrear.data?.alumno ?? resCrear.data;
  console.log(`  + Alumno creado: ${creado.nombre} (${creado.correo})`);
  resumen.alumnos.creados += 1;
  return creado;
}

async function asegurarPlanParaAlumno(cliente, alumno, payloadPlan, publicar, fechaInicio, opciones, resumen) {
  if (!alumno) {
    console.log(
      `  [DRY-RUN] Crearía ${publicar ? 'y publicaría ' : ''}plan "${payloadPlan.nombre}" (${payloadPlan.modalidad}, ${payloadPlan.semanas} sem, ${payloadPlan.dias.length} días, inicio ${payloadPlan.fechaInicioPropuesta})`,
    );
    if (publicar) resumen.planes.publicados += 1;
    else resumen.planes.borradores += 1;
    return null;
  }

  const resPlanes = await cliente.peticion('GET', `/api/alumnos/${alumno.id}/planes`);
  if (!resPlanes.ok) {
    throw new Error(`No se pudieron listar planes de ${alumno.nombre} (${describirErrorHttp(resPlanes)}).`);
  }
  const planes = Array.isArray(resPlanes.data?.planes) ? resPlanes.data.planes : [];
  const existente = planes.find(
    (p) => normalizarClave(p.nombre) === normalizarClave(payloadPlan.nombre),
  );

  if (existente) {
    if (publicar && existente.estado === 'PUBLICADO') {
      console.log(`  = Plan publicado ya existente: "${existente.nombre}" (v${existente.numeroVersion ?? existente.version ?? 1}) [omitido]`);
      resumen.planes.omitidos += 1;
      return existente;
    }
    if (!publicar && existente.estado === 'BORRADOR') {
      console.log(`  = Plan borrador ya existente: "${existente.nombre}" [omitido]`);
      resumen.planes.omitidos += 1;
      return existente;
    }
    if (publicar && existente.estado === 'BORRADOR') {
      if (opciones.mode === 'dry-run') {
        console.log(`  [DRY-RUN] Publicaría borrador existente "${existente.nombre}" desde ${fechaInicio}`);
        resumen.planes.publicados += 1;
        return existente;
      }
      const pubRes = await cliente.peticion('POST', `/api/planes/${existente.id}/publicar`, {
        revisionEsperada: existente.revision,
        fechaInicio,
      });
      if (!pubRes.ok) {
        throw new Error(`No se pudo publicar "${existente.nombre}" (${describirErrorHttp(pubRes)}).`);
      }
      const publicado = pubRes.data?.plan ?? pubRes.data;
      console.log(`  + Borrador existente publicado: "${publicado.nombre}" (v${publicado.numeroVersion ?? publicado.version ?? 1})`);
      resumen.planes.publicados += 1;
      return publicado;
    }

    console.log(
      `  ! Plan "${existente.nombre}" preexistente en estado ${existente.estado} incompatible [no se sobrescribe]`,
    );
    resumen.planes.incompatibles += 1;
    return existente;
  }

  if (opciones.mode === 'dry-run') {
    console.log(
      `  [DRY-RUN] Crearía ${publicar ? 'y publicaría ' : ''}plan "${payloadPlan.nombre}" para ${alumno.nombre} (${payloadPlan.modalidad}, ${payloadPlan.semanas} sem, ${payloadPlan.dias.length} días, inicio ${payloadPlan.fechaInicioPropuesta})`,
    );
    if (publicar) resumen.planes.publicados += 1;
    else resumen.planes.borradores += 1;
    return null;
  }

  const crearRes = await cliente.peticion('POST', `/api/alumnos/${alumno.id}/planes`, payloadPlan);
  if (!crearRes.ok) {
    throw new Error(`No se pudo crear el plan "${payloadPlan.nombre}" (${describirErrorHttp(crearRes)}).`);
  }
  const borrador = crearRes.data?.plan ?? crearRes.data;

  if (!publicar) {
    console.log(`  + Plan en borrador creado: "${borrador.nombre}" (${borrador.dias?.length ?? payloadPlan.dias.length} días)`);
    resumen.planes.borradores += 1;
    return borrador;
  }

  const pubRes = await cliente.peticion('POST', `/api/planes/${borrador.id}/publicar`, {
    revisionEsperada: borrador.revision,
    fechaInicio,
  });
  if (!pubRes.ok) {
    throw new Error(`No se pudo publicar "${borrador.nombre}" (${describirErrorHttp(pubRes)}).`);
  }
  const publicado = pubRes.data?.plan ?? pubRes.data;
  console.log(
    `  + Plan creado y publicado: "${publicado.nombre}" (v${publicado.numeroVersion ?? publicado.version ?? 1}, ${publicado.fechaInicio} a ${publicado.fechaFin})`,
  );
  resumen.planes.publicados += 1;
  return publicado;
}

async function ejecutarSesionesYMedicionesAlumno(
  alumnoKey,
  alumnoSpec,
  nombrePlanPublicado,
  escenarios,
  fechaHoy,
  opciones,
  demoContrasena,
  resumen,
) {
  if (opciones.mode === 'dry-run') {
    console.log(`\n  [DRY-RUN] Alumno ${alumnoSpec.nombre}:`);
    console.log(`    - Sesiones planificadas: ${escenarios.length}`);
    for (const esc of escenarios) {
      console.log(
        `      * ${esc.etiqueta} (${esc.dejarEnCurso ? 'dejar EN_CURSO con Wellness y avance parcial' : 'finalizar con Wellness y valoraciones'})`,
      );
    }
    console.log(`    - Mediciones corporales planificadas: ${alumnoSpec.mediciones.length}`);
    resumen.sesiones.finalizadas += escenarios.filter((e) => !e.dejarEnCurso).length;
    resumen.sesiones.enCurso += escenarios.filter((e) => e.dejarEnCurso).length;
    resumen.mediciones.creadas += alumnoSpec.mediciones.length;
    return;
  }

  await conSesion(
    opciones.url,
    opciones.delayMs,
    alumnoSpec.correo,
    demoContrasena,
    async (cliente) => {
      // 1) Obtener plan publicado del alumno
      const resPlanes = await cliente.peticion('GET', '/api/mis-planes');
      if (!resPlanes.ok) {
        throw new Error(`No se pudieron consultar los planes de ${alumnoSpec.nombre} (${describirErrorHttp(resPlanes)}).`);
      }
      const planes = Array.isArray(resPlanes.data?.planes) ? resPlanes.data.planes : [];
      const planResumen = planes.find(
        (p) => normalizarClave(p.nombre) === normalizarClave(nombrePlanPublicado) && p.estado === 'PUBLICADO',
      );
      if (!planResumen) {
        throw new Error(`No se encontró el plan publicado "${nombrePlanPublicado}" para ${alumnoSpec.nombre}.`);
      }

      const resDetalle = await cliente.peticion('GET', `/api/mis-planes/${planResumen.id}`);
      if (!resDetalle.ok) {
        throw new Error(`No se pudo obtener detalle del plan "${nombrePlanPublicado}" (${describirErrorHttp(resDetalle)}).`);
      }
      const plan = resDetalle.data?.plan ?? resDetalle.data;
      const diasOrdenados = [...(plan.dias ?? [])].sort((a, b) => a.orden - b.orden);

      // 2) Ejecutar escenarios de sesión de forma idempotente
      for (const esc of escenarios) {
        const dia = diasOrdenados[esc.diaIndice];
        if (!dia) {
          throw new Error(`Día índice ${esc.diaIndice} no encontrado en "${plan.nombre}".`);
        }

        const querySemana = esc.semana !== null ? `?semana=${esc.semana}` : '';
        const resEstado = await cliente.peticion(
          'GET',
          `/api/mis-sesiones/estado-plan/${plan.id}${querySemana}`,
        );
        if (!resEstado.ok) {
          throw new Error(`No se pudo consultar estado de días (${describirErrorHttp(resEstado)}).`);
        }

        const estadoDia = (resEstado.data?.dias ?? []).find((d) => d.diaPlanId === dia.id);
        if (!esc.dejarEnCurso && estadoDia?.estado === 'REALIZADO') {
          console.log(`  = ${esc.etiqueta}: ya finalizada [omitida]`);
          resumen.sesiones.omitidas += 1;
          continue;
        }
        if (esc.dejarEnCurso && estadoDia?.estado === 'EN_CURSO') {
          console.log(`  = ${esc.etiqueta}: ya en curso [omitida]`);
          resumen.sesiones.omitidas += 1;
          continue;
        }

        const resEnCurso = await cliente.peticion('GET', '/api/mis-sesiones/en-curso');
        const sesionAbierta = resEnCurso.data?.sesion ?? null;
        if (
          sesionAbierta &&
          (sesionAbierta.diaPlanId !== dia.id ||
            sesionAbierta.planId !== plan.id ||
            (sesionAbierta.semana ?? null) !== (esc.semana ?? null))
        ) {
          console.log(
            `  ! ${esc.etiqueta}: existe otra sesión EN_CURSO (${sesionAbierta.id}); no se cancela ni se sobrescribe.`,
          );
          resumen.sesiones.omitidas += 1;
          continue;
        }

        let sesion = sesionAbierta;
        if (!sesion) {
          const bodyIniciar = {
            planId: plan.id,
            diaPlanId: dia.id,
            wellness: esc.wellness,
          };
          if (esc.semana !== null) {
            bodyIniciar.semana = esc.semana;
          }

          const resIniciar = await cliente.peticion('POST', '/api/mis-sesiones/iniciar', bodyIniciar);
          if (!resIniciar.ok) {
            throw new Error(`Error al iniciar ${esc.etiqueta} (${describirErrorHttp(resIniciar)}).`);
          }
          sesion = resIniciar.data?.sesion ?? resIniciar.data;
        }

        // Asegurar Wellness si por algún motivo faltaba
        if (!sesion.wellness) {
          const resW = await cliente.peticion('POST', `/api/mis-sesiones/${sesion.id}/wellness`, {
            revisionEsperada: sesion.revision,
            ...esc.wellness,
          });
          if (!resW.ok) {
            throw new Error(`Error al registrar Wellness en ${esc.etiqueta} (${describirErrorHttp(resW)}).`);
          }
          sesion = resW.data?.sesion ?? resW.data;
        }

        const alertaW = sesion.wellness?.nivelAlerta;
        if (alertaW && resumen.wellnessAlertas[alertaW] !== undefined) {
          resumen.wellnessAlertas[alertaW] += 1;
        }

        const ejerciciosOrdenados = [...(sesion.ejercicios ?? [])].sort(
          (a, b) => a.ordenEnDia - b.ordenEnDia,
        );

        if (esc.dejarEnCurso) {
          const parciales = ejerciciosOrdenados
            .slice(0, esc.percepcionesParciales.length)
            .map((ej, idx) => ({
              ejercicioEnSesionId: ej.id,
              percepcion: esc.percepcionesParciales[idx],
            }));

          const resAvance = await cliente.peticion('PUT', `/api/mis-sesiones/${sesion.id}`, {
            revisionEsperada: sesion.revision,
            ejercicios: parciales,
          });
          if (!resAvance.ok) {
            throw new Error(`Error al guardar avance parcial en ${esc.etiqueta} (${describirErrorHttp(resAvance)}).`);
          }
          console.log(
            `  + ${esc.etiqueta}: iniciada y dejada EN_CURSO (Wellness ${alertaW ?? 'N/A'}, ${parciales.length} valoraciones parciales guardadas)`,
          );
          resumen.sesiones.enCurso += 1;
          continue;
        }

        const valoraciones = ejerciciosOrdenados.map((ej, idx) => ({
          ejercicioEnSesionId: ej.id,
          percepcion: esc.percepciones[idx % esc.percepciones.length],
        }));

        const resFin = await cliente.peticion('POST', `/api/mis-sesiones/${sesion.id}/finalizar`, {
          revisionEsperada: sesion.revision,
          ejercicios: valoraciones,
        });
        if (!resFin.ok) {
          throw new Error(`Error al finalizar ${esc.etiqueta} (${describirErrorHttp(resFin)}).`);
        }

        const finalizada = resFin.data?.sesion ?? resFin.data;
        const conteo = { VERDE: 0, AMARILLO: 0, ROJO: 0 };
        for (const ej of finalizada.ejercicios ?? []) {
          const color = ej.semaforo?.color;
          if (color && conteo[color] !== undefined) {
            conteo[color] += 1;
            resumen.semaforos[color] += 1;
          }
        }

        console.log(
          `  + ${esc.etiqueta}: FINALIZADA (Wellness ${alertaW ?? 'N/A'} | Semáforos V:${conteo.VERDE} A:${conteo.AMARILLO} R:${conteo.ROJO})`,
        );
        resumen.sesiones.finalizadas += 1;
      }

      // 3) Registrar mediciones corporales de peso (idempotente por fecha)
      const resMed = await cliente.peticion('GET', '/api/mis-mediciones');
      if (!resMed.ok) {
        throw new Error(`No se pudieron consultar mediciones de ${alumnoSpec.nombre} (${describirErrorHttp(resMed)}).`);
      }
      const existentes = Array.isArray(resMed.data?.mediciones)
        ? resMed.data.mediciones
        : Array.isArray(resMed.data)
          ? resMed.data
          : [];
      const fechasExistentes = new Set(existentes.map((m) => String(m.fecha).slice(0, 10)));

      for (const m of alumnoSpec.mediciones) {
        const fecha = sumarDiasFecha(fechaHoy, -m.diasAtras);
        if (fechasExistentes.has(fecha)) {
          resumen.mediciones.omitidas += 1;
          continue;
        }
        const resCrearMed = await cliente.peticion('POST', '/api/mis-mediciones', {
          fecha,
          pesoKg: m.pesoKg,
        });
        if (!resCrearMed.ok) {
          throw new Error(
            `Error al registrar medición ${fecha} (${m.pesoKg} kg) para ${alumnoSpec.nombre} (${describirErrorHttp(resCrearMed)}).`,
          );
        }
        fechasExistentes.add(fecha);
        resumen.mediciones.creadas += 1;
      }
      console.log(`  + Mediciones corporales de ${alumnoSpec.nombre}: ${alumnoSpec.mediciones.length} verificadas.`);
    },
  );
}

async function verificarSeguimientoProfesor(cliente, alumno, plan, semanasAVerificar, resumen) {
  if (!alumno || !plan) return;
  for (const sem of semanasAVerificar) {
    const query = sem !== null ? `?semana=${sem}` : '';
    const res = await cliente.peticion(
      'GET',
      `/api/alumnos/${alumno.id}/planes/${plan.id}/seguimiento${query}`,
    );
    if (!res.ok) {
      resumen.errores.push(
        `Seguimiento ${alumno.nombre} (${plan.nombre}, sem ${sem ?? 'INDIVIDUAL'}): ${describirErrorHttp(res)}`,
      );
      continue;
    }
    const seg = res.data;
    const etiquetaSem = sem !== null ? `Semana ${sem}` : 'Modalidad INDIVIDUAL';
    const textoProgreso = `${alumno.nombre} - ${etiquetaSem}: ${seg.diasRealizados}/${seg.diasTotales} días realizados (${seg.porcentajeCumplimiento ?? Math.round((seg.diasRealizados / Math.max(1, seg.diasTotales)) * 100)}%)`;
    console.log(`  ✓ Seguimiento verificado -> ${textoProgreso}`);
    resumen.seguimientoVerificado.push(textoProgreso);
  }
}

// ============================================================================
// Flujo principal
// ============================================================================

async function main() {
  const opciones = parsearArgumentos(process.argv.slice(2));
  if (opciones.help) {
    imprimirAyuda();
    return;
  }

  const fechaHoy = obtenerFechaHoyArgentina();
  const fechaBorradorPosterior = sumarDiasFecha(fechaHoy, 29);

  console.log('====================================================================');
  console.log(' Preparación de datos de demostración - Proyecto 3 (API pública DDD)');
  console.log('====================================================================');
  console.log(`Modo:                 ${opciones.mode}`);
  console.log(`URL destino:          ${opciones.url}`);
  console.log(`Fecha hoy (AR):       ${fechaHoy}`);
  console.log(`Inicio borrador P2:   ${fechaBorradorPosterior}`);

  const credenciales = await solicitarTodasLasCredenciales();

  const resumen = {
    profesores: { creados: 0, omitidos: 0 },
    catalogo: { corregidos: 0, protegidos: 0 },
    alumnos: { creados: 0, omitidos: 0 },
    planes: { publicados: 0, borradores: 0, omitidos: 0, incompatibles: 0 },
    sesiones: { finalizadas: 0, enCurso: 0, omitidas: 0 },
    wellnessAlertas: { VERDE: 0, AMARILLO: 0, ROJO: 0 },
    semaforos: { VERDE: 0, AMARILLO: 0, ROJO: 0 },
    mediciones: { creadas: 0, omitidas: 0 },
    seguimientoVerificado: [],
    errores: [],
  };

  // Fase 1: Admin -> Valentina
  const { valentinaExiste } = await asegurarProfesorValentina(opciones, credenciales, resumen);

  // Fases 2, 3a y 4a: Profesor juancito -> catálogo, Pablo, Santiago y sus planes
  let catalogo = [];
  let pablo = null;
  let santiago = null;
  let planPablo = null;
  let planSantiago = null;

  await conSesion(
    opciones.url,
    opciones.delayMs,
    credenciales.juancito.correo,
    credenciales.juancito.contrasena,
    async (cliente) => {
      catalogo = await corregirCatalogoOrtografia(cliente, opciones, resumen);

      console.log('\n[Fase 3/7] Verificando alumnos de juancito...');
      pablo = await asegurarAlumnoParaProfesor(
        cliente,
        ALUMNOS_DEMO.pablo,
        opciones,
        credenciales.demoContrasena,
        resumen,
      );
      santiago = await asegurarAlumnoParaProfesor(
        cliente,
        ALUMNOS_DEMO.santiago,
        opciones,
        credenciales.demoContrasena,
        resumen,
      );

      console.log('\n[Fase 4/7] Verificando planes de Pablo y Santiago...');
      const payloadPablo = construirPlanPabloPublicado(catalogo, fechaHoy);
      planPablo = await asegurarPlanParaAlumno(
        cliente,
        pablo,
        payloadPablo,
        true,
        fechaHoy,
        opciones,
        resumen,
      );

      const payloadPabloBorrador = construirPlanPabloBorrador(catalogo, fechaBorradorPosterior);
      await asegurarPlanParaAlumno(
        cliente,
        pablo,
        payloadPabloBorrador,
        false,
        fechaBorradorPosterior,
        opciones,
        resumen,
      );

      const payloadSantiago = construirPlanSantiagoPublicado(catalogo, fechaHoy);
      planSantiago = await asegurarPlanParaAlumno(
        cliente,
        santiago,
        payloadSantiago,
        true,
        fechaHoy,
        opciones,
        resumen,
      );
    },
  );

  // Fases 3b y 4b: Profesora Valentina -> Camila y su plan
  let camila = null;
  let planCamila = null;
  if (valentinaExiste) {
    await conSesion(
      opciones.url,
      opciones.delayMs,
      PROFESOR_VALENTINA.correo,
      credenciales.demoContrasena,
      async (cliente) => {
        console.log('\n[Fase 3b/7] Verificando alumna de Valentina Rodríguez...');
        camila = await asegurarAlumnoParaProfesor(
          cliente,
          ALUMNOS_DEMO.camila,
          opciones,
          credenciales.demoContrasena,
          resumen,
        );

        console.log('\n[Fase 4b/7] Verificando plan de Camila...');
        const payloadCamila = construirPlanCamilaPublicado(catalogo, fechaHoy);
        planCamila = await asegurarPlanParaAlumno(
          cliente,
          camila,
          payloadCamila,
          true,
          fechaHoy,
          opciones,
          resumen,
        );
      },
    );
  } else {
    console.log('\n[Fase 3b/7] [DRY-RUN] Valentina Rodríguez aún no existe; se simula alta de Camila y su plan:');
    console.log(`  [DRY-RUN] Crearía alumno: ${ALUMNOS_DEMO.camila.nombre} (${ALUMNOS_DEMO.camila.correo})`);
    resumen.alumnos.creados += 1;
    const payloadCamila = construirPlanCamilaPublicado(catalogo, fechaHoy);
    await asegurarPlanParaAlumno(
      null,
      null,
      payloadCamila,
      true,
      fechaHoy,
      opciones,
      resumen,
    );
  }

  // Fases 5 y 6: Sesiones, Wellness, valoraciones y mediciones corporales por alumno
  console.log('\n[Fases 5-6/7] Ejecutando sesiones de entrenamiento, Wellness y mediciones corporales...');
  await ejecutarSesionesYMedicionesAlumno(
    'pablo',
    ALUMNOS_DEMO.pablo,
    NOMBRES_PLANES.pabloPublicado,
    ESCENARIOS_SESIONES.pablo,
    fechaHoy,
    opciones,
    credenciales.demoContrasena,
    resumen,
  );
  await ejecutarSesionesYMedicionesAlumno(
    'santiago',
    ALUMNOS_DEMO.santiago,
    NOMBRES_PLANES.santiagoPublicado,
    ESCENARIOS_SESIONES.santiago,
    fechaHoy,
    opciones,
    credenciales.demoContrasena,
    resumen,
  );
  await ejecutarSesionesYMedicionesAlumno(
    'camila',
    ALUMNOS_DEMO.camila,
    NOMBRES_PLANES.camilaPublicado,
    ESCENARIOS_SESIONES.camila,
    fechaHoy,
    opciones,
    credenciales.demoContrasena,
    resumen,
  );

  // Fase 7: Verificación del seguimiento desde los profesores
  if (opciones.mode === 'import') {
    console.log('\n[Fase 7/7] Verificando seguimiento desde los profesores...');
    await conSesion(
      opciones.url,
      opciones.delayMs,
      credenciales.juancito.correo,
      credenciales.juancito.contrasena,
      async (cliente) => {
        await verificarSeguimientoProfesor(cliente, pablo, planPablo, [1, 2], resumen);
        await verificarSeguimientoProfesor(cliente, santiago, planSantiago, [1], resumen);
      },
    );

    await conSesion(
      opciones.url,
      opciones.delayMs,
      PROFESOR_VALENTINA.correo,
      credenciales.demoContrasena,
      async (cliente) => {
        await verificarSeguimientoProfesor(cliente, camila, planCamila, [null], resumen);
      },
    );
  } else {
    console.log('\n[Fase 7/7] [DRY-RUN] Verificación de seguimiento se ejecutará en --mode=import.');
  }

  // Resumen final
  console.log('\n====================================================================');
  console.log(` RESUMEN FINAL (${opciones.mode.toUpperCase()})`);
  console.log('====================================================================');
  console.log(`Profesores:    creados=${resumen.profesores.creados}, omitidos=${resumen.profesores.omitidos}`);
  console.log(`Catálogo:      corregidos=${resumen.catalogo.corregidos}, protegidos=${resumen.catalogo.protegidos}`);
  console.log(`Alumnos:       creados=${resumen.alumnos.creados}, omitidos=${resumen.alumnos.omitidos}`);
  console.log(
    `Planes:        publicados=${resumen.planes.publicados}, borradores=${resumen.planes.borradores}, omitidos=${resumen.planes.omitidos}, incompatibles=${resumen.planes.incompatibles}`,
  );
  console.log(
    `Sesiones:      finalizadas=${resumen.sesiones.finalizadas}, enCurso=${resumen.sesiones.enCurso}, omitidas=${resumen.sesiones.omitidas}`,
  );
  if (opciones.mode === 'import') {
    console.log(
      `Wellness:      VERDE=${resumen.wellnessAlertas.VERDE}, AMARILLO=${resumen.wellnessAlertas.AMARILLO}, ROJO=${resumen.wellnessAlertas.ROJO}`,
    );
    console.log(
      `Semáforos:     VERDE=${resumen.semaforos.VERDE}, AMARILLO=${resumen.semaforos.AMARILLO}, ROJO=${resumen.semaforos.ROJO}`,
    );
  }
  console.log(`Mediciones:    creadas=${resumen.mediciones.creadas}, omitidas=${resumen.mediciones.omitidas}`);
  if (resumen.seguimientoVerificado.length > 0) {
    console.log('Seguimiento verificado:');
    for (const linea of resumen.seguimientoVerificado) {
      console.log(`  - ${linea}`);
    }
  }
  if (resumen.errores.length > 0) {
    console.log('Errores detectados:');
    for (const err of resumen.errores) {
      console.log(`  - ${err}`);
    }
    process.exitCode = 1;
  } else {
    console.log('Errores:       0');
  }
}

main().catch((error) => {
  console.error(`\n[ERROR FATAL] ${error?.message ?? error}`);
  process.exit(1);
});
