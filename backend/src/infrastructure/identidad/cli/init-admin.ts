import * as dotenv from 'dotenv';
import * as path from 'path';
import { InicializarAdministradorInicialUseCase } from '../../../application/identidad/casos-uso/inicializar-administrador-inicial.use-case';
import AppDataSource from '../../database/data-source';
import { CuentaOrmEntity } from '../persistencia/cuenta.orm-entity';
import { RepositorioCuentaMysql } from '../persistencia/repositorio-cuenta-mysql';
import { GeneradorIdentidadCripto } from '../seguridad/generador-identidad-cripto';
import { ServicioHashScrypt } from '../seguridad/servicio-hash-scrypt';

// Cargar variables de entorno desde backend/.env
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

/**
 * Comando CLI explícito e idempotente para inicializar la cuenta administradora inicial.
 *
 * Reglas:
 * - Lee los datos desde la configuración local (ADMIN_INICIAL_NOMBRE, ADMIN_INICIAL_CORREO, ADMIN_INICIAL_CONTRASENA).
 * - No incluye contraseñas predeterminadas en el código fuente.
 * - Repetir el comando no modifica contraseñas existentes, no eleva cuentas comunes ni crea administradores adicionales.
 * - Nunca imprime la contraseña ni su hash en consola o logs.
 */
async function ejecutarInicializacionAdmin(): Promise<void> {
  const nombre = process.env.ADMIN_INICIAL_NOMBRE;
  const correo = process.env.ADMIN_INICIAL_CORREO;
  const contrasena = process.env.ADMIN_INICIAL_CONTRASENA;

  if (!nombre || !correo || !contrasena) {
    console.error(
      'Error: Debe definir ADMIN_INICIAL_NOMBRE, ADMIN_INICIAL_CORREO y ADMIN_INICIAL_CONTRASENA en su configuración local (backend/.env) antes de ejecutar este comando.',
    );
    process.exit(1);
  }

  await AppDataSource.initialize();

  try {
    const ormRepo = AppDataSource.getRepository(CuentaOrmEntity);
    const repoCuenta = new RepositorioCuentaMysql(ormRepo);
    const servicioHash = new ServicioHashScrypt();
    const generador = new GeneradorIdentidadCripto();

    const useCase = new InicializarAdministradorInicialUseCase(repoCuenta, servicioHash, generador);

    const resultado = await useCase.ejecutar({
      nombre,
      correo,
      contrasena,
    });

    if (resultado.estado === 'CREADO') {
      console.log(
        `[OK] Administrador inicial creado exitosamente: ${resultado.cuenta.nombre} <${resultado.cuenta.correo}> (rol: ${resultado.cuenta.rol}, estado: ${resultado.cuenta.estado})`,
      );
    } else {
      console.log(
        `[OK] El administrador inicial ya se encontraba inicializado sin cambios: ${resultado.cuenta.nombre} <${resultado.cuenta.correo}> (rol: ${resultado.cuenta.rol}, estado: ${resultado.cuenta.estado})`,
      );
    }
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

if (require.main === module) {
  ejecutarInicializacionAdmin().catch((err) => {
    console.error(
      'Error al inicializar el administrador inicial:',
      err instanceof Error ? err.message : err,
    );
    process.exit(1);
  });
}
