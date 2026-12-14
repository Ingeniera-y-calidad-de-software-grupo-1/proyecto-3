import { INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { CambiarEstadoAlumnoPropioUseCase } from '../src/application/alumnos/casos-uso/cambiar-estado-alumno-propio.use-case';
import { CrearAlumnoUseCase } from '../src/application/alumnos/casos-uso/crear-alumno.use-case';
import { EditarAlumnoPropioUseCase } from '../src/application/alumnos/casos-uso/editar-alumno-propio.use-case';
import { ListarAlumnosAdministracionUseCase } from '../src/application/alumnos/casos-uso/listar-alumnos-administracion.use-case';
import { ListarAlumnosPropiosUseCase } from '../src/application/alumnos/casos-uso/listar-alumnos-propios.use-case';
import { ListarHistorialReasignacionesUseCase } from '../src/application/alumnos/casos-uso/listar-historial-reasignaciones.use-case';
import { ObtenerAlumnoPropioUseCase } from '../src/application/alumnos/casos-uso/obtener-alumno-propio.use-case';
import { ReasignarAlumnoUseCase } from '../src/application/alumnos/casos-uso/reasignar-alumno.use-case';
import { CrearEjercicioUseCase } from '../src/application/catalogo/casos-uso/crear-ejercicio.use-case';
import { DesactivarEjercicioUseCase } from '../src/application/catalogo/casos-uso/desactivar-ejercicio.use-case';
import { EditarEjercicioUseCase } from '../src/application/catalogo/casos-uso/editar-ejercicio.use-case';
import { ListarCatalogoEjerciciosUseCase } from '../src/application/catalogo/casos-uso/listar-catalogo-ejercicios.use-case';
import { ObtenerEjercicioUseCase } from '../src/application/catalogo/casos-uso/obtener-ejercicio.use-case';
import { ConsultarEvolucionCargasAlumnoProfesorUseCase } from '../src/application/evolucion/casos-uso/consultar-evolucion-cargas-alumno-profesor.use-case';
import { ConsultarEvolucionCargasAlumnoUseCase } from '../src/application/evolucion/casos-uso/consultar-evolucion-cargas-alumno.use-case';
import { ListarEjerciciosEvolucionUseCase } from '../src/application/evolucion/casos-uso/listar-ejercicios-evolucion.use-case';
import { CambiarContrasenaPropiaUseCase } from '../src/application/identidad/casos-uso/cambiar-contrasena-propia.use-case';
import { CambiarEstadoProfesorUseCase } from '../src/application/identidad/casos-uso/cambiar-estado-profesor.use-case';
import { CerrarSesionUseCase } from '../src/application/identidad/casos-uso/cerrar-sesion.use-case';
import { CrearProfesorUseCase } from '../src/application/identidad/casos-uso/crear-profesor.use-case';
import { EditarProfesorUseCase } from '../src/application/identidad/casos-uso/editar-profesor.use-case';
import { InicializarAdministradorInicialUseCase } from '../src/application/identidad/casos-uso/inicializar-administrador-inicial.use-case';
import { IniciarSesionUseCase } from '../src/application/identidad/casos-uso/iniciar-sesion.use-case';
import { ListarProfesoresUseCase } from '../src/application/identidad/casos-uso/listar-profesores.use-case';
import { ObtenerSesionActualUseCase } from '../src/application/identidad/casos-uso/obtener-sesion-actual.use-case';
import { GENERADOR_IDENTIDAD } from '../src/application/identidad/contratos/generador-identidad.interface';
import { RELOJ_SISTEMA } from '../src/application/identidad/contratos/reloj-sistema.interface';
import { REPOSITORIO_SESION_AUTENTICACION } from '../src/application/identidad/contratos/repositorio-sesion-autenticacion.interface';
import { SERVICIO_HASH_CONTRASENA } from '../src/application/identidad/contratos/servicio-hash-contrasena.interface';
import { UNIDAD_DE_TRABAJO } from '../src/application/identidad/contratos/unidad-de-trabajo.interface';
import { VERIFICADOR_ASIGNACIONES_PROFESOR } from '../src/application/identidad/contratos/verificador-asignaciones-profesor.interface';
import { EditarMedicionCorporalUseCase } from '../src/application/mediciones/casos-uso/editar-medicion-corporal.use-case';
import { EliminarMedicionCorporalUseCase } from '../src/application/mediciones/casos-uso/eliminar-medicion-corporal.use-case';
import { ListarMedicionesAlumnoProfesorUseCase } from '../src/application/mediciones/casos-uso/listar-mediciones-alumno-profesor.use-case';
import { ListarMisMedicionesAlumnoUseCase } from '../src/application/mediciones/casos-uso/listar-mis-mediciones-alumno.use-case';
import { RegistrarMedicionCorporalUseCase } from '../src/application/mediciones/casos-uso/registrar-medicion-corporal.use-case';
import { CrearBorradorActualizacionPlanUseCase } from '../src/application/planes/casos-uso/crear-borrador-actualizacion-plan.use-case';
import { CrearBorradorPlanUseCase } from '../src/application/planes/casos-uso/crear-borrador-plan.use-case';
import { DescartarBorradorActualizacionUseCase } from '../src/application/planes/casos-uso/descartar-borrador-actualizacion.use-case';
import { GuardarBorradorPlanUseCase } from '../src/application/planes/casos-uso/guardar-borrador-plan.use-case';
import { ListarMisPlanesAlumnoUseCase } from '../src/application/planes/casos-uso/listar-mis-planes-alumno.use-case';
import { ListarPlanesAlumnoProfesorUseCase } from '../src/application/planes/casos-uso/listar-planes-alumno-profesor.use-case';
import { ObtenerMiPlanPublicadoUseCase } from '../src/application/planes/casos-uso/obtener-mi-plan-publicado.use-case';
import { ObtenerPlanProfesorUseCase } from '../src/application/planes/casos-uso/obtener-plan-profesor.use-case';
import { PublicarPlanUseCase } from '../src/application/planes/casos-uso/publicar-plan.use-case';
import { CancelarSesionUseCase } from '../src/application/sesiones/casos-uso/cancelar-sesion.use-case';
import { FinalizarSesionUseCase } from '../src/application/sesiones/casos-uso/finalizar-sesion.use-case';
import { GuardarAvanceSesionUseCase } from '../src/application/sesiones/casos-uso/guardar-avance-sesion.use-case';
import { IniciarEntrenamientoUseCase } from '../src/application/sesiones/casos-uso/iniciar-entrenamiento.use-case';
import { RegistrarEncuestaWellnessUseCase } from '../src/application/sesiones/casos-uso/registrar-encuesta-wellness.use-case';
import { ListarMisSesionesAlumnoUseCase } from '../src/application/sesiones/casos-uso/listar-mis-sesiones-alumno.use-case';
import { ListarSesionesAlumnoProfesorUseCase } from '../src/application/sesiones/casos-uso/listar-sesiones-alumno-profesor.use-case';
import { ObtenerEstadoDiasPlanAlumnoUseCase } from '../src/application/sesiones/casos-uso/obtener-estado-dias-plan-alumno.use-case';
import { ObtenerMiSesionAlumnoUseCase } from '../src/application/sesiones/casos-uso/obtener-mi-sesion-alumno.use-case';
import { ObtenerMiSesionEnCursoUseCase } from '../src/application/sesiones/casos-uso/obtener-mi-sesion-en-curso.use-case';
import { ObtenerSeguimientoPlanProfesorUseCase } from '../src/application/sesiones/casos-uso/obtener-seguimiento-plan-profesor.use-case';
import { ObtenerSesionProfesorUseCase } from '../src/application/sesiones/casos-uso/obtener-sesion-profesor.use-case';
import { REPOSITORIO_ALUMNO } from '../src/domain/alumnos/repositorio-alumno.interface';
import { REPOSITORIO_EJERCICIO } from '../src/domain/catalogo/repositorio-ejercicio.interface';
import { REPOSITORIO_CUENTA } from '../src/domain/identidad/repositorio-cuenta.interface';
import { REPOSITORIO_MEDICION } from '../src/domain/mediciones/repositorio-medicion.interface';
import { obtenerFechaLocalArgentina } from '../src/domain/planes/fecha-argentina.util';
import { REPOSITORIO_PLAN } from '../src/domain/planes/repositorio-plan.interface';
import { REPOSITORIO_SESION_ENTRENAMIENTO } from '../src/domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { AlumnoOrmEntity } from '../src/infrastructure/alumnos/persistencia/alumno.orm-entity';
import { RegistroReasignacionOrmEntity } from '../src/infrastructure/alumnos/persistencia/registro-reasignacion.orm-entity';
import { RepositorioAlumnoMysql } from '../src/infrastructure/alumnos/persistencia/repositorio-alumno-mysql';
import { UnidadDeTrabajoMysql } from '../src/infrastructure/alumnos/persistencia/unidad-de-trabajo-mysql';
import { EjercicioOrmEntity } from '../src/infrastructure/catalogo/persistencia/ejercicio.orm-entity';
import { RepositorioEjercicioMysql } from '../src/infrastructure/catalogo/persistencia/repositorio-ejercicio-mysql';
import { CuentaOrmEntity } from '../src/infrastructure/identidad/persistencia/cuenta.orm-entity';
import { RepositorioCuentaMysql } from '../src/infrastructure/identidad/persistencia/repositorio-cuenta-mysql';
import { RepositorioSesionAutenticacionMysql } from '../src/infrastructure/identidad/persistencia/repositorio-sesion-autenticacion-mysql';
import { SesionAutenticacionOrmEntity } from '../src/infrastructure/identidad/persistencia/sesion-autenticacion.orm-entity';
import { VerificadorAsignacionesMysql } from '../src/infrastructure/identidad/persistencia/verificador-asignaciones-mysql';
import { GeneradorIdentidadCripto } from '../src/infrastructure/identidad/seguridad/generador-identidad-cripto';
import { RelojSistemaReal } from '../src/infrastructure/identidad/seguridad/reloj-sistema-real';
import { ServicioHashScrypt } from '../src/infrastructure/identidad/seguridad/servicio-hash-scrypt';
import { MedicionCorporalOrmEntity } from '../src/infrastructure/mediciones/persistencia/medicion-corporal.orm-entity';
import { RepositorioMedicionMysql } from '../src/infrastructure/mediciones/persistencia/repositorio-medicion-mysql';
import { DiaPlanOrmEntity } from '../src/infrastructure/planes/persistencia/dia-plan.orm-entity';
import { OcurrenciaPlanOrmEntity } from '../src/infrastructure/planes/persistencia/ocurrencia-plan.orm-entity';
import { PlanEntrenamientoOrmEntity } from '../src/infrastructure/planes/persistencia/plan-entrenamiento.orm-entity';
import { PlanEstructuraConfigOrmEntity } from '../src/infrastructure/planes/persistencia/plan-estructura-config.orm-entity';
import { PlanSemanaPrescripcionOrmEntity } from '../src/infrastructure/planes/persistencia/plan-semana-prescripcion.orm-entity';
import { RepositorioPlanMysql } from '../src/infrastructure/planes/persistencia/repositorio-plan-mysql';
import { EjercicioEnSesionOrmEntity } from '../src/infrastructure/sesiones/persistencia/ejercicio-en-sesion.orm-entity';
import { RepositorioSesionEntrenamientoMysql } from '../src/infrastructure/sesiones/persistencia/repositorio-sesion-entrenamiento-mysql';
import { SerieRegistradaOrmEntity } from '../src/infrastructure/sesiones/persistencia/serie-registrada.orm-entity';
import { SesionEntrenamientoOrmEntity } from '../src/infrastructure/sesiones/persistencia/sesion-entrenamiento.orm-entity';
import { AlumnosAdministracionController } from '../src/presentation/alumnos/alumnos-administracion.controller';
import { AlumnosProfesorController } from '../src/presentation/alumnos/alumnos-profesor.controller';
import { EjerciciosController } from '../src/presentation/catalogo/ejercicios.controller';
import { EvolucionAlumnoProfesorController } from '../src/presentation/evolucion/evolucion-alumno-profesor.controller';
import { MiEvolucionAlumnoController } from '../src/presentation/evolucion/mi-evolucion-alumno.controller';
import { AutenticacionController } from '../src/presentation/identidad/autenticacion.controller';
import { ErrorIdentidadExceptionFilter } from '../src/presentation/identidad/error-identidad.filter';
import { ProfesoresController } from '../src/presentation/identidad/profesores.controller';
import { SesionAutenticadaGuard } from '../src/presentation/identidad/sesion-autenticada.guard';
import { MedicionesAlumnoProfesorController } from '../src/presentation/mediciones/mediciones-alumno-profesor.controller';
import { MisMedicionesAlumnoController } from '../src/presentation/mediciones/mis-mediciones-alumno.controller';
import { MisPlanesAlumnoController } from '../src/presentation/planes/mis-planes-alumno.controller';
import { PlanesProfesorController } from '../src/presentation/planes/planes-profesor.controller';
import { MisSesionesAlumnoController } from '../src/presentation/sesiones/mis-sesiones-alumno.controller';
import { SesionesProfesorController } from '../src/presentation/sesiones/sesiones-profesor.controller';
import { inicializarBaseDatosPrueba, limpiarTablasBasePrueba } from './helpers/test-db.helper';

function unirCookies(actuales: string[], nuevas?: string[] | string): string[] {
  if (!nuevas) return actuales;
  const listaNuevas = Array.isArray(nuevas) ? nuevas : [nuevas];
  const mapa = new Map<string, string>();
  for (const c of actuales) {
    const clave = c.split(';')[0].split('=')[0].trim();
    mapa.set(clave, c);
  }
  for (const c of listaNuevas) {
    const clave = c.split(';')[0].split('=')[0].trim();
    mapa.set(clave, c);
  }
  return Array.from(mapa.values());
}

async function autenticarEnServidor(app: INestApplication, correo: string, contrasena: string) {
  const csrfRes = await request(app.getHttpServer()).get('/api/auth/csrf').expect(200);
  let cookies = unirCookies([], csrfRes.headers['set-cookie']);
  const csrfPrevio = csrfRes.body.csrfToken as string;

  const loginRes = await request(app.getHttpServer())
    .post('/api/auth/login')
    .set('Cookie', cookies)
    .set('X-CSRF-Token', csrfPrevio)
    .send({ correo, contrasena })
    .expect(200);

  cookies = unirCookies(cookies, loginRes.headers['set-cookie']);
  return {
    cookies,
    csrfToken: loginRes.body.csrfToken as string,
  };
}

describe('Integración HTTP + MySQL: Planes por Circuitos y Semanas (E2E en gym_test_db)', () => {
  let dataSource: DataSource;
  let app: INestApplication;
  let unidadDeTrabajo: UnidadDeTrabajoMysql;
  let servicioHash: ServicioHashScrypt;
  let generador: GeneradorIdentidadCripto;
  let inicializarAdminUseCase: InicializarAdministradorInicialUseCase;

  beforeAll(async () => {
    jest.setTimeout(60000);
    dataSource = await inicializarBaseDatosPrueba();

    const repoCuenta = new RepositorioCuentaMysql(dataSource.getRepository(CuentaOrmEntity));
    const repoSesion = new RepositorioSesionAutenticacionMysql(
      dataSource.getRepository(SesionAutenticacionOrmEntity),
    );
    const repoAlumno = new RepositorioAlumnoMysql(
      dataSource.getRepository(AlumnoOrmEntity),
      dataSource.getRepository(RegistroReasignacionOrmEntity),
    );
    const repoEjercicio = new RepositorioEjercicioMysql(
      dataSource.getRepository(EjercicioOrmEntity),
    );
    const repoPlan = new RepositorioPlanMysql(
      dataSource.getRepository(PlanEntrenamientoOrmEntity),
      dataSource.getRepository(DiaPlanOrmEntity),
      dataSource.getRepository(OcurrenciaPlanOrmEntity),
      dataSource.getRepository(EjercicioOrmEntity),
      dataSource.getRepository(CuentaOrmEntity),
      dataSource.getRepository(PlanEstructuraConfigOrmEntity),
      dataSource.getRepository(PlanSemanaPrescripcionOrmEntity),
    );
    const repoSesionEntrenamiento = new RepositorioSesionEntrenamientoMysql(
      dataSource.getRepository(SesionEntrenamientoOrmEntity),
      dataSource.getRepository(EjercicioEnSesionOrmEntity),
      dataSource.getRepository(SerieRegistradaOrmEntity),
    );
    const repoMedicion = new RepositorioMedicionMysql(
      dataSource.getRepository(MedicionCorporalOrmEntity),
    );

    unidadDeTrabajo = new UnidadDeTrabajoMysql(dataSource);
    servicioHash = new ServicioHashScrypt();
    generador = new GeneradorIdentidadCripto();
    const reloj = new RelojSistemaReal();
    const verificador = new VerificadorAsignacionesMysql(repoAlumno);

    inicializarAdminUseCase = new InicializarAdministradorInicialUseCase(
      repoCuenta,
      servicioHash,
      generador,
    );
    const iniciarSesionUseCase = new IniciarSesionUseCase(
      repoCuenta,
      repoSesion,
      servicioHash,
      generador,
      reloj,
    );
    const obtenerSesionActualUseCase = new ObtenerSesionActualUseCase(
      repoSesion,
      repoCuenta,
      reloj,
    );
    const cerrarSesionUseCase = new CerrarSesionUseCase(repoSesion);
    const cambiarContrasenaUseCase = new CambiarContrasenaPropiaUseCase(repoCuenta, servicioHash);
    const crearProfesorUseCase = new CrearProfesorUseCase(repoCuenta, servicioHash, generador);
    const listarProfesoresUseCase = new ListarProfesoresUseCase(repoCuenta);
    const editarProfesorUseCase = new EditarProfesorUseCase(repoCuenta);
    const cambiarEstadoProfesorUseCase = new CambiarEstadoProfesorUseCase(unidadDeTrabajo);

    const crearAlumnoUseCase = new CrearAlumnoUseCase(unidadDeTrabajo, servicioHash, generador);
    const listarAlumnosPropiosUseCase = new ListarAlumnosPropiosUseCase(repoCuenta, repoAlumno);
    const obtenerAlumnoPropioUseCase = new ObtenerAlumnoPropioUseCase(repoCuenta, repoAlumno);
    const editarAlumnoPropioUseCase = new EditarAlumnoPropioUseCase(unidadDeTrabajo);
    const cambiarEstadoAlumnoPropioUseCase = new CambiarEstadoAlumnoPropioUseCase(unidadDeTrabajo);
    const listarAlumnosAdministracionUseCase = new ListarAlumnosAdministracionUseCase(
      repoCuenta,
      repoAlumno,
    );
    const reasignarAlumnoUseCase = new ReasignarAlumnoUseCase(unidadDeTrabajo, generador, reloj);
    const listarHistorialReasignacionesUseCase = new ListarHistorialReasignacionesUseCase(
      repoCuenta,
      repoAlumno,
    );

    const crearEjercicioUseCase = new CrearEjercicioUseCase(repoCuenta, repoEjercicio, generador);
    const listarCatalogoEjerciciosUseCase = new ListarCatalogoEjerciciosUseCase(
      repoCuenta,
      repoEjercicio,
    );
    const obtenerEjercicioUseCase = new ObtenerEjercicioUseCase(repoCuenta, repoEjercicio);
    const editarEjercicioUseCase = new EditarEjercicioUseCase(
      repoCuenta,
      repoEjercicio,
      unidadDeTrabajo,
    );
    const desactivarEjercicioUseCase = new DesactivarEjercicioUseCase(
      repoCuenta,
      repoEjercicio,
      unidadDeTrabajo,
    );

    const crearBorradorPlanUseCase = new CrearBorradorPlanUseCase(
      unidadDeTrabajo,
      generador,
      reloj,
    );
    const guardarBorradorPlanUseCase = new GuardarBorradorPlanUseCase(
      unidadDeTrabajo,
      generador,
      reloj,
    );
    const publicarPlanUseCase = new PublicarPlanUseCase(unidadDeTrabajo, reloj);
    const crearBorradorActualizacionPlanUseCase = new CrearBorradorActualizacionPlanUseCase(
      unidadDeTrabajo,
      generador,
      reloj,
    );
    const descartarBorradorActualizacionUseCase = new DescartarBorradorActualizacionUseCase(
      unidadDeTrabajo,
    );
    const listarPlanesAlumnoProfesorUseCase = new ListarPlanesAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );
    const obtenerPlanProfesorUseCase = new ObtenerPlanProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );
    const listarMisPlanesAlumnoUseCase = new ListarMisPlanesAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );
    const obtenerMiPlanPublicadoUseCase = new ObtenerMiPlanPublicadoUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );

    const iniciarEntrenamientoUseCase = new IniciarEntrenamientoUseCase(
      unidadDeTrabajo,
      generador,
      reloj,
    );
    const obtenerMiSesionEnCursoUseCase = new ObtenerMiSesionEnCursoUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    const guardarAvanceSesionUseCase = new GuardarAvanceSesionUseCase(unidadDeTrabajo, reloj);
    const finalizarSesionUseCase = new FinalizarSesionUseCase(unidadDeTrabajo, reloj);
    const cancelarSesionUseCase = new CancelarSesionUseCase(unidadDeTrabajo, reloj);
    const listarMisSesionesAlumnoUseCase = new ListarMisSesionesAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    const obtenerMiSesionAlumnoUseCase = new ObtenerMiSesionAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    const obtenerEstadoDiasPlanAlumnoUseCase = new ObtenerEstadoDiasPlanAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      repoSesionEntrenamiento,
    );
    const listarSesionesAlumnoProfesorUseCase = new ListarSesionesAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    const obtenerSesionProfesorUseCase = new ObtenerSesionProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    const obtenerSeguimientoPlanProfesorUseCase = new ObtenerSeguimientoPlanProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      repoSesionEntrenamiento,
    );

    const registrarMedicionUseCase = new RegistrarMedicionCorporalUseCase(
      unidadDeTrabajo,
      generador,
      reloj,
    );
    const editarMedicionUseCase = new EditarMedicionCorporalUseCase(unidadDeTrabajo, reloj);
    const eliminarMedicionUseCase = new EliminarMedicionCorporalUseCase(unidadDeTrabajo);
    const listarMisMedicionesUseCase = new ListarMisMedicionesAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoMedicion,
    );
    const listarMedicionesProfeUseCase = new ListarMedicionesAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoMedicion,
    );
    const consultarEvolucionAlumnoUseCase = new ConsultarEvolucionCargasAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoEjercicio,
      repoSesionEntrenamiento,
    );
    const consultarEvolucionProfeUseCase = new ConsultarEvolucionCargasAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoEjercicio,
      repoSesionEntrenamiento,
    );
    const listarEjerciciosEvolucionUseCase = new ListarEjerciciosEvolucionUseCase(
      repoCuenta,
      repoAlumno,
      repoEjercicio,
      repoSesionEntrenamiento,
    );

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [
        AutenticacionController,
        ProfesoresController,
        AlumnosAdministracionController,
        AlumnosProfesorController,
        EjerciciosController,
        PlanesProfesorController,
        MisPlanesAlumnoController,
        MisSesionesAlumnoController,
        SesionesProfesorController,
        MisMedicionesAlumnoController,
        MedicionesAlumnoProfesorController,
        MiEvolucionAlumnoController,
        EvolucionAlumnoProfesorController,
      ],
      providers: [
        Reflector,
        { provide: REPOSITORIO_CUENTA, useValue: repoCuenta },
        { provide: REPOSITORIO_SESION_AUTENTICACION, useValue: repoSesion },
        { provide: REPOSITORIO_ALUMNO, useValue: repoAlumno },
        { provide: REPOSITORIO_EJERCICIO, useValue: repoEjercicio },
        { provide: REPOSITORIO_PLAN, useValue: repoPlan },
        { provide: REPOSITORIO_SESION_ENTRENAMIENTO, useValue: repoSesionEntrenamiento },
        { provide: REPOSITORIO_MEDICION, useValue: repoMedicion },
        { provide: UNIDAD_DE_TRABAJO, useValue: unidadDeTrabajo },
        { provide: SERVICIO_HASH_CONTRASENA, useValue: servicioHash },
        { provide: GENERADOR_IDENTIDAD, useValue: generador },
        { provide: RELOJ_SISTEMA, useValue: reloj },
        { provide: VERIFICADOR_ASIGNACIONES_PROFESOR, useValue: verificador },
        { provide: InicializarAdministradorInicialUseCase, useValue: inicializarAdminUseCase },
        { provide: IniciarSesionUseCase, useValue: iniciarSesionUseCase },
        { provide: ObtenerSesionActualUseCase, useValue: obtenerSesionActualUseCase },
        { provide: CerrarSesionUseCase, useValue: cerrarSesionUseCase },
        { provide: CambiarContrasenaPropiaUseCase, useValue: cambiarContrasenaUseCase },
        { provide: CrearProfesorUseCase, useValue: crearProfesorUseCase },
        { provide: ListarProfesoresUseCase, useValue: listarProfesoresUseCase },
        { provide: EditarProfesorUseCase, useValue: editarProfesorUseCase },
        { provide: CambiarEstadoProfesorUseCase, useValue: cambiarEstadoProfesorUseCase },
        { provide: CrearAlumnoUseCase, useValue: crearAlumnoUseCase },
        { provide: ListarAlumnosPropiosUseCase, useValue: listarAlumnosPropiosUseCase },
        { provide: ObtenerAlumnoPropioUseCase, useValue: obtenerAlumnoPropioUseCase },
        { provide: EditarAlumnoPropioUseCase, useValue: editarAlumnoPropioUseCase },
        { provide: CambiarEstadoAlumnoPropioUseCase, useValue: cambiarEstadoAlumnoPropioUseCase },
        {
          provide: ListarAlumnosAdministracionUseCase,
          useValue: listarAlumnosAdministracionUseCase,
        },
        { provide: ReasignarAlumnoUseCase, useValue: reasignarAlumnoUseCase },
        {
          provide: ListarHistorialReasignacionesUseCase,
          useValue: listarHistorialReasignacionesUseCase,
        },
        { provide: CrearEjercicioUseCase, useValue: crearEjercicioUseCase },
        { provide: ListarCatalogoEjerciciosUseCase, useValue: listarCatalogoEjerciciosUseCase },
        { provide: ObtenerEjercicioUseCase, useValue: obtenerEjercicioUseCase },
        { provide: EditarEjercicioUseCase, useValue: editarEjercicioUseCase },
        { provide: DesactivarEjercicioUseCase, useValue: desactivarEjercicioUseCase },
        { provide: CrearBorradorPlanUseCase, useValue: crearBorradorPlanUseCase },
        { provide: GuardarBorradorPlanUseCase, useValue: guardarBorradorPlanUseCase },
        { provide: PublicarPlanUseCase, useValue: publicarPlanUseCase },
        {
          provide: CrearBorradorActualizacionPlanUseCase,
          useValue: crearBorradorActualizacionPlanUseCase,
        },
        {
          provide: DescartarBorradorActualizacionUseCase,
          useValue: descartarBorradorActualizacionUseCase,
        },
        {
          provide: ListarPlanesAlumnoProfesorUseCase,
          useValue: listarPlanesAlumnoProfesorUseCase,
        },
        { provide: ObtenerPlanProfesorUseCase, useValue: obtenerPlanProfesorUseCase },
        { provide: ListarMisPlanesAlumnoUseCase, useValue: listarMisPlanesAlumnoUseCase },
        { provide: ObtenerMiPlanPublicadoUseCase, useValue: obtenerMiPlanPublicadoUseCase },
        { provide: IniciarEntrenamientoUseCase, useValue: iniciarEntrenamientoUseCase },
        {
          provide: RegistrarEncuestaWellnessUseCase,
          useValue: new RegistrarEncuestaWellnessUseCase(unidadDeTrabajo, reloj),
        },
        { provide: GuardarAvanceSesionUseCase, useValue: guardarAvanceSesionUseCase },
        { provide: FinalizarSesionUseCase, useValue: finalizarSesionUseCase },
        { provide: CancelarSesionUseCase, useValue: cancelarSesionUseCase },
        { provide: ObtenerMiSesionEnCursoUseCase, useValue: obtenerMiSesionEnCursoUseCase },
        { provide: ObtenerMiSesionAlumnoUseCase, useValue: obtenerMiSesionAlumnoUseCase },
        {
          provide: ObtenerEstadoDiasPlanAlumnoUseCase,
          useValue: obtenerEstadoDiasPlanAlumnoUseCase,
        },
        { provide: ListarMisSesionesAlumnoUseCase, useValue: listarMisSesionesAlumnoUseCase },
        { provide: ObtenerSesionProfesorUseCase, useValue: obtenerSesionProfesorUseCase },
        {
          provide: ObtenerSeguimientoPlanProfesorUseCase,
          useValue: obtenerSeguimientoPlanProfesorUseCase,
        },
        {
          provide: ListarSesionesAlumnoProfesorUseCase,
          useValue: listarSesionesAlumnoProfesorUseCase,
        },
        { provide: RegistrarMedicionCorporalUseCase, useValue: registrarMedicionUseCase },
        { provide: EditarMedicionCorporalUseCase, useValue: editarMedicionUseCase },
        { provide: EliminarMedicionCorporalUseCase, useValue: eliminarMedicionUseCase },
        { provide: ListarMisMedicionesAlumnoUseCase, useValue: listarMisMedicionesUseCase },
        {
          provide: ListarMedicionesAlumnoProfesorUseCase,
          useValue: listarMedicionesProfeUseCase,
        },
        {
          provide: ConsultarEvolucionCargasAlumnoUseCase,
          useValue: consultarEvolucionAlumnoUseCase,
        },
        {
          provide: ConsultarEvolucionCargasAlumnoProfesorUseCase,
          useValue: consultarEvolucionProfeUseCase,
        },
        {
          provide: ListarEjerciciosEvolucionUseCase,
          useValue: listarEjerciciosEvolucionUseCase,
        },
        SesionAutenticadaGuard,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new ErrorIdentidadExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  beforeEach(async () => {
    await limpiarTablasBasePrueba(dataSource);
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Administrador General',
      correo: 'admin@gimnasio.local',
      contrasena: 'Admin1234!',
    });
  });

  it('flujo integral: 2 semanas, 2 días, E1 y E2 con 3 ejercicios cada uno, configuración compartida, inicio semana 2, pausas, reanudación, semáforo, evolución y compatibilidad INDIVIDUAL', async () => {
    const hoyArgentina = obtenerFechaLocalArgentina(new Date());

    // 1. Iniciar sesión como Admin y crear Profesor y Alumno
    const adminAuth = await autenticarEnServidor(app, 'admin@gimnasio.local', 'Admin1234!');

    const resProfesor = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', adminAuth.cookies)
      .set('X-CSRF-Token', adminAuth.csrfToken)
      .send({
        nombre: 'Profesor Carlos',
        correo: 'carlos@gimnasio.local',
        contrasenaInicial: 'Carlos1234!',
      })
      .expect(201);
    expect(resProfesor.body.profesor.id).toBeDefined();

    // Login Profesor
    const profesorAuth = await autenticarEnServidor(app, 'carlos@gimnasio.local', 'Carlos1234!');

    // Crear Alumno
    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: 'Pablo Alumno',
        correo: 'pablo@gimnasio.local',
        contrasenaInicial: 'Pablo1234!',
        telefono: '1122334455',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id;

    // Login Alumno
    const alumnoAuth = await autenticarEnServidor(app, 'pablo@gimnasio.local', 'Pablo1234!');

    // 2. Crear catálogo de ejercicios (6 ejercicios para Día 1 y 6 para Día 2)
    // Día 1: E1 (3 ejercicios con repeticiones y carga) + E2 (1 tiempo + 2 repeticiones sin carga)
    const crearEj = async (data: {
      nombre: string;
      grupoMuscular: string;
      modalidad: string;
      admiteCarga: boolean;
      convencionCarga?: string;
    }) => {
      const res = await request(app.getHttpServer())
        .post('/api/ejercicios')
        .set('Cookie', profesorAuth.cookies)
        .set('X-CSRF-Token', profesorAuth.csrfToken)
        .send({
          ...data,
          indicaciones: `Indicaciones para ${data.nombre}`,
        })
        .expect(201);
      return res.body.ejercicio.id as string;
    };

    // Ejercicios Día 1
    const ej1 = await crearEj({
      nombre: 'Sentadilla con barra',
      grupoMuscular: 'Piernas',
      modalidad: 'REPETICIONES',
      admiteCarga: true,
      convencionCarga: 'TOTAL',
    });
    const ej2 = await crearEj({
      nombre: 'Press de banca',
      grupoMuscular: 'Pecho',
      modalidad: 'REPETICIONES',
      admiteCarga: true,
      convencionCarga: 'TOTAL',
    });
    const ej3 = await crearEj({
      nombre: 'Remo con barra',
      grupoMuscular: 'Espalda',
      modalidad: 'REPETICIONES',
      admiteCarga: true,
      convencionCarga: 'TOTAL',
    });
    const ej4 = await crearEj({
      nombre: 'Plancha frontal',
      grupoMuscular: 'Core',
      modalidad: 'TIEMPO',
      admiteCarga: false,
    });
    const ej5 = await crearEj({
      nombre: 'Crunch abdominal',
      grupoMuscular: 'Core',
      modalidad: 'REPETICIONES',
      admiteCarga: false,
    });
    const ej6 = await crearEj({
      nombre: 'Espinales',
      grupoMuscular: 'Espalda',
      modalidad: 'REPETICIONES',
      admiteCarga: false,
    });

    // Ejercicios Día 2
    const ej7 = await crearEj({
      nombre: 'Peso muerto',
      grupoMuscular: 'Piernas',
      modalidad: 'REPETICIONES',
      admiteCarga: true,
      convencionCarga: 'TOTAL',
    });
    const ej8 = await crearEj({
      nombre: 'Press militar',
      grupoMuscular: 'Hombros',
      modalidad: 'REPETICIONES',
      admiteCarga: true,
      convencionCarga: 'TOTAL',
    });
    const ej9 = await crearEj({
      nombre: 'Dominadas',
      grupoMuscular: 'Espalda',
      modalidad: 'REPETICIONES',
      admiteCarga: false,
    });
    const ej10 = await crearEj({
      nombre: 'Plancha lateral',
      grupoMuscular: 'Core',
      modalidad: 'TIEMPO',
      admiteCarga: false,
    });
    const ej11 = await crearEj({
      nombre: 'Elevación de piernas',
      grupoMuscular: 'Core',
      modalidad: 'REPETICIONES',
      admiteCarga: false,
    });
    const ej12 = await crearEj({
      nombre: 'Rueda abdominal',
      grupoMuscular: 'Core',
      modalidad: 'REPETICIONES',
      admiteCarga: false,
    });

    // 3. Crear borrador de plan: 2 semanas, 2 días, ambos usan E1 y E2 con 3 ejercicios cada bloque.
    // Configuración compartida a nivel de plan para E1 y E2:
    const configuracionEstructurasPlan = [
      {
        estructura: 'E1',
        micropausaSegundos: 30,
        macropausaSegundos: 90,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
          { semana: 2, vueltas: 4, repeticiones: 8, rirObjetivo: 1 },
        ],
      },
      {
        estructura: 'E2',
        micropausaSegundos: 20,
        macropausaSegundos: 60,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 15, segundos: 30, rirObjetivo: 2 },
          { semana: 2, vueltas: 3, repeticiones: 12, segundos: 45, rirObjetivo: 1 },
        ],
      },
    ];

    const diasPlan = [
      {
        ocurrencias: [
          { ejercicioId: ej1, bloque: 'E1', cargaKg: 80 },
          { ejercicioId: ej2, bloque: 'E1', cargaKg: 60 },
          { ejercicioId: ej3, bloque: 'E1', cargaKg: 50 },
          { ejercicioId: ej4, bloque: 'E2' },
          { ejercicioId: ej5, bloque: 'E2' },
          { ejercicioId: ej6, bloque: 'E2' },
        ],
      },
      {
        ocurrencias: [
          { ejercicioId: ej7, bloque: 'E1', cargaKg: 90 },
          { ejercicioId: ej8, bloque: 'E1', cargaKg: 40 },
          { ejercicioId: ej9, bloque: 'E1' },
          { ejercicioId: ej10, bloque: 'E2' },
          { ejercicioId: ej11, bloque: 'E2' },
          { ejercicioId: ej12, bloque: 'E2' },
        ],
      },
    ];

    const resCrearPlan = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: 'Plan Circuito 2 Semanas Compartido',
        modalidad: 'CIRCUITO_SEMANAL',
        objetivoEntrenamiento: 'Fuerza funcional y zona media',
        semanas: 2,
        dias: diasPlan,
        configuracionEstructuras: configuracionEstructurasPlan,
      })
      .expect(201);

    const planId = resCrearPlan.body.plan.id;
    expect(resCrearPlan.body.plan.modalidad).toBe('CIRCUITO_SEMANAL');
    expect(resCrearPlan.body.plan.dias).toHaveLength(2);
    expect(resCrearPlan.body.plan.dias[0].ocurrencias).toHaveLength(6);
    expect(resCrearPlan.body.plan.dias[1].ocurrencias).toHaveLength(6);

    const dia1Id = resCrearPlan.body.plan.dias[0].id;
    const dia2Id = resCrearPlan.body.plan.dias[1].id;

    // 4. Guardar borrador explícitamente y recargar: los valores compartidos se conservan
    const resGuardarBorrador = await request(app.getHttpServer())
      .put(`/api/planes/${planId}`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 1,
        nombre: 'Plan Circuito 2 Semanas Compartido Guardado',
        objetivoEntrenamiento: 'Fuerza funcional y zona media conservado',
        semanas: 2,
        dias: [
          {
            id: dia1Id,
            ocurrencias: [
              { ejercicioId: ej1, bloque: 'E1', cargaKg: 85 },
              { ejercicioId: ej2, bloque: 'E1', cargaKg: 65 },
              { ejercicioId: ej3, bloque: 'E1', cargaKg: 55 },
              { ejercicioId: ej4, bloque: 'E2' },
              { ejercicioId: ej5, bloque: 'E2' },
              { ejercicioId: ej6, bloque: 'E2' },
            ],
          },
          {
            id: dia2Id,
            ocurrencias: [
              { ejercicioId: ej7, bloque: 'E1', cargaKg: 95 },
              { ejercicioId: ej8, bloque: 'E1', cargaKg: 45 },
              { ejercicioId: ej9, bloque: 'E1' },
              { ejercicioId: ej10, bloque: 'E2' },
              { ejercicioId: ej11, bloque: 'E2' },
              { ejercicioId: ej12, bloque: 'E2' },
            ],
          },
        ],
        configuracionEstructuras: configuracionEstructurasPlan,
      })
      .expect(200);

    expect(resGuardarBorrador.body.plan.revision).toBe(2);

    // Recargar borrador
    const resRecargarBorrador = await request(app.getHttpServer())
      .get(`/api/planes/${planId}`)
      .set('Cookie', profesorAuth.cookies)
      .expect(200);

    const planRecargado = resRecargarBorrador.body.plan;
    expect(planRecargado.configuracionEstructuras).toHaveLength(3);
    const confE1 = planRecargado.configuracionEstructuras.find(
      (c: { estructura: string }) => c.estructura === 'E1',
    );
    const confE2 = planRecargado.configuracionEstructuras.find(
      (c: { estructura: string }) => c.estructura === 'E2',
    );
    expect(confE1.micropausaSegundos).toBe(30);
    expect(confE1.macropausaSegundos).toBe(90);
    expect(confE1.semanas[0].repeticiones).toBe(10);
    expect(confE1.semanas[1].repeticiones).toBe(8);
    expect(confE2.micropausaSegundos).toBe(20);
    expect(confE2.macropausaSegundos).toBe(60);

    // 5. Publicar el plan
    await request(app.getHttpServer())
      .post(`/api/planes/${planId}/publicar`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 2,
        fechaInicio: hoyArgentina,
        semanas: 2,
      })
      .expect(200);

    // 6. Alumno inicia sesión seleccionando Semana 2 para el Día 1
    const resIniciarSemana2 = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        planId,
        diaPlanId: dia1Id,
        semana: 2,
        wellness: {
          fatiga: 4,
          calidadSueno: 4,
          dolorMuscular: 4,
          nivelEstres: 4,
          estadoAnimico: 4,
        },
      })
      .expect(200);

    expect(resIniciarSemana2.body.retomada).toBe(false);
    const sesion = resIniciarSemana2.body.sesion;
    expect(sesion.modalidad).toBe('CIRCUITO_SEMANAL');
    expect(sesion.semanaSeleccionada).toBe(2);
    expect(sesion.ejercicios).toHaveLength(6);

    // Bloque E1 (ejercicios 1, 2, 3): 4 vueltas (series), 8 repeticiones, RIR 1, micropausa 30s, macropausa 90s
    for (let i = 0; i < 3; i++) {
      const ejSes = sesion.ejercicios[i];
      expect(ejSes.bloque).toBe('E1');
      expect(ejSes.cantidadSeries).toBe(4);
      expect(ejSes.repeticionesPrescritas).toBe(8);
      expect(ejSes.rirObjetivo).toBe(1);
      expect(ejSes.micropausaSegundos).toBe(30);
      expect(ejSes.macropausaSegundos).toBe(90);
      expect(ejSes.series).toHaveLength(4);
    }
    expect(sesion.ejercicios[0].cargaPrescritaKg).toBe(85);
    expect(sesion.ejercicios[1].cargaPrescritaKg).toBe(65);
    expect(sesion.ejercicios[2].cargaPrescritaKg).toBe(55);

    // Bloque E2 (ejercicios 4, 5, 6): 3 vueltas (series), micropausa 20s, macropausa 60s
    // Ejercicio 4 es tiempo (45 segs); Ejercicios 5 y 6 son repeticiones (12 reps, RIR 1)
    expect(sesion.ejercicios[3].bloque).toBe('E2');
    expect(sesion.ejercicios[3].segundosPrescritos).toBe(45);
    expect(sesion.ejercicios[3].cantidadSeries).toBe(3);

    expect(sesion.ejercicios[4].bloque).toBe('E2');
    expect(sesion.ejercicios[4].repeticionesPrescritas).toBe(12);
    expect(sesion.ejercicios[4].rirObjetivo).toBe(1);

    expect(sesion.ejercicios[5].bloque).toBe('E2');
    expect(sesion.ejercicios[5].repeticionesPrescritas).toBe(12);
    expect(sesion.ejercicios[5].rirObjetivo).toBe(1);

    // 7. Pausar o reanudar: al intentar iniciar de nuevo, se reanuda la misma sesión activa conservando semana 2 y prescripción
    const resReanudar = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        planId,
        diaPlanId: dia1Id,
        semana: 2,
        wellness: {
          fatiga: 4,
          calidadSueno: 4,
          dolorMuscular: 4,
          nivelEstres: 4,
          estadoAnimico: 4,
        },
      })
      .expect(200);

    expect(resReanudar.body.retomada).toBe(true);
    expect(resReanudar.body.sesion.id).toBe(sesion.id);
    expect(resReanudar.body.sesion.semanaSeleccionada).toBe(2);

    // 8. Registrar series de todos los ejercicios cumpliendo prescripciones y finalizar
    const payloadEjercicios = sesion.ejercicios.map(
      (ejSes: {
        id: string;
        cargaPrescritaKg: number | null;
        series: Array<{ ordinal: number }>;
      }) => ({
        ejercicioEnSesionId: ejSes.id,
        percepcion: 'ADECUADA',
        series: ejSes.series.map((s: { ordinal: number }) => ({
          ordinal: s.ordinal,
          estado: 'REALIZADA',
          cumplioObjetivo: true,
          cargaKg: ejSes.cargaPrescritaKg ?? undefined,
        })),
      }),
    );

    await request(app.getHttpServer())
      .put(`/api/mis-sesiones/${sesion.id}`)
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        revisionEsperada: 1,
        ejercicios: payloadEjercicios,
      })
      .expect(200);

    // Finalizar sesión
    const resFinalizar = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion.id}/finalizar`)
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        revisionEsperada: 2,
      })
      .expect(200);

    expect(resFinalizar.body.sesion.estado).toBe('FINALIZADA');
    expect(resFinalizar.body.sesion.resumenSemaforo.verdes).toBe(6);
    expect(resFinalizar.body.sesion.resumenSemaforo.amarillos).toBe(0);
    expect(resFinalizar.body.sesion.resumenSemaforo.rojos).toBe(0);

    // 9. Comprobar evolución de cargas para el ejercicio 1
    const resEvolucion = await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ej1}`)
      .set('Cookie', alumnoAuth.cookies)
      .expect(200);

    expect(resEvolucion.body.estado).toBe('UN_PUNTO');
    expect(resEvolucion.body.puntos).toHaveLength(1);
    expect(resEvolucion.body.puntos[0].cargaMaximaKg).toBe(85);

    // 10. Iniciar sesión para el Día 2 en Semana 2: comparte la misma prescripción semanal de E1 y E2
    const resIniciarDia2Semana2 = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        planId,
        diaPlanId: dia2Id,
        semana: 2,
      })
      .expect(200);

    const sesionDia2 = resIniciarDia2Semana2.body.sesion;
    expect(sesionDia2.semanaSeleccionada).toBe(2);
    // E1 en Día 2 tiene 4 series, 8 reps, RIR 1, micropausa 30s, macropausa 90s (idéntico a Día 1)
    expect(sesionDia2.ejercicios[0].cantidadSeries).toBe(4);
    expect(sesionDia2.ejercicios[0].repeticionesPrescritas).toBe(8);
    expect(sesionDia2.ejercicios[0].rirObjetivo).toBe(1);
    expect(sesionDia2.ejercicios[0].cargaPrescritaKg).toBe(95); // Pero con la carga particular del ejercicio de Día 2
    expect(sesionDia2.ejercicios[1].cargaPrescritaKg).toBe(45);

    // Cancelar la sesión de Día 2 para limpiar
    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesionDia2.id}/cancelar`)
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        motivo: 'Limpieza de prueba automatizada',
        revisionEsperada: 1,
      })
      .expect(200);

    // 11. Compatibilidad regresiva: Plan INDIVIDUAL legado
    const resAlumnoLegado = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: 'Alumno Legado',
        correo: 'legado@gimnasio.local',
        contrasenaInicial: 'Legado1234!',
        telefono: '1199887766',
      })
      .expect(201);
    const alumnoLegadoId = resAlumnoLegado.body.alumno.id;

    const alumnoLegadoAuth = await autenticarEnServidor(
      app,
      'legado@gimnasio.local',
      'Legado1234!',
    );

    const resPlanLegado = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoLegadoId}/planes`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: 'Plan Tradicional Individual Legado',
        modalidad: 'INDIVIDUAL',
        objetivoEntrenamiento: 'Mantenimiento tradicional individual',
        semanas: 1,
        dias: [
          {
            ocurrencias: [
              {
                ejercicioId: ej4,
                cantidadSeries: 2,
                segundosPrescritos: 30,
                descansoSegundos: 45,
              },
            ],
          },
        ],
      })
      .expect(201);

    const planLegadoId = resPlanLegado.body.plan.id;
    const diaLegadoId = resPlanLegado.body.plan.dias[0].id;

    await request(app.getHttpServer())
      .post(`/api/planes/${planLegadoId}/publicar`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 1,
        fechaInicio: hoyArgentina,
        semanas: 1,
      })
      .expect(200);

    // Iniciar entrenamiento en plan INDIVIDUAL legado (sin especificar semana)
    const resIniciarLegado = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', alumnoLegadoAuth.cookies)
      .set('X-CSRF-Token', alumnoLegadoAuth.csrfToken)
      .send({
        planId: planLegadoId,
        diaPlanId: diaLegadoId,
      })
      .expect(200);

    expect(resIniciarLegado.body.sesion.modalidad).toBe('INDIVIDUAL');
    expect(resIniciarLegado.body.sesion.semanaSeleccionada).toBeNull();
    expect(resIniciarLegado.body.sesion.ejercicios[0].cantidadSeries).toBe(2);
    expect(resIniciarLegado.body.sesion.ejercicios[0].segundosPrescritos).toBe(30);
    expect(resIniciarLegado.body.sesion.ejercicios[0].bloque).toBeNull();
  });

  it('persistencia y transición de borrador: INDIVIDUAL a CIRCUITO_SEMANAL, preservación de cargas e IDs, borrador incompleto sin pérdida y validación al publicar', async () => {
    const hoyArgentina = obtenerFechaLocalArgentina(new Date());

    const adminAuth = await autenticarEnServidor(app, 'admin@gimnasio.local', 'Admin1234!');

    const sufijo = Math.random().toString(36).substring(2, 7);
    const resProfesor = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', adminAuth.cookies)
      .set('X-CSRF-Token', adminAuth.csrfToken)
      .send({
        nombre: `Profesor Transición ${sufijo}`,
        correo: `proftrans_${sufijo}@gimnasio.local`,
        contrasenaInicial: 'ProfTrans1234!',
      })
      .expect(201);
    expect(resProfesor.body.profesor.id).toBeDefined();
    const profesorAuth = await autenticarEnServidor(
      app,
      `proftrans_${sufijo}@gimnasio.local`,
      'ProfTrans1234!',
    );

    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: `Alumno Transición ${sufijo}`,
        correo: `alutrans_${sufijo}@gimnasio.local`,
        contrasenaInicial: 'AluTrans1234!',
        telefono: '1199887766',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id;

    // Crear 6 ejercicios que admiten carga
    const idsEjercicios: string[] = [];
    for (let i = 1; i <= 6; i += 1) {
      const resEj = await request(app.getHttpServer())
        .post('/api/ejercicios')
        .set('Cookie', profesorAuth.cookies)
        .set('X-CSRF-Token', profesorAuth.csrfToken)
        .send({
          nombre: `Ejercicio Test Transición ${i} ${sufijo}`,
          grupoMuscular: 'Pecho',
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          indicaciones: 'Indicaciones técnicas.',
        })
        .expect(201);
      idsEjercicios.push(resEj.body.ejercicio.id);
    }

    // A. Crear un borrador en modalidad INDIVIDUAL con los 6 ejercicios
    const resBorradorInd = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: 'Plan Inicial Individual',
        modalidad: 'INDIVIDUAL',
        semanas: 2,
        fechaInicioPropuesta: hoyArgentina,
        dias: [
          {
            id: 'dia-trans-1',
            ocurrencias: idsEjercicios.map((ejId, idx) => ({
              id: `oc-trans-${idx + 1}`,
              ejercicioId: ejId,
              cantidadSeries: 3,
              repeticionesPrescritas: 10,
              descansoSegundos: 60,
              cargaKg: 20 + idx * 5,
            })),
          },
        ],
      })
      .expect(201);

    const planId = resBorradorInd.body.plan.id;
    expect(resBorradorInd.body.plan.modalidad).toBe('INDIVIDUAL');
    expect(resBorradorInd.body.plan.revision).toBe(1);

    // D. Verificar que si se guarda como INDIVIDUAL, permanece como INDIVIDUAL
    const resGuardarInd = await request(app.getHttpServer())
      .put(`/api/planes/${planId}`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 1,
        modalidad: 'INDIVIDUAL',
        nombre: 'Plan Inicial Individual Modificado',
        semanas: 2,
        dias: [
          {
            id: 'dia-trans-1',
            ocurrencias: idsEjercicios.map((ejId, idx) => ({
              id: `oc-trans-${idx + 1}`,
              ejercicioId: ejId,
              cantidadSeries: 4,
              repeticionesPrescritas: 12,
              descansoSegundos: 90,
              cargaKg: 22 + idx * 5,
            })),
          },
        ],
      })
      .expect(200);

    expect(resGuardarInd.body.plan.modalidad).toBe('INDIVIDUAL');
    expect(resGuardarInd.body.plan.revision).toBe(2);

    // A (continuación): Pasar explícitamente a CIRCUITO_SEMANAL, asignando 3 ejercicios a E1 y 3 a E2
    const resCambioCircuito = await request(app.getHttpServer())
      .put(`/api/planes/${planId}`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 2,
        modalidad: 'CIRCUITO_SEMANAL',
        nombre: 'Plan Convertido a Circuito',
        semanas: 2,
        dias: [
          {
            id: 'dia-trans-1',
            ocurrencias: idsEjercicios.map((ejId, idx) => ({
              id: `oc-trans-${idx + 1}`,
              ejercicioId: ejId,
              bloque: idx < 3 ? 'E1' : 'E2',
              cargaKg: 25 + idx * 5,
            })),
          },
        ],
        configuracionEstructuras: [
          {
            estructura: 'E1',
            micropausaSegundos: 30,
            macropausaSegundos: 120,
            semanas: [
              { semana: 1, vueltas: 4, repeticiones: 10, rirObjetivo: 2 },
              { semana: 2, vueltas: 4, repeticiones: 8, rirObjetivo: 1 },
            ],
          },
          {
            estructura: 'E2',
            micropausaSegundos: 20,
            macropausaSegundos: 90,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 12, rirObjetivo: 2 },
              { semana: 2, vueltas: 3, repeticiones: 10, rirObjetivo: 1 },
            ],
          },
        ],
      })
      .expect(200);

    expect(resCambioCircuito.body.plan.modalidad).toBe('CIRCUITO_SEMANAL');
    expect(resCambioCircuito.body.plan.revision).toBe(3);

    // Recuperar por GET desde MySQL y verificar persistencia completa
    const resGetMysql = await request(app.getHttpServer())
      .get(`/api/planes/${planId}`)
      .set('Cookie', profesorAuth.cookies)
      .expect(200);

    const planMysql = resGetMysql.body.plan;
    expect(planMysql.modalidad).toBe('CIRCUITO_SEMANAL');
    expect(planMysql.revision).toBe(3);
    expect(planMysql.dias[0].ocurrencias).toHaveLength(6);

    // Verificar conservación de IDs de ocurrencia y cargas objetivo
    for (let idx = 0; idx < 6; idx += 1) {
      const oc = planMysql.dias[0].ocurrencias[idx];
      expect(oc.id).toBe(`oc-trans-${idx + 1}`);
      expect(oc.ejercicioId).toBe(idsEjercicios[idx]);
      expect(oc.bloque).toBe(idx < 3 ? 'E1' : 'E2');
      expect(oc.cargaKg).toBe(25 + idx * 5);
      // Las series individuales deben estar nulas en CIRCUITO_SEMANAL
      expect(oc.cantidadSeries).toBeNull();
      expect(oc.repeticionesPrescritas).toBeNull();
      expect(oc.descansoSegundos).toBeNull();
    }

    // Verificar persistencia de configuración de estructuras en MySQL
    const cfgE1 = planMysql.configuracionEstructuras.find(
      (c: { estructura: string }) => c.estructura === 'E1',
    );
    expect(cfgE1).toBeDefined();
    expect(cfgE1.micropausaSegundos).toBe(30);
    expect(cfgE1.macropausaSegundos).toBe(120);
    expect(cfgE1.semanas[0].vueltas).toBe(4);
    expect(cfgE1.semanas[0].repeticiones).toBe(10);
    expect(cfgE1.semanas[0].rirObjetivo).toBe(2);

    const cfgE2 = planMysql.configuracionEstructuras.find(
      (c: { estructura: string }) => c.estructura === 'E2',
    );
    expect(cfgE2).toBeDefined();
    expect(cfgE2.micropausaSegundos).toBe(20);
    expect(cfgE2.macropausaSegundos).toBe(90);

    // Intento de revertir a INDIVIDUAL debe fallar con 400 MODALIDAD_PLAN_INVALIDA
    const resRevertir = await request(app.getHttpServer())
      .put(`/api/planes/${planId}`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 3,
        modalidad: 'INDIVIDUAL',
      })
      .expect(400);
    expect(resRevertir.body.codigo).toBe('MODALIDAD_PLAN_INVALIDA');

    // B. Borrador incompleto en CIRCUITO_SEMANAL
    const resBorradorIncompleto = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: 'Plan Incompleto',
        objetivoEntrenamiento: 'Objetivo de prueba de prescripción incompleta',
        modalidad: 'CIRCUITO_SEMANAL',
        semanas: 2,
        fechaInicioPropuesta: hoyArgentina,
        dias: [
          {
            id: 'dia-inc-1',
            ocurrencias: [
              {
                id: 'oc-inc-1',
                ejercicioId: idsEjercicios[0],
                bloque: 'E1',
                cargaKg: 50,
              },
            ],
          },
        ],
        configuracionEstructuras: [
          {
            estructura: 'E1',
            micropausaSegundos: 30,
            macropausaSegundos: 60,
            semanas: [
              // Semana 1 sin vueltas ni repeticiones
              { semana: 1, vueltas: null, repeticiones: null },
            ],
          },
        ],
      })
      .expect(201);

    const planIncId = resBorradorIncompleto.body.plan.id;

    // Recargar desde MySQL y verificar que guardó sin perder modalidad
    const resGetInc = await request(app.getHttpServer())
      .get(`/api/planes/${planIncId}`)
      .set('Cookie', profesorAuth.cookies)
      .expect(200);

    expect(resGetInc.body.plan.modalidad).toBe('CIRCUITO_SEMANAL');
    expect(resGetInc.body.plan.dias[0].ocurrencias[0].bloque).toBe('E1');

    // Intento de publicar debe rechazarse con PRESCRIPCION_INCOMPLETA
    const resPublicarInc = await request(app.getHttpServer())
      .post(`/api/planes/${planIncId}/publicar`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 1,
        fechaInicio: hoyArgentina,
        semanas: 2,
      })
      .expect(400);
    expect(resPublicarInc.body.codigo).toBe('PRESCRIPCION_INCOMPLETA');
  });

  it('calentamiento por día E2E (MySQL): guardar borrador, recargar, publicar con snapshot independiente del catálogo, consultar como alumno y finalizar sesión sin valorar calentamiento', async () => {
    const hoyArgentina = obtenerFechaLocalArgentina(new Date());
    const adminAuth = await autenticarEnServidor(app, 'admin@gimnasio.local', 'Admin1234!');

    const sufijo = Math.random().toString(36).substring(2, 7);
    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', adminAuth.cookies)
      .set('X-CSRF-Token', adminAuth.csrfToken)
      .send({
        nombre: `Profesor Calentamiento ${sufijo}`,
        correo: `profcal_${sufijo}@gimnasio.local`,
        contrasenaInicial: 'ProfCal1234!',
      })
      .expect(201);
    const profesorAuth = await autenticarEnServidor(
      app,
      `profcal_${sufijo}@gimnasio.local`,
      'ProfCal1234!',
    );

    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: `Alumno Calentamiento ${sufijo}`,
        correo: `alucal_${sufijo}@gimnasio.local`,
        contrasenaInicial: 'AluCal1234!',
        telefono: '1144556677',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id;
    const alumnoAuth = await autenticarEnServidor(
      app,
      `alucal_${sufijo}@gimnasio.local`,
      'AluCal1234!',
    );

    const resEjCal = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: `Movilidad Hombros ${sufijo}`,
        grupoMuscular: 'Hombros',
        modalidad: 'REPETICIONES',
        admiteCarga: false,
        indicaciones: 'Indicaciones originales de movilidad.',
        urlVideo: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      })
      .expect(201);
    const ejCalId = resEjCal.body.ejercicio.id;

    const resEjPrin = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: `Press Militar ${sufijo}`,
        grupoMuscular: 'Hombros',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Core firme.',
      })
      .expect(201);
    const ejPrinId = resEjPrin.body.ejercicio.id;

    // 1. Crear borrador con calentamiento + principal en E1
    const resCrear = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: 'Plan con Calentamiento MySQL',
        objetivoEntrenamiento: 'Fuerza hombros',
        preparacionFisica: '5 min bici suave',
        modalidad: 'CIRCUITO_SEMANAL',
        semanas: 2,
        fechaInicioPropuesta: hoyArgentina,
        dias: [
          {
            id: 'dia-cal-1',
            calentamiento: [
              {
                id: 'cal-oc-1',
                ejercicioId: ejCalId,
                cantidadSeries: 2,
                repeticionesPrescritas: 12,
                notaCalentamiento: 'Lento y sin dolor',
              },
            ],
            ocurrencias: [
              {
                id: 'prin-oc-1',
                ejercicioId: ejPrinId,
                bloque: 'E1',
                cargaKg: 40,
              },
            ],
          },
        ],
        configuracionEstructuras: [
          {
            estructura: 'E1',
            micropausaSegundos: 30,
            macropausaSegundos: 90,
            semanas: [
              { semana: 1, vueltas: 2, repeticiones: 8, rirObjetivo: 2 },
              { semana: 2, vueltas: 3, repeticiones: 8, rirObjetivo: 1 },
            ],
          },
        ],
      })
      .expect(201);

    const planId = resCrear.body.plan.id;

    // 2. Recargar borrador desde MySQL y verificar persistencia de calentamiento
    const resRecargar = await request(app.getHttpServer())
      .get(`/api/planes/${planId}`)
      .set('Cookie', profesorAuth.cookies)
      .expect(200);

    expect(resRecargar.body.plan.dias[0].calentamiento).toHaveLength(1);
    expect(resRecargar.body.plan.dias[0].calentamiento[0].id).toBe('cal-oc-1');
    expect(resRecargar.body.plan.dias[0].calentamiento[0].cantidadSeries).toBe(2);
    expect(resRecargar.body.plan.dias[0].calentamiento[0].repeticionesPrescritas).toBe(12);
    expect(resRecargar.body.plan.dias[0].calentamiento[0].notaCalentamiento).toBe(
      'Lento y sin dolor',
    );
    expect(resRecargar.body.plan.dias[0].calentamiento[0].videoId).toBe('dQw4w9WgXcQ');

    // 3. Publicar el plan
    await request(app.getHttpServer())
      .post(`/api/planes/${planId}/publicar`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        revisionEsperada: 1,
        fechaInicio: hoyArgentina,
        semanas: 2,
      })
      .expect(200);

    // 4. Editar el ejercicio de calentamiento en el catálogo después de publicar (indicaciones nuevas)
    await request(app.getHttpServer())
      .put(`/api/ejercicios/${ejCalId}`)
      .set('Cookie', profesorAuth.cookies)
      .set('X-CSRF-Token', profesorAuth.csrfToken)
      .send({
        nombre: `Movilidad Hombros ${sufijo}`,
        grupoMuscular: 'Hombros',
        modalidad: 'REPETICIONES',
        admiteCarga: false,
        indicaciones: 'Indicaciones modificadas posteriormente.',
      })
      .expect(200);

    // 5. El alumno consulta su plan publicado y ve el snapshot original congelado del calentamiento
    const resPlanAlumno = await request(app.getHttpServer())
      .get(`/api/mis-planes/${planId}`)
      .set('Cookie', alumnoAuth.cookies)
      .expect(200);

    expect(resPlanAlumno.body.plan.dias[0].calentamiento).toHaveLength(1);
    expect(resPlanAlumno.body.plan.dias[0].calentamiento[0].nombreEjercicio).toBe(
      `Movilidad Hombros ${sufijo}`,
    );
    expect(resPlanAlumno.body.plan.dias[0].calentamiento[0].indicaciones).toBe(
      'Indicaciones originales de movilidad.',
    );

    // 6. El alumno inicia entrenamiento (Semana 1) y recibe calentamiento 1 sola vez + 1 ejercicio principal
    const resIniciar = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        planId,
        diaPlanId: 'dia-cal-1',
        semana: 1,
        wellness: {
          fatiga: 4,
          calidadSueno: 4,
          dolorMuscular: 4,
          nivelEstres: 4,
          estadoAnimico: 4,
        },
      })
      .expect(200);

    const sesion = resIniciar.body.sesion;
    expect(sesion.calentamiento).toHaveLength(1);
    expect(sesion.calentamiento[0].nombreEjercicio).toBe(`Movilidad Hombros ${sufijo}`);
    expect(sesion.calentamiento[0].notaCalentamiento).toBe('Lento y sin dolor');
    expect(sesion.ejercicios).toHaveLength(1);

    // 7. Finalizar sesión registrando solo el ejercicio principal (sin tocar ni valorar calentamiento)
    const ejSesId = sesion.ejercicios[0].id;
    const resFin = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion.id}/finalizar`)
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        revisionEsperada: sesion.revision,
        ejercicios: [
          {
            ejercicioEnSesionId: ejSesId,
            percepcion: 'ADECUADA',
            series: [
              { ordinal: 1, estado: 'REALIZADA', cumplioObjetivo: true, cargaKg: 40 },
              { ordinal: 2, estado: 'REALIZADA', cumplioObjetivo: true, cargaKg: 40 },
            ],
          },
        ],
      })
      .expect(200);

    expect(resFin.body.sesion.estado).toBe('FINALIZADA');
    expect(resFin.body.sesion.resumenSemaforo).toEqual({ verdes: 1, amarillos: 0, rojos: 0 });
    expect(resFin.body.sesion.calentamiento).toHaveLength(1);
  });

  it('concurrencia MySQL (DDD-02 y DDD-03): serializa Wellness vs cierre/revisión y publicación/modificación/reasignación sin deadlocks', async () => {
    const sufijo = Date.now();
    const adminAuth = await autenticarEnServidor(app, 'admin@gimnasio.local', 'Admin1234!');

    // Crear Profesores A y B
    const resProfeA = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', adminAuth.cookies)
      .set('X-CSRF-Token', adminAuth.csrfToken)
      .send({
        nombre: 'Profe Concurrencia A',
        correo: `profe.conc.a.${sufijo}@gimnasio.local`,
        contrasenaInicial: 'Profe1234!',
      })
      .expect(201);

    const resProfeB = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', adminAuth.cookies)
      .set('X-CSRF-Token', adminAuth.csrfToken)
      .send({
        nombre: 'Profe Concurrencia B',
        correo: `profe.conc.b.${sufijo}@gimnasio.local`,
        contrasenaInicial: 'Profe1234!',
      })
      .expect(201);
    const profeBId = resProfeB.body.profesor.id as string;
    expect(resProfeA.body.profesor.id).toBeTruthy();

    const profeAAuth = await autenticarEnServidor(
      app,
      `profe.conc.a.${sufijo}@gimnasio.local`,
      'Profe1234!',
    );

    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', profeAAuth.cookies)
      .set('X-CSRF-Token', profeAAuth.csrfToken)
      .send({
        nombre: 'Alumno Concurrencia',
        correo: `alumno.conc.${sufijo}@gimnasio.local`,
        contrasenaInicial: 'Alumno1234!',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id as string;

    const alumnoAuth = await autenticarEnServidor(
      app,
      `alumno.conc.${sufijo}@gimnasio.local`,
      'Alumno1234!',
    );

    const resEj = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', profeAAuth.cookies)
      .set('X-CSRF-Token', profeAAuth.csrfToken)
      .send({
        nombre: `Sentadilla Conc ${sufijo}`,
        grupoMuscular: 'Piernas',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
      })
      .expect(201);
    const ejId = resEj.body.ejercicio.id as string;

    // Crear y publicar plan v1
    const resPlan = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', profeAAuth.cookies)
      .set('X-CSRF-Token', profeAAuth.csrfToken)
      .send({
        modalidad: 'CIRCUITO_SEMANAL',
        nombre: 'Plan Concurrencia',
        objetivoEntrenamiento: 'Fuerza',
        semanas: 2,
      })
      .expect(201);
    const planV1Id = resPlan.body.plan.id as string;

    const hoyArgentina = new Date().toLocaleDateString('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
    });
    const resGuardar = await request(app.getHttpServer())
      .put(`/api/planes/${planV1Id}`)
      .set('Cookie', profeAAuth.cookies)
      .set('X-CSRF-Token', profeAAuth.csrfToken)
      .send({
        revisionEsperada: resPlan.body.plan.revision,
        modalidad: 'CIRCUITO_SEMANAL',
        nombre: 'Plan Concurrencia',
        objetivoEntrenamiento: 'Fuerza',
        fechaInicioPropuesta: hoyArgentina,
        semanas: 2,
        configuracionEstructuras: [
          {
            estructura: 'E1',
            micropausaSegundos: 30,
            macropausaSegundos: 90,
            semanas: [
              { semana: 1, vueltas: 2, repeticiones: 8, segundos: null, rirObjetivo: 2 },
              { semana: 2, vueltas: 3, repeticiones: 8, segundos: null, rirObjetivo: 1 },
            ],
          },
        ],
        dias: [
          {
            id: 'dia-conc-1',
            ocurrencias: [
              {
                id: 'oc-conc-1',
                ejercicioId: ejId,
                bloque: 'E1',
                cargaKg: 50,
              },
            ],
          },
        ],
      })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/planes/${planV1Id}/publicar`)
      .set('Cookie', profeAAuth.cookies)
      .set('X-CSRF-Token', profeAAuth.csrfToken)
      .send({
        revisionEsperada: resGuardar.body.plan.revision,
        fechaInicio: hoyArgentina,
        semanas: 2,
      })
      .expect(200);

    // --- DDD-02: Concurrencia Wellness + revisión + cierre en MySQL ---
    const resIniciar = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({ planId: planV1Id, diaPlanId: 'dia-conc-1', semana: 1 })
      .expect(200);
    const sesionId = resIniciar.body.sesion.id as string;
    const revInicial = resIniciar.body.sesion.revision as number;

    // Registrar Wellness con revisión actual -> debe incrementar revisión
    const resWell = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesionId}/wellness`)
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        revisionEsperada: revInicial,
        fatiga: 4,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 4,
      })
      .expect(200);
    expect(resWell.body.sesion.revision).toBe(revInicial + 1);

    // Reintentar con revisión obsoleta -> 409 CONFLICTO_REVISION_SESION
    const resObsoleto = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesionId}/wellness`)
      .set('Cookie', alumnoAuth.cookies)
      .set('X-CSRF-Token', alumnoAuth.csrfToken)
      .send({
        revisionEsperada: revInicial,
        fatiga: 3,
        calidadSueno: 3,
        dolorMuscular: 3,
        nivelEstres: 3,
        estadoAnimico: 3,
      })
      .expect(409);
    expect(resObsoleto.body.codigo).toBe('CONFLICTO_REVISION_SESION');

    // Competencia real: cancelar vs actualizar Wellness en paralelo
    const [resConcWell, resConcCancel] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/mis-sesiones/${sesionId}/wellness`)
        .set('Cookie', alumnoAuth.cookies)
        .set('X-CSRF-Token', alumnoAuth.csrfToken)
        .send({
          revisionEsperada: revInicial + 1,
          fatiga: 5,
          calidadSueno: 5,
          dolorMuscular: 5,
          nivelEstres: 5,
          estadoAnimico: 5,
        }),
      request(app.getHttpServer())
        .post(`/api/mis-sesiones/${sesionId}/cancelar`)
        .set('Cookie', alumnoAuth.cookies)
        .set('X-CSRF-Token', alumnoAuth.csrfToken)
        .send({
          revisionEsperada: revInicial + 1,
          motivo: 'Molestia repentina',
        }),
    ]);

    // Ninguna operación debe fallar con 500 (deadlock) y exactamente una gana sobre la revisión revInicial + 1
    expect(resConcWell.status).not.toBe(500);
    expect(resConcCancel.status).not.toBe(500);
    const exitosas = [resConcWell, resConcCancel].filter((r) => r.status === 200);
    const conflictos = [resConcWell, resConcCancel].filter((r) => r.status === 409);
    expect(exitosas).toHaveLength(1);
    expect(conflictos).toHaveLength(1);

    // --- DDD-03: Concurrencia publicación v2 + modificar v1 + reasignar alumno sin deadlock ---
    const resMod = await request(app.getHttpServer())
      .post(`/api/planes/${planV1Id}/modificar`)
      .set('Cookie', profeAAuth.cookies)
      .set('X-CSRF-Token', profeAAuth.csrfToken)
      .send({})
      .expect(200);
    const planV2Id = resMod.body.plan.id as string;
    const revV2 = resMod.body.plan.revision as number;

    const [resPubV2, resModV1, resReasig] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/planes/${planV2Id}/publicar`)
        .set('Cookie', profeAAuth.cookies)
        .set('X-CSRF-Token', profeAAuth.csrfToken)
        .send({
          revisionEsperada: revV2,
          motivoActualizacion: 'Adaptación concurrente',
        }),
      request(app.getHttpServer())
        .post(`/api/planes/${planV1Id}/modificar`)
        .set('Cookie', profeAAuth.cookies)
        .set('X-CSRF-Token', profeAAuth.csrfToken)
        .send({}),
      request(app.getHttpServer())
        .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
        .set('Cookie', adminAuth.cookies)
        .set('X-CSRF-Token', adminAuth.csrfToken)
        .send({ nuevoProfesorId: profeBId }),
    ]);

    // Cero deadlocks (ningún 500) y reasignación siempre exitosa
    expect(resPubV2.status).not.toBe(500);
    expect(resModV1.status).not.toBe(500);
    expect(resReasig.status).toBe(200);
    expect([200, 403]).toContain(resPubV2.status);
  });
});
