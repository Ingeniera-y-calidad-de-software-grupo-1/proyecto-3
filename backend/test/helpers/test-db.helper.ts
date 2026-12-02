import * as dotenv from 'dotenv';
import * as mysql from 'mysql2/promise';
import * as path from 'node:path';
import { DataSource } from 'typeorm';
import { AlumnoOrmEntity } from '../../src/infrastructure/alumnos/persistencia/alumno.orm-entity';
import { RegistroReasignacionOrmEntity } from '../../src/infrastructure/alumnos/persistencia/registro-reasignacion.orm-entity';
import { EjercicioOrmEntity } from '../../src/infrastructure/catalogo/persistencia/ejercicio.orm-entity';
import { CrearIdentidadYSesiones1730380000000 } from '../../src/infrastructure/database/migrations/1730380000000-CrearIdentidadYSesiones';
import { CrearAlumnosYReasignaciones1730390000000 } from '../../src/infrastructure/database/migrations/1730390000000-CrearAlumnosYReasignaciones';
import { CrearCatalogoEjercicios1730400000000 } from '../../src/infrastructure/database/migrations/1730400000000-CrearCatalogoEjercicios';
import { CrearPlanesEntrenamiento1730410000000 } from '../../src/infrastructure/database/migrations/1730410000000-CrearPlanesEntrenamiento';
import { CrearSesionesEntrenamiento1730420000000 } from '../../src/infrastructure/database/migrations/1730420000000-CrearSesionesEntrenamiento';
import { CrearMedicionesCorporales1730430000000 } from '../../src/infrastructure/database/migrations/1730430000000-CrearMedicionesCorporales';
import { AmpliacionPlanesCircuitosYSemanas1730440000000 } from '../../src/infrastructure/database/migrations/1730440000000-AmpliacionPlanesCircuitosYSemanas';
import { RestablecerConfiguracionCompartidaEstructuras1730450000000 } from '../../src/infrastructure/database/migrations/1730450000000-RestablecerConfiguracionCompartidaEstructuras';
import { AgregarEncuestaWellness1730460000000 } from '../../src/infrastructure/database/migrations/1730460000000-AgregarEncuestaWellness';
import { AgregarCalentamientoPorDia1730470000000 } from '../../src/infrastructure/database/migrations/1730470000000-AgregarCalentamientoPorDia';
import { AgregarPercepcionNoCompletado1730470000000 } from '../../src/infrastructure/database/migrations/1730470000000-AgregarPercepcionNoCompletado';
import { AgregarVersionadoPlanesPublicados1730480000000 } from '../../src/infrastructure/database/migrations/1730480000000-AgregarVersionadoPlanesPublicados';
import { CuentaOrmEntity } from '../../src/infrastructure/identidad/persistencia/cuenta.orm-entity';
import { SesionAutenticacionOrmEntity } from '../../src/infrastructure/identidad/persistencia/sesion-autenticacion.orm-entity';
import { MedicionCorporalOrmEntity } from '../../src/infrastructure/mediciones/persistencia/medicion-corporal.orm-entity';
import { CalentamientoDiaPlanOrmEntity } from '../../src/infrastructure/planes/persistencia/calentamiento-dia-plan.orm-entity';
import { DiaPlanOrmEntity } from '../../src/infrastructure/planes/persistencia/dia-plan.orm-entity';
import { OcurrenciaPlanOrmEntity } from '../../src/infrastructure/planes/persistencia/ocurrencia-plan.orm-entity';
import { PlanEntrenamientoOrmEntity } from '../../src/infrastructure/planes/persistencia/plan-entrenamiento.orm-entity';
import { PlanEstructuraConfigOrmEntity } from '../../src/infrastructure/planes/persistencia/plan-estructura-config.orm-entity';
import { PlanSemanaPrescripcionOrmEntity } from '../../src/infrastructure/planes/persistencia/plan-semana-prescripcion.orm-entity';
import { CalentamientoEnSesionOrmEntity } from '../../src/infrastructure/sesiones/persistencia/calentamiento-en-sesion.orm-entity';
import { EjercicioEnSesionOrmEntity } from '../../src/infrastructure/sesiones/persistencia/ejercicio-en-sesion.orm-entity';
import { SerieRegistradaOrmEntity } from '../../src/infrastructure/sesiones/persistencia/serie-registrada.orm-entity';
import { SesionEntrenamientoOrmEntity } from '../../src/infrastructure/sesiones/persistencia/sesion-entrenamiento.orm-entity';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Configura y prepara la base de datos exclusiva de pruebas (`DB_TEST_NAME`, por defecto `gym_test_db`).
 *
 * Garantía crítica de seguridad de datos:
 * - Comprueba que `DB_TEST_NAME` sea estrictamente distinto de `DB_NAME` (base de desarrollo)
 *   y contenga el indicador `test`, impidiendo cualquier limpieza accidental de `gym_db`.
 * - Ejecuta las migraciones reales con `synchronize: false`.
 */
export async function inicializarBaseDatosPrueba(): Promise<DataSource> {
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '3307', 10);
  const user = process.env.DB_USER || 'gym_user';
  const password = process.env.DB_PASSWORD || 'gym_password';
  const devDatabase = process.env.DB_NAME || 'gym_db';
  const testDatabase = process.env.DB_TEST_NAME || 'gym_test_db';
  const rootPassword = process.env.DB_ROOT_PASSWORD || 'gym_root_password';

  if (testDatabase === devDatabase || !testDatabase.toLowerCase().includes('test')) {
    throw new Error(
      `Protección de datos activada: DB_TEST_NAME (${testDatabase}) nunca puede coincidir con DB_NAME (${devDatabase}) ni omitir 'test'.`,
    );
  }

  const rootConn = await mysql.createConnection({
    host,
    port,
    user: 'root',
    password: rootPassword,
  });

  try {
    await rootConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${testDatabase}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
    );
    await rootConn.query(`GRANT ALL PRIVILEGES ON \`${testDatabase}\`.* TO '${user}'@'%'`);
    await rootConn.query(`FLUSH PRIVILEGES`);
  } finally {
    await rootConn.end();
  }

  const testDataSource = new DataSource({
    type: 'mysql',
    host,
    port,
    username: user,
    password,
    database: testDatabase,
    entities: [
      CuentaOrmEntity,
      SesionAutenticacionOrmEntity,
      AlumnoOrmEntity,
      RegistroReasignacionOrmEntity,
      EjercicioOrmEntity,
      PlanEntrenamientoOrmEntity,
      PlanEstructuraConfigOrmEntity,
      PlanSemanaPrescripcionOrmEntity,
      DiaPlanOrmEntity,
      OcurrenciaPlanOrmEntity,
      CalentamientoDiaPlanOrmEntity,
      SesionEntrenamientoOrmEntity,
      EjercicioEnSesionOrmEntity,
      CalentamientoEnSesionOrmEntity,
      SerieRegistradaOrmEntity,
      MedicionCorporalOrmEntity,
    ],
    migrations: [
      CrearIdentidadYSesiones1730380000000,
      CrearAlumnosYReasignaciones1730390000000,
      CrearCatalogoEjercicios1730400000000,
      CrearPlanesEntrenamiento1730410000000,
      CrearSesionesEntrenamiento1730420000000,
      CrearMedicionesCorporales1730430000000,
      AmpliacionPlanesCircuitosYSemanas1730440000000,
      RestablecerConfiguracionCompartidaEstructuras1730450000000,
      AgregarEncuestaWellness1730460000000,
      AgregarCalentamientoPorDia1730470000000,
      AgregarPercepcionNoCompletado1730470000000,
      AgregarVersionadoPlanesPublicados1730480000000,
    ],
    synchronize: false,
    logging: false,
  });

  await testDataSource.initialize();
  await testDataSource.runMigrations();

  return testDataSource;
}

/**
 * Limpia únicamente las tablas de la base exclusiva de pruebas (`gym_test_db`) respetando el orden de claves foráneas.
 */
export async function limpiarTablasBasePrueba(dataSource: DataSource): Promise<void> {
  const dbActual = String(dataSource.options.database || '');
  if (!dbActual.toLowerCase().includes('test')) {
    throw new Error(
      `Operación abortada: se intentó limpiar una base que no es de pruebas (${dbActual}).`,
    );
  }

  await dataSource.query('DELETE FROM `series_registradas`');
  await dataSource.query('DELETE FROM `calentamiento_en_sesion`');
  await dataSource.query('DELETE FROM `ejercicios_en_sesion`');
  await dataSource.query('DELETE FROM `sesiones_entrenamiento`');
  await dataSource.query('DELETE FROM `calentamiento_dia_plan`');
  await dataSource.query('DELETE FROM `ocurrencias_plan`');
  await dataSource.query('DELETE FROM `dias_plan`');
  await dataSource.query('DELETE FROM `plan_semanas_prescripcion`');
  await dataSource.query('DELETE FROM `plan_estructuras_config`');
  await dataSource.query('DELETE FROM `planes_entrenamiento`');
  await dataSource.query('DELETE FROM `ejercicios`');
  await dataSource.query('DELETE FROM `mediciones_corporales`');
  await dataSource.query('DELETE FROM `registros_reasignacion`');
  await dataSource.query('DELETE FROM `alumnos`');
  await dataSource.query('DELETE FROM `sesiones_autenticacion`');
  await dataSource.query('DELETE FROM `cuentas`');
}
