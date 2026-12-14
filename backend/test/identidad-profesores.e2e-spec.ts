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
import { CorreoElectronico } from '../src/domain/identidad/correo-electronico.vo';
import { Cuenta } from '../src/domain/identidad/cuenta.entity';
import { EstadoCuenta } from '../src/domain/identidad/estado-cuenta.enum';
import { REPOSITORIO_CUENTA } from '../src/domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../src/domain/identidad/rol-cuenta.enum';
import { REPOSITORIO_ALUMNO } from '../src/domain/alumnos/repositorio-alumno.interface';
import { REPOSITORIO_EJERCICIO } from '../src/domain/catalogo/repositorio-ejercicio.interface';
import { obtenerFechaLocalArgentina } from '../src/domain/planes/fecha-argentina.util';
import { REPOSITORIO_PLAN } from '../src/domain/planes/repositorio-plan.interface';
import { REPOSITORIO_SESION_ENTRENAMIENTO } from '../src/domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { REPOSITORIO_MEDICION } from '../src/domain/mediciones/repositorio-medicion.interface';
import { RegistrarMedicionCorporalUseCase } from '../src/application/mediciones/casos-uso/registrar-medicion-corporal.use-case';
import { EditarMedicionCorporalUseCase } from '../src/application/mediciones/casos-uso/editar-medicion-corporal.use-case';
import { EliminarMedicionCorporalUseCase } from '../src/application/mediciones/casos-uso/eliminar-medicion-corporal.use-case';
import { ListarMisMedicionesAlumnoUseCase } from '../src/application/mediciones/casos-uso/listar-mis-mediciones-alumno.use-case';
import { ListarMedicionesAlumnoProfesorUseCase } from '../src/application/mediciones/casos-uso/listar-mediciones-alumno-profesor.use-case';
import { ConsultarEvolucionCargasAlumnoUseCase } from '../src/application/evolucion/casos-uso/consultar-evolucion-cargas-alumno.use-case';
import { ConsultarEvolucionCargasAlumnoProfesorUseCase } from '../src/application/evolucion/casos-uso/consultar-evolucion-cargas-alumno-profesor.use-case';
import { ListarEjerciciosEvolucionUseCase } from '../src/application/evolucion/casos-uso/listar-ejercicios-evolucion.use-case';
import { MedicionCorporalOrmEntity } from '../src/infrastructure/mediciones/persistencia/medicion-corporal.orm-entity';
import { RepositorioMedicionMysql } from '../src/infrastructure/mediciones/persistencia/repositorio-medicion-mysql';
import { MisMedicionesAlumnoController } from '../src/presentation/mediciones/mis-mediciones-alumno.controller';
import { MedicionesAlumnoProfesorController } from '../src/presentation/mediciones/mediciones-alumno-profesor.controller';
import { MiEvolucionAlumnoController } from '../src/presentation/evolucion/mi-evolucion-alumno.controller';
import { EvolucionAlumnoProfesorController } from '../src/presentation/evolucion/evolucion-alumno-profesor.controller';
import { ErrorIdentidadExceptionFilter } from '../src/presentation/identidad/error-identidad.filter';
import { ConvencionCarga } from '../src/domain/catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../src/domain/catalogo/modalidad-ejercicio.enum';
import { PercepcionEsfuerzo } from '../src/domain/sesiones/percepcion-esfuerzo.enum';
import { EstadoSerie } from '../src/domain/sesiones/estado-serie.enum';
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
import { AutenticacionController } from '../src/presentation/identidad/autenticacion.controller';
import { ProfesoresController } from '../src/presentation/identidad/profesores.controller';
import { SesionAutenticadaGuard } from '../src/presentation/identidad/sesion-autenticada.guard';
import { MisPlanesAlumnoController } from '../src/presentation/planes/mis-planes-alumno.controller';
import { PlanesProfesorController } from '../src/presentation/planes/planes-profesor.controller';
import { MisSesionesAlumnoController } from '../src/presentation/sesiones/mis-sesiones-alumno.controller';
import { SesionesProfesorController } from '../src/presentation/sesiones/sesiones-profesor.controller';
import { inicializarBaseDatosPrueba, limpiarTablasBasePrueba } from './helpers/test-db.helper';

function unirCookies(cookiesPrevias: string[], nuevasSetCookie?: string[] | string): string[] {
  const mapa = new Map<string, string>();
  for (const c of cookiesPrevias) {
    const par = c.split(';')[0];
    const [k, v] = par.split('=');
    if (k) {
      mapa.set(k.trim(), v ?? '');
    }
  }
  const listaNuevas = Array.isArray(nuevasSetCookie)
    ? nuevasSetCookie
    : typeof nuevasSetCookie === 'string'
      ? [nuevasSetCookie]
      : [];

  for (const raw of listaNuevas) {
    const par = raw.split(';')[0];
    const idx = par.indexOf('=');
    if (idx > 0) {
      const k = par.slice(0, idx).trim();
      const v = par.slice(idx + 1).trim();
      if (v === '') {
        mapa.delete(k);
      } else {
        mapa.set(k, v);
      }
    }
  }

  return Array.from(mapa.entries()).map(([k, v]) => `${k}=${v}`);
}

describe('Integración HTTP + MySQL en base exclusiva de pruebas (HU-01, HU-02, HU-03, HU-12, HU-13)', () => {
  let dataSource: DataSource;
  let app: INestApplication;
  let repoCuenta: RepositorioCuentaMysql;
  let repoSesion: RepositorioSesionAutenticacionMysql;
  let repoAlumno: RepositorioAlumnoMysql;
  let repoEjercicio: RepositorioEjercicioMysql;
  let unidadDeTrabajo: UnidadDeTrabajoMysql;
  let servicioHash: ServicioHashScrypt;
  let generador: GeneradorIdentidadCripto;
  let inicializarAdminUseCase: InicializarAdministradorInicialUseCase;
  let instanteSimulado: Date | null = null;

  beforeAll(async () => {
    jest.setTimeout(60000);
    dataSource = await inicializarBaseDatosPrueba();

    repoCuenta = new RepositorioCuentaMysql(dataSource.getRepository(CuentaOrmEntity));
    repoSesion = new RepositorioSesionAutenticacionMysql(
      dataSource.getRepository(SesionAutenticacionOrmEntity),
    );
    repoAlumno = new RepositorioAlumnoMysql(
      dataSource.getRepository(AlumnoOrmEntity),
      dataSource.getRepository(RegistroReasignacionOrmEntity),
    );
    repoEjercicio = new RepositorioEjercicioMysql(dataSource.getRepository(EjercicioOrmEntity));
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
    const relojReal = new RelojSistemaReal();
    const reloj = {
      ahora: () => (instanteSimulado ? new Date(instanteSimulado.getTime()) : relojReal.ahora()),
    };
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
        AlumnosProfesorController,
        AlumnosAdministracionController,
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
        { provide: ObtenerMiSesionEnCursoUseCase, useValue: obtenerMiSesionEnCursoUseCase },
        { provide: GuardarAvanceSesionUseCase, useValue: guardarAvanceSesionUseCase },
        { provide: FinalizarSesionUseCase, useValue: finalizarSesionUseCase },
        { provide: CancelarSesionUseCase, useValue: cancelarSesionUseCase },
        { provide: ListarMisSesionesAlumnoUseCase, useValue: listarMisSesionesAlumnoUseCase },
        { provide: ObtenerMiSesionAlumnoUseCase, useValue: obtenerMiSesionAlumnoUseCase },
        {
          provide: ObtenerEstadoDiasPlanAlumnoUseCase,
          useValue: obtenerEstadoDiasPlanAlumnoUseCase,
        },
        {
          provide: ListarSesionesAlumnoProfesorUseCase,
          useValue: listarSesionesAlumnoProfesorUseCase,
        },
        { provide: ObtenerSesionProfesorUseCase, useValue: obtenerSesionProfesorUseCase },
        {
          provide: ObtenerSeguimientoPlanProfesorUseCase,
          useValue: obtenerSeguimientoPlanProfesorUseCase,
        },
        { provide: RegistrarMedicionCorporalUseCase, useValue: registrarMedicionUseCase },
        { provide: EditarMedicionCorporalUseCase, useValue: editarMedicionUseCase },
        { provide: EliminarMedicionCorporalUseCase, useValue: eliminarMedicionUseCase },
        { provide: ListarMisMedicionesAlumnoUseCase, useValue: listarMisMedicionesUseCase },
        { provide: ListarMedicionesAlumnoProfesorUseCase, useValue: listarMedicionesProfeUseCase },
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

  beforeEach(async () => {
    instanteSimulado = null;
    await limpiarTablasBasePrueba(dataSource);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  async function autenticarEnServidor(correo: string, contrasena: string) {
    const csrfRes = await request(app.getHttpServer()).get('/api/auth/csrf').expect(200);
    let cookies = unirCookies([], csrfRes.headers['set-cookie']);
    const csrfPrevio = csrfRes.body.csrfToken as string;

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrfPrevio)
      .send({ correo, contrasena });

    cookies = unirCookies(cookies, loginRes.headers['set-cookie']);
    return {
      loginRes,
      cookies,
      csrfToken: loginRes.body.csrfToken as string,
    };
  }

  it('MCA-01.1 y MCA-02.1: autentica los tres roles reales (ADMINISTRADOR, PROFESOR y ALUMNO creado por el profesor) con sesión HttpOnly en MySQL', async () => {
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Administrador General',
      correo: 'admin@gimnasio.local',
      contrasena: 'AdminPassword123',
    });

    const sesionAdmin = await autenticarEnServidor('ADMIN@gimnasio.local', 'AdminPassword123');
    expect(sesionAdmin.loginRes.status).toBe(200);
    expect(sesionAdmin.loginRes.body.cuenta.rol).toBe(RolCuenta.ADMINISTRADOR);

    const crearProfeRes = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesora Ana',
        correo: 'ana.profe@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);

    const profeId = crearProfeRes.body.profesor.id as string;

    const sesionProfe = await autenticarEnServidor('ana.profe@gimnasio.local', 'ProfePassword123');
    expect(sesionProfe.loginRes.status).toBe(200);
    expect(sesionProfe.loginRes.body.cuenta.rol).toBe(RolCuenta.PROFESOR);

    // La profesora crea un alumno intentando enviar otro responsable en el body (debe ignorarse y asignarse a ella: MCA-02.1)
    const crearAlumnoRes = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfe.cookies)
      .set('X-CSRF-Token', sesionProfe.csrfToken)
      .send({
        nombre: '  Martín Alumno ',
        correo: '  MARTIN.ALUMNO@gimnasio.local ',
        contrasenaInicial: 'AlumnoPassword123',
        profesorResponsableId: 'id-impostor-ignorado',
      })
      .expect(201);

    expect(crearAlumnoRes.body.alumno).toEqual(
      expect.objectContaining({
        nombre: 'Martín Alumno',
        correo: 'martin.alumno@gimnasio.local',
        estado: EstadoCuenta.ACTIVA,
        profesorResponsableId: profeId,
      }),
    );

    // El alumno ingresa con su cuenta real
    const sesionAlumno = await autenticarEnServidor(
      'martin.alumno@gimnasio.local',
      'AlumnoPassword123',
    );
    expect(sesionAlumno.loginRes.status).toBe(200);
    expect(sesionAlumno.loginRes.body.cuenta.rol).toBe(RolCuenta.ALUMNO);
  });

  it('MCA-01.2, MCA-01.4 y MCA-01.5: rechaza credenciales inválidas con mensaje genérico, permite cambiar contraseña y cerrar sesión', async () => {
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Administrador',
      correo: 'admin@gimnasio.local',
      contrasena: 'AdminPassword123',
    });

    const profeInactivo = Cuenta.crearProfesor({
      id: generador.generarUuid(),
      nombre: 'Profesor Inactivo',
      correo: CorreoElectronico.crear('inactivo@gimnasio.local'),
    });
    profeInactivo.desactivar();
    await repoCuenta.guardarNuevaConCredencial(
      profeInactivo,
      await servicioHash.generarHash('ProfePassword123'),
    );

    const rInexistente = await autenticarEnServidor('noexiste@gimnasio.local', 'AdminPassword123');
    const rErronea = await autenticarEnServidor('admin@gimnasio.local', 'ClaveEquivocada99');
    const rInactiva = await autenticarEnServidor('inactivo@gimnasio.local', 'ProfePassword123');

    expect(rInexistente.loginRes.status).toBe(401);
    expect(rErronea.loginRes.status).toBe(401);
    expect(rInactiva.loginRes.status).toBe(401);
    expect(rInexistente.loginRes.body.mensaje).toBe('Correo electrónico o contraseña inválidos.');
    expect(rErronea.loginRes.body.mensaje).toBe('Correo electrónico o contraseña inválidos.');
    expect(rInactiva.loginRes.body.mensaje).toBe('Correo electrónico o contraseña inválidos.');

    const sesionAdmin = await autenticarEnServidor('admin@gimnasio.local', 'AdminPassword123');
    await request(app.getHttpServer())
      .post('/api/auth/cambiar-contrasena')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        contrasenaActual: 'AdminPassword123',
        nuevaContrasena: 'AdminNuevaPassword456',
      })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', sesionAdmin.cookies)
      .expect(401);
  });

  it('MCA-02.1 a MCA-02.5: alta atómica con rollback en MySQL, unicidad de correo entre roles, aislamiento por profesor, edición y desactivación/reactivación de alumno', async () => {
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Administrador',
      correo: 'admin@gimnasio.local',
      contrasena: 'AdminPassword123',
    });
    const sesionAdmin = await autenticarEnServidor('admin@gimnasio.local', 'AdminPassword123');

    const resProfeA = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor A',
        correo: 'profea@gimnasio.local',
        contrasenaInicial: 'ProfeAPassword123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor B',
        correo: 'profeb@gimnasio.local',
        contrasenaInicial: 'ProfeBPassword123',
      })
      .expect(201);

    const sesionProfeA = await autenticarEnServidor('profea@gimnasio.local', 'ProfeAPassword123');
    const sesionProfeB = await autenticarEnServidor('profeb@gimnasio.local', 'ProfeBPassword123');

    // MCA-02.2: Correo duplicado normalizado frente a cuenta de otro rol (administrador o profesor) se rechaza con 409
    await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Intento Duplicado',
        correo: '  ADMIN@Gimnasio.local ',
        contrasenaInicial: 'AlumnoPass123',
      })
      .expect(409);

    // MCA-02.1: Rollback real en MySQL si falla la inserción del Alumno tras insertar Cuenta
    const spyGuardarNuevo = jest
      .spyOn(RepositorioAlumnoMysql.prototype, 'guardarNuevo')
      .mockRejectedValueOnce(new Error('Fallo SQL simulado en tabla alumnos'));

    await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Alumno Rollback',
        correo: 'rollback@gimnasio.local',
        contrasenaInicial: 'AlumnoPass123',
      })
      .expect(500);

    spyGuardarNuevo.mockRestore();

    const cuentaTrasRollback = await repoCuenta.buscarPorCorreo(
      CorreoElectronico.crear('rollback@gimnasio.local'),
    );
    expect(cuentaTrasRollback).toBeNull();

    // Crear alumno válido con Profesor A
    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Valentina Gómez',
        correo: 'valentina@gimnasio.local',
        contrasenaInicial: 'ValentinaPass123',
      })
      .expect(201);

    const alumnoId = resAlumno.body.alumno.id as string;

    // MCA-02.3: Profesor B no ve a la alumna de A ni puede abrirla, editarla o cambiar su estado por ID
    const listaB = await request(app.getHttpServer())
      .get('/api/alumnos')
      .set('Cookie', sesionProfeB.cookies)
      .expect(200);
    expect(listaB.body.alumnos).toHaveLength(0);

    await request(app.getHttpServer())
      .get(`/api/alumnos/${alumnoId}`)
      .set('Cookie', sesionProfeB.cookies)
      .expect(403);

    await request(app.getHttpServer())
      .put(`/api/alumnos/${alumnoId}`)
      .set('Cookie', sesionProfeB.cookies)
      .set('X-CSRF-Token', sesionProfeB.csrfToken)
      .send({ nombre: 'Intruso', correo: 'intruso@gimnasio.local' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfeB.cookies)
      .set('X-CSRF-Token', sesionProfeB.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(403);

    // MCA-02.4: Profesor A edita nombre y correo; si intenta usar correo ocupado se rechaza conservando lo anterior
    await request(app.getHttpServer())
      .put(`/api/alumnos/${alumnoId}`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({ nombre: 'Valentina', correo: 'PROFEB@gimnasio.local' })
      .expect(409);

    const resEdicion = await request(app.getHttpServer())
      .put(`/api/alumnos/${alumnoId}`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Valentina Clara Gómez',
        correo: 'valentina.clara@gimnasio.local',
      })
      .expect(200);

    expect(resEdicion.body.alumno.nombre).toBe('Valentina Clara Gómez');
    expect(resEdicion.body.alumno.correo).toBe('valentina.clara@gimnasio.local');

    // MCA-02.5: La alumna inicia sesión; Profesor A la desactiva -> su sesión previa queda invalidada
    const sesionValentina = await autenticarEnServidor(
      'valentina.clara@gimnasio.local',
      'ValentinaPass123',
    );
    expect(sesionValentina.loginRes.status).toBe(200);

    const resDesactivarAlumna = await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(200);

    expect(resDesactivarAlumna.body.alumno.estado).toBe(EstadoCuenta.INACTIVA);
    expect(resDesactivarAlumna.body.alumno.profesorResponsableId).toBe(resProfeA.body.profesor.id);

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', sesionValentina.cookies)
      .expect(401);

    // Reactivar restaura acceso conservando datos y responsable
    const resReactivarAlumna = await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({ estado: EstadoCuenta.ACTIVA })
      .expect(200);

    expect(resReactivarAlumna.body.alumno.estado).toBe(EstadoCuenta.ACTIVA);
  });

  it('MCA-13.1 a MCA-13.5 y MCA-12.3 / MCA-12.4: reasignación transaccional con rollback, pérdida/obtención de permisos, desactivación de profesores y coordinación concurrente en MySQL', async () => {
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Administrador',
      correo: 'admin@gimnasio.local',
      contrasena: 'AdminPassword123',
    });
    const sesionAdmin = await autenticarEnServidor('admin@gimnasio.local', 'AdminPassword123');

    const resProfeA = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor A',
        correo: 'profea@gimnasio.local',
        contrasenaInicial: 'ProfeAPassword123',
      })
      .expect(201);

    const resProfeB = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor B',
        correo: 'profeb@gimnasio.local',
        contrasenaInicial: 'ProfeBPassword123',
      })
      .expect(201);

    const profeAId = resProfeA.body.profesor.id as string;
    const profeBId = resProfeB.body.profesor.id as string;

    const sesionProfeA = await autenticarEnServidor('profea@gimnasio.local', 'ProfeAPassword123');
    const sesionProfeB = await autenticarEnServidor('profeb@gimnasio.local', 'ProfeBPassword123');

    // Profesor A crea un alumno
    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Tomás Alumno',
        correo: 'tomas@gimnasio.local',
        contrasenaInicial: 'TomasPassword123',
      })
      .expect(201);

    const alumnoId = resAlumno.body.alumno.id as string;

    // MCA-13.5: Profesor y alumno no pueden consultar ni ejecutar endpoints administrativos de reasignación
    const sesionTomas = await autenticarEnServidor('tomas@gimnasio.local', 'TomasPassword123');
    await request(app.getHttpServer())
      .get('/api/administracion/alumnos')
      .set('Cookie', sesionProfeA.cookies)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/administracion/alumnos/reasignaciones')
      .set('Cookie', sesionTomas.cookies)
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({ nuevoProfesorId: profeBId })
      .expect(403);

    // MCA-12.4: No se puede desactivar a Profesor A mientras tenga a Tomás asignado (activo o inactivo)
    const resBloqueoActivo = await request(app.getHttpServer())
      .patch(`/api/profesores/${profeAId}/estado`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(409);

    expect(resBloqueoActivo.body.codigo).toBe('DESACTIVACION_PROFESOR_CON_ALUMNOS');

    // Incluso si Tomás pasa a INACTIVA, Profesor A tampoco puede desactivarse
    await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/profesores/${profeAId}/estado`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(409);

    // MCA-13.4: Si falla la inserción del historial en la transacción de reasignación, se revierte el cambio de responsable en MySQL
    const originalGuardarReasignacion = RepositorioAlumnoMysql.prototype.guardarReasignacion;
    const spyReasignacionRollback = jest
      .spyOn(RepositorioAlumnoMysql.prototype, 'guardarReasignacion')
      .mockImplementationOnce(async function (this: RepositorioAlumnoMysql, alumnoArg) {
        // Simulamos que el UPDATE ocurre pero el INSERT en registros_reasignacion lanza error dentro de la transacción
        await (
          this as unknown as { ormAlumnoRepo: { update: (...args: unknown[]) => Promise<void> } }
        ).ormAlumnoRepo.update(
          { id: alumnoArg.id },
          { profesorResponsableId: alumnoArg.profesorResponsableId },
        );
        throw new Error('Error SQL simulado al insertar en registros_reasignacion');
      });

    await request(app.getHttpServer())
      .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ nuevoProfesorId: profeBId })
      .expect(500);

    spyReasignacionRollback.mockRestore();
    RepositorioAlumnoMysql.prototype.guardarReasignacion = originalGuardarReasignacion;

    const alumnoEnDbTrasRollback = await repoAlumno.buscarPorId(alumnoId);
    expect(alumnoEnDbTrasRollback?.profesorResponsableId).toBe(profeAId);

    // MCA-13.2 y MCA-13.3: Transferencia válida de Tomás (inactivo) hacia Profesor B conserva su estado INACTIVA
    const resTransferencia = await request(app.getHttpServer())
      .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ nuevoProfesorId: profeBId })
      .expect(200);

    expect(resTransferencia.body.alumno.estado).toBe(EstadoCuenta.INACTIVA);
    expect(resTransferencia.body.alumno.profesorResponsable.id).toBe(profeBId);
    expect(resTransferencia.body.registro.profesorOrigenId).toBe(profeAId);
    expect(resTransferencia.body.registro.profesorDestinoId).toBe(profeBId);

    // Profesor A pierde acceso inmediatamente; Profesor B ahora lo ve y puede reactivarlo
    await request(app.getHttpServer())
      .get(`/api/alumnos/${alumnoId}`)
      .set('Cookie', sesionProfeA.cookies)
      .expect(403);

    const fichaDesdeB = await request(app.getHttpServer())
      .get(`/api/alumnos/${alumnoId}`)
      .set('Cookie', sesionProfeB.cookies)
      .expect(200);
    expect(fichaDesdeB.body.alumno.id).toBe(alumnoId);

    // MCA-12.3: Ahora Profesor A tiene 0 alumnos asignados y puede ser desactivado, invalidando su sesión previa
    await request(app.getHttpServer())
      .patch(`/api/profesores/${profeAId}/estado`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', sesionProfeA.cookies)
      .expect(401);

    // MCA-13.2: No se puede transferir de vuelta hacia Profesor A mientras está inactivo
    await request(app.getHttpServer())
      .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ nuevoProfesorId: profeAId })
      .expect(400);

    // Reactivar Profesor A no le devuelve a Tomás (sigue con Profesor B)
    await request(app.getHttpServer())
      .patch(`/api/profesores/${profeAId}/estado`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ estado: EstadoCuenta.ACTIVA })
      .expect(200);

    // MCA-12.4 y MR-17 (Concurrencia en MySQL):
    // Si una solicitud intenta transferir el alumno a Profesor A al mismo tiempo que otra intenta desactivar a Profesor A,
    // el bloqueo FOR UPDATE serializa ambas transacciones y NUNCA deja al alumno con un responsable inactivo.
    const [resConcTransfer, resConcDeactivate] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
        .set('Cookie', sesionAdmin.cookies)
        .set('X-CSRF-Token', sesionAdmin.csrfToken)
        .send({ nuevoProfesorId: profeAId }),
      request(app.getHttpServer())
        .patch(`/api/profesores/${profeAId}/estado`)
        .set('Cookie', sesionAdmin.cookies)
        .set('X-CSRF-Token', sesionAdmin.csrfToken)
        .send({ estado: EstadoCuenta.INACTIVA }),
    ]);

    // Una de las dos debe haber triunfado (200) y la otra debe haber sido rechazada (400 o 409)
    const codigosConcurrentes = [resConcTransfer.status, resConcDeactivate.status];
    expect(codigosConcurrentes).toContain(200);

    // Verificar invariante global en la base de datos: el responsable actual de Tomás está ACTIVO
    const alumnoFinal = await repoAlumno.buscarPorId(alumnoId);
    const cuentaResponsableFinal = await repoCuenta.buscarPorId(alumnoFinal!.profesorResponsableId);
    expect(cuentaResponsableFinal?.estado).toBe(EstadoCuenta.ACTIVA);
  });

  it('HU-03 (MCA-03.1 a MCA-03.5, MR-01, MR-04, MR-05, MR-06): catálogo compartido entre profesores activos, búsqueda acento-insensible con escape SQL, validación YouTube, congelamiento de características tras uso en plan publicado, desactivación y prohibición a admin/alumno', async () => {
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Admin Catálogo',
      correo: 'admin.catalogo@gimnasio.local',
      contrasena: 'AdminPassword123',
    });

    const sesionAdmin = await autenticarEnServidor(
      'admin.catalogo@gimnasio.local',
      'AdminPassword123',
    );

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor Catálogo A',
        correo: 'profe.cat.a@gimnasio.local',
        contrasenaInicial: 'ProfeAPassword123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor Catálogo B',
        correo: 'profe.cat.b@gimnasio.local',
        contrasenaInicial: 'ProfeBPassword123',
      })
      .expect(201);

    const sesionProfeA = await autenticarEnServidor(
      'profe.cat.a@gimnasio.local',
      'ProfeAPassword123',
    );
    const sesionProfeB = await autenticarEnServidor(
      'profe.cat.b@gimnasio.local',
      'ProfeBPassword123',
    );

    // Profe A crea un alumno para verificar también que ALUMNO no puede administrar el catálogo
    await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Alumno Catálogo',
        correo: 'alumno.cat@gimnasio.local',
        contrasenaInicial: 'AlumnoPassword123',
      })
      .expect(201);

    const sesionAlumno = await autenticarEnServidor(
      'alumno.cat@gimnasio.local',
      'AlumnoPassword123',
    );

    // MR-01: Administrador y Alumno reciben 403 en solicitudes directas al catálogo
    await request(app.getHttpServer())
      .get('/api/ejercicios')
      .set('Cookie', sesionAdmin.cookies)
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Intento Admin',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
      })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/ejercicios')
      .set('Cookie', sesionAlumno.cookies)
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({
        nombre: 'Intento Alumno',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
      })
      .expect(403);

    // MCA-03.1 y MR-06: Profe A crea ejercicio con enlace YouTube watch?v= y parámetros auxiliares
    const resCrearSentadilla = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Sentadilla búlgara',
        grupoMuscular: 'Cuádriceps',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'POR_MANCUERNA',
        indicaciones: 'Mantener el torso levemente inclinado.',
        urlVideo: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s&feature=shared',
      })
      .expect(201);

    const idSentadilla = resCrearSentadilla.body.ejercicio.id as string;
    expect(resCrearSentadilla.body.ejercicio.videoId).toBe('dQw4w9WgXcQ');
    expect(resCrearSentadilla.body.ejercicio.videoUrlEmbed).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    );
    expect(resCrearSentadilla.body.ejercicio.activo).toBe(true);
    expect(resCrearSentadilla.body.ejercicio.usadoEnPlanPublicado).toBe(false);

    // MR-04: Se permiten nombres duplicados en el catálogo, diferenciados por su ID propio
    const resCrearDuplicado = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfeB.cookies)
      .set('X-CSRF-Token', sesionProfeB.csrfToken)
      .send({
        nombre: 'Sentadilla búlgara',
        grupoMuscular: 'Glúteos',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Variante enfocada en cadera.',
        urlVideo: 'https://youtu.be/aBcDeFgHiJk',
      })
      .expect(201);

    const idSentadillaGluteo = resCrearDuplicado.body.ejercicio.id as string;
    expect(idSentadillaGluteo).not.toBe(idSentadilla);

    // Profe B crea también un ejercicio de TIEMPO sin carga y sin video
    const resPlancha = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfeB.cookies)
      .set('X-CSRF-Token', sesionProfeB.csrfToken)
      .send({
        nombre: 'Plancha abdominal',
        grupoMuscular: 'Core',
        modalidad: 'TIEMPO',
        admiteCarga: false,
        convencionCarga: null,
        indicaciones: '',
        urlVideo: '',
      })
      .expect(201);

    const idPlancha = resPlancha.body.ejercicio.id as string;
    expect(resPlancha.body.ejercicio.videoId).toBeNull();
    expect(resPlancha.body.ejercicio.indicaciones).toBeNull();

    // MCA-03.1: Catálogo compartido entre profesores activos (Profe A ve los creados por Profe B y viceversa)
    const listadoCompartido = await request(app.getHttpServer())
      .get('/api/ejercicios')
      .set('Cookie', sesionProfeA.cookies)
      .expect(200);

    expect(listadoCompartido.body.ejercicios).toHaveLength(3);
    expect(listadoCompartido.body.gruposMusculares).toEqual(['Core', 'Cuádriceps', 'Glúteos']);

    // Orden estable por nombre ascendente e ID ascendente
    expect(listadoCompartido.body.ejercicios[0].nombre).toBe('Plancha abdominal');
    expect(listadoCompartido.body.ejercicios[1].nombre).toBe('Sentadilla búlgara');
    expect(listadoCompartido.body.ejercicios[2].nombre).toBe('Sentadilla búlgara');
    expect(
      listadoCompartido.body.ejercicios[1].id.localeCompare(
        listadoCompartido.body.ejercicios[2].id,
      ),
    ).toBeLessThan(0);

    // MCA-03.2: Búsqueda por nombre sin distinguir mayúsculas ni acentos y combinada con filtro por grupo muscular
    const busquedaSinAcento = await request(app.getHttpServer())
      .get('/api/ejercicios')
      .query({ busqueda: 'BULGARA', grupoMuscular: 'Cuádriceps' })
      .set('Cookie', sesionProfeB.cookies)
      .expect(200);

    expect(busquedaSinAcento.body.ejercicios).toHaveLength(1);
    expect(busquedaSinAcento.body.ejercicios[0].id).toBe(idSentadilla);

    // MCA-03.2: Caracteres % y _ enviados por el usuario no actúan como comodines SQL involuntarios
    const busquedaComodinPorcentaje = await request(app.getHttpServer())
      .get('/api/ejercicios')
      .query({ busqueda: '%' })
      .set('Cookie', sesionProfeA.cookies)
      .expect(200);
    expect(busquedaComodinPorcentaje.body.ejercicios).toEqual([]);

    const busquedaComodinGuionBajo = await request(app.getHttpServer())
      .get('/api/ejercicios')
      .query({ busqueda: '_________' })
      .set('Cookie', sesionProfeA.cookies)
      .expect(200);
    expect(busquedaComodinGuionBajo.body.ejercicios).toEqual([]);

    // MCA-03.1 y MR-06: Un enlace inválido al editar es rechazado con 400 y NO modifica el video previamente guardado en MySQL
    await request(app.getHttpServer())
      .put(`/api/ejercicios/${idSentadilla}`)
      .set('Cookie', sesionProfeB.cookies)
      .set('X-CSRF-Token', sesionProfeB.csrfToken)
      .send({
        nombre: 'Sentadilla búlgara modificada',
        grupoMuscular: 'Cuádriceps',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'POR_MANCUERNA',
        indicaciones: 'Intento fallido',
        urlVideo: 'https://vimeo.com/12345678901',
      })
      .expect(400);

    const detalleTrasErrorUrl = await request(app.getHttpServer())
      .get(`/api/ejercicios/${idSentadilla}`)
      .set('Cookie', sesionProfeA.cookies)
      .expect(200);

    expect(detalleTrasErrorUrl.body.ejercicio.nombre).toBe('Sentadilla búlgara');
    expect(detalleTrasErrorUrl.body.ejercicio.videoId).toBe('dQw4w9WgXcQ');

    // MCA-03.3: Antes de su primera publicación en un plan, se permite editar características válidas y vaciar el video
    const resEdicionPrePublicacion = await request(app.getHttpServer())
      .put(`/api/ejercicios/${idSentadilla}`)
      .set('Cookie', sesionProfeB.cookies)
      .set('X-CSRF-Token', sesionProfeB.csrfToken)
      .send({
        nombre: 'Sentadilla búlgara con barra',
        grupoMuscular: 'Piernas',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Barra sobre trapecios.',
        urlVideo: '',
      })
      .expect(200);

    expect(resEdicionPrePublicacion.body.ejercicio.nombre).toBe('Sentadilla búlgara con barra');
    expect(resEdicionPrePublicacion.body.ejercicio.convencionCarga).toBe('TOTAL');
    expect(resEdicionPrePublicacion.body.ejercicio.videoId).toBeNull();

    // MCA-03.4 y MR-05: Cuando el ejercicio figura como usado en al menos un plan publicado (`usado_en_plan_publicado = 1`),
    // quedan congeladas sus características estructurales y solo se permiten editar indicaciones y video
    await dataSource.query('UPDATE `ejercicios` SET `usado_en_plan_publicado` = 1 WHERE `id` = ?', [
      idSentadilla,
    ]);

    const resIntentoCambioCongelado = await request(app.getHttpServer())
      .put(`/api/ejercicios/${idSentadilla}`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Nuevo nombre prohibido',
        grupoMuscular: 'Piernas',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Indicaciones nuevas',
        urlVideo: 'https://youtu.be/dQw4w9WgXcQ',
      })
      .expect(409);

    expect(resIntentoCambioCongelado.body.codigo).toBe('EJERCICIO_CARACTERISTICAS_CONGELADAS');

    // Pero actualizar únicamente indicaciones y enlace de video sí está permitido después de publicado
    const resEdicionPermitidaPostPublicacion = await request(app.getHttpServer())
      .put(`/api/ejercicios/${idSentadilla}`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .send({
        nombre: 'Sentadilla búlgara con barra',
        grupoMuscular: 'Piernas',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Indicaciones actualizadas tras publicación.',
        urlVideo: 'https://youtu.be/dQw4w9WgXcQ',
      })
      .expect(200);

    expect(resEdicionPermitidaPostPublicacion.body.ejercicio.indicaciones).toBe(
      'Indicaciones actualizadas tras publicación.',
    );
    expect(resEdicionPermitidaPostPublicacion.body.ejercicio.videoId).toBe('dQw4w9WgXcQ');

    // MCA-03.5 y MR-05: Desactivar un ejercicio lo marca como inactivo, lo excluye cuando se consulta soloActivos=true y no admite reactivación
    const resDesactivar = await request(app.getHttpServer())
      .patch(`/api/ejercicios/${idPlancha}/desactivar`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .expect(200);

    expect(resDesactivar.body.ejercicio.activo).toBe(false);

    // Reintentar desactivar un ejercicio ya inactivo devuelve 409
    await request(app.getHttpServer())
      .patch(`/api/ejercicios/${idPlancha}/desactivar`)
      .set('Cookie', sesionProfeA.cookies)
      .set('X-CSRF-Token', sesionProfeA.csrfToken)
      .expect(409);

    const listadoSoloActivos = await request(app.getHttpServer())
      .get('/api/ejercicios')
      .query({ soloActivos: 'true' })
      .set('Cookie', sesionProfeB.cookies)
      .expect(200);

    expect(listadoSoloActivos.body.ejercicios.map((e: { id: string }) => e.id)).not.toContain(
      idPlancha,
    );
  });

  it('HU-04, HU-05, HU-06 (consulta) y HU-03 (MCA-03.4/03.5): flujo completo de borrador, repetición de ejercicio con identidad propia, conflicto de revisión, publicación real, congelamiento en catálogo y consulta del alumno', async () => {
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Admin Planes',
      correo: 'admin.planes@gimnasio.local',
      contrasena: 'AdminPassword123',
    });

    const sesionAdmin = await autenticarEnServidor(
      'admin.planes@gimnasio.local',
      'AdminPassword123',
    );

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor Autor',
        correo: 'profe.autor@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor Ajeno',
        correo: 'profe.ajeno@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);

    const sesionProfeAutor = await autenticarEnServidor(
      'profe.autor@gimnasio.local',
      'ProfePassword123',
    );
    const sesionProfeAjeno = await autenticarEnServidor(
      'profe.ajeno@gimnasio.local',
      'ProfePassword123',
    );

    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        nombre: 'Alumno Planificado',
        correo: 'alumno.plan@gimnasio.local',
        contrasenaInicial: 'AlumnoPassword123',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id as string;

    const sesionAlumno = await autenticarEnServidor(
      'alumno.plan@gimnasio.local',
      'AlumnoPassword123',
    );

    // Crear ejercicios en el catálogo
    const resEjPress = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        nombre: 'Press de banca con barra',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Controlar el descenso al esternón.',
        urlVideo: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      })
      .expect(201);
    const idPress = resEjPress.body.ejercicio.id as string;

    const resEjPlancha = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        nombre: 'Plancha isométrica',
        grupoMuscular: 'Core',
        modalidad: 'TIEMPO',
        admiteCarga: false,
        indicaciones: 'Alinear hombros, cadera y tobillos.',
        urlVideo: 'https://youtu.be/aBcDeFgHiJk',
      })
      .expect(201);
    const idPlancha = resEjPlancha.body.ejercicio.id as string;

    // MCA-04.1 y MCA-04.4: Profesor crea borrador incompleto; las ausencias se guardan como null (no como 0)
    const resCrearBorrador = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        nombre: 'Borrador Fuerza Inicial',
        objetivoEntrenamiento: null,
        preparacionFisica: '5 min bici fija + movilidad',
        semanas: null,
        dias: [
          {
            ocurrencias: [
              {
                ejercicioId: idPress,
                cantidadSeries: 4,
                repeticionesPrescritas: null,
                descansoSegundos: null,
                cargaKg: null,
              },
            ],
          },
        ],
      })
      .expect(201);

    const planId = resCrearBorrador.body.plan.id as string;
    expect(resCrearBorrador.body.plan.estado).toBe('BORRADOR');
    expect(resCrearBorrador.body.plan.revision).toBe(1);
    expect(resCrearBorrador.body.plan.dias[0].ocurrencias[0].repeticionesPrescritas).toBeNull();
    expect(resCrearBorrador.body.plan.dias[0].ocurrencias[0].descansoSegundos).toBeNull();
    expect(resCrearBorrador.body.plan.dias[0].ocurrencias[0].cargaKg).toBeNull();

    // MCA-04.1: El alumno NO ve planes en estado BORRADOR ni puede abrirlos por ID directo
    const misPlanesConBorrador = await request(app.getHttpServer())
      .get('/api/mis-planes')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(misPlanesConBorrador.body.planes).toHaveLength(0);

    await request(app.getHttpServer())
      .get(`/api/mis-planes/${planId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(403);

    // Profesor ajeno o administrador tampoco pueden acceder al borrador
    await request(app.getHttpServer())
      .get(`/api/planes/${planId}`)
      .set('Cookie', sesionProfeAjeno.cookies)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/planes/${planId}`)
      .set('Cookie', sesionAdmin.cookies)
      .expect(403);

    // MCA-05.1: Intentar publicar un borrador incompleto falla con 400 y conserva el estado BORRADOR
    await request(app.getHttpServer())
      .post(`/api/planes/${planId}/publicar`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({ revisionEsperada: 1 })
      .expect(400);

    // MCA-04.2 y MCA-04.3: Guardar borrador completo con 2 días y repitiendo Press de banca en el Día 1 con prescripción distinta
    const hoyArgentina = obtenerFechaLocalArgentina(new Date());
    const resGuardarCompleto = await request(app.getHttpServer())
      .put(`/api/planes/${planId}`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        revisionEsperada: 1,
        nombre: 'Plan Fuerza Mesociclo 1',
        objetivoEntrenamiento: 'Incrementar fuerza máxima en empuje y estabilidad de core.',
        preparacionFisica: '10 min movilidad articular + series de aproximación.',
        fechaInicioPropuesta: hoyArgentina,
        semanas: 2,
        dias: [
          {
            ocurrencias: [
              {
                ejercicioId: idPress,
                cantidadSeries: 4,
                repeticionesPrescritas: 6,
                descansoSegundos: 150,
                cargaKg: 72.5,
              },
              {
                ejercicioId: idPress,
                cantidadSeries: 3,
                repeticionesPrescritas: 10,
                descansoSegundos: 90,
                cargaKg: 57.25,
              },
            ],
          },
          {
            ocurrencias: [
              {
                ejercicioId: idPlancha,
                cantidadSeries: 3,
                segundosPrescritos: 45,
                descansoSegundos: 60,
                cargaKg: null,
              },
            ],
          },
        ],
      })
      .expect(200);

    expect(resGuardarCompleto.body.plan.revision).toBe(2);
    expect(resGuardarCompleto.body.plan.dias).toHaveLength(2);
    expect(resGuardarCompleto.body.plan.dias[0].ocurrencias).toHaveLength(2);
    expect(resGuardarCompleto.body.plan.dias[0].ocurrencias[0].id).not.toBe(
      resGuardarCompleto.body.plan.dias[0].ocurrencias[1].id,
    );
    expect(resGuardarCompleto.body.plan.dias[0].ocurrencias[0].cargaKg).toBe(72.5);
    expect(resGuardarCompleto.body.plan.dias[0].ocurrencias[1].cargaKg).toBe(57.25);

    // MCA-04.5: Intentar guardar con revisión desactualizada (1 en vez de 2) devuelve 409 CONFLICTO_REVISION_PLAN
    const resConflictoRevision = await request(app.getHttpServer())
      .put(`/api/planes/${planId}`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        revisionEsperada: 1,
        nombre: 'Sobrescritura inválida',
      })
      .expect(409);
    expect(resConflictoRevision.body.codigo).toBe('CONFLICTO_REVISION_PLAN');

    // MCA-05.1: Publicar el plan
    const resPublicar = await request(app.getHttpServer())
      .post(`/api/planes/${planId}/publicar`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        revisionEsperada: 2,
        fechaInicio: hoyArgentina,
        semanas: 2,
      })
      .expect(200);

    expect(resPublicar.body.plan.estado).toBe('PUBLICADO');
    expect(resPublicar.body.plan.condicionVigencia).toBe('VIGENTE');
    expect(resPublicar.body.plan.fechaInicio).toBe(hoyArgentina);

    // MCA-05.5: Reintentar publicar el mismo plan ya publicado con iguales fechas es idempotente (200)
    await request(app.getHttpServer())
      .post(`/api/planes/${planId}/publicar`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        fechaInicio: hoyArgentina,
        semanas: 2,
      })
      .expect(200);

    // MCA-05.4: Intentar editar un plan publicado devuelve 409 PLAN_PUBLICADO_INMUTABLE
    const resIntentoEditarPublicado = await request(app.getHttpServer())
      .put(`/api/planes/${planId}`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        revisionEsperada: resPublicar.body.plan.revision,
        nombre: 'Intento mutar publicado',
      })
      .expect(409);
    expect(resIntentoEditarPublicado.body.codigo).toBe('PLAN_PUBLICADO_INMUTABLE');

    // MCA-03.4: La publicación real marcó automáticamente usadoEnPlanPublicado = true en Press y Plancha
    const detallePressPostPub = await request(app.getHttpServer())
      .get(`/api/ejercicios/${idPress}`)
      .set('Cookie', sesionProfeAutor.cookies)
      .expect(200);
    expect(detallePressPostPub.body.ejercicio.usadoEnPlanPublicado).toBe(true);

    // Editar indicaciones y video de Press y luego desactivar Plancha en el catálogo (MCA-03.4 y MCA-03.5)
    await request(app.getHttpServer())
      .put(`/api/ejercicios/${idPress}`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .send({
        nombre: 'Press de banca con barra',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Indicaciones nuevas solo para planes futuros.',
        urlVideo: 'https://youtu.be/newVIDEO999',
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/ejercicios/${idPlancha}/desactivar`)
      .set('Cookie', sesionProfeAutor.cookies)
      .set('X-CSRF-Token', sesionProfeAutor.csrfToken)
      .expect(200);

    // MCA-06.1, MCA-06.2 y MCA-06.3: El alumno consulta sus planes y abre el detalle viendo la FichaEjercicio congelada al publicar
    const resMisPlanes = await request(app.getHttpServer())
      .get('/api/mis-planes')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resMisPlanes.body.planes).toHaveLength(1);
    expect(resMisPlanes.body.planes[0].id).toBe(planId);
    expect(resMisPlanes.body.planes[0].condicionVigencia).toBe('VIGENTE');

    const resMiPlanDetalle = await request(app.getHttpServer())
      .get(`/api/mis-planes/${planId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);

    expect(resMiPlanDetalle.body.plan.nombre).toBe('Plan Fuerza Mesociclo 1');
    expect(resMiPlanDetalle.body.plan.dias).toHaveLength(2);
    // Verifica que la ficha publicada conserva las indicaciones y el video del instante de publicación
    expect(resMiPlanDetalle.body.plan.dias[0].ocurrencias[0].indicaciones).toBe(
      'Controlar el descenso al esternón.',
    );
    expect(resMiPlanDetalle.body.plan.dias[0].ocurrencias[0].videoId).toBe('dQw4w9WgXcQ');
    expect(resMiPlanDetalle.body.plan.dias[1].ocurrencias[0].nombreEjercicio).toBe(
      'Plancha isométrica',
    );
  });

  it('MCA-05.3, MCA-05.5, MCA-13.3 y MCA-02.3: serializa publicaciones concurrentes solapadas del mismo alumno en MySQL, revierte fallos atómicamente y respeta reasignación y desactivación/reactivación', async () => {
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Admin Concurrencia Planes',
      correo: 'admin.conc@gimnasio.local',
      contrasena: 'AdminPassword123',
    });
    const sesionAdmin = await autenticarEnServidor('admin.conc@gimnasio.local', 'AdminPassword123');

    const resProfe1 = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profe Uno',
        correo: 'profe1.conc@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);
    const profe1Id = resProfe1.body.profesor.id as string;

    const resProfe2 = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profe Dos',
        correo: 'profe2.conc@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);
    const profe2Id = resProfe2.body.profesor.id as string;

    const sesionProfe1 = await autenticarEnServidor(
      'profe1.conc@gimnasio.local',
      'ProfePassword123',
    );
    const sesionProfe2 = await autenticarEnServidor(
      'profe2.conc@gimnasio.local',
      'ProfePassword123',
    );

    const resAl = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Alumno Concurrencia',
        correo: 'alumno.conc@gimnasio.local',
        contrasenaInicial: 'AlumnoPassword123',
      })
      .expect(201);
    const alumnoId = resAl.body.alumno.id as string;

    const resEj1 = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Remo con barra',
        grupoMuscular: 'Espalda',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
      })
      .expect(201);
    const idEj1 = resEj1.body.ejercicio.id as string;

    const resEj2 = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Peso muerto rumano',
        grupoMuscular: 'Isquiosurales',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
      })
      .expect(201);
    const idEj2 = resEj2.body.ejercicio.id as string;

    const hoy = obtenerFechaLocalArgentina(new Date());

    // Crear 2 borradores completos para el mismo alumno con períodos superpuestos
    const crearBorradorListo = async (nombre: string, ejercicioId: string) => {
      const res = await request(app.getHttpServer())
        .post(`/api/alumnos/${alumnoId}/planes`)
        .set('Cookie', sesionProfe1.cookies)
        .set('X-CSRF-Token', sesionProfe1.csrfToken)
        .send({
          nombre,
          objetivoEntrenamiento: 'Objetivo completo',
          fechaInicioPropuesta: hoy,
          semanas: 2,
          dias: [
            {
              ocurrencias: [
                {
                  ejercicioId,
                  cantidadSeries: 3,
                  repeticionesPrescritas: 8,
                  descansoSegundos: 90,
                  cargaKg: 60,
                },
              ],
            },
          ],
        })
        .expect(201);
      return res.body.plan.id as string;
    };

    const planSolapadoA = await crearBorradorListo('Plan Solapado A', idEj1);
    const planSolapadoB = await crearBorradorListo('Plan Solapado B', idEj1);

    // MCA-05.3: Dos publicaciones concurrentes con vigencias superpuestas para el mismo alumno:
    // El bloqueo FOR UPDATE sobre `alumnos` serializa las transacciones; solo 1 logra 200 y la otra recibe 409 VIGENCIA_SUPERPUESTA
    const [resPubA, resPubB] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/planes/${planSolapadoA}/publicar`)
        .set('Cookie', sesionProfe1.cookies)
        .set('X-CSRF-Token', sesionProfe1.csrfToken)
        .send({ revisionEsperada: 1 }),
      request(app.getHttpServer())
        .post(`/api/planes/${planSolapadoB}/publicar`)
        .set('Cookie', sesionProfe1.cookies)
        .set('X-CSRF-Token', sesionProfe1.csrfToken)
        .send({ revisionEsperada: 1 }),
    ]);

    const codigosEstado = [resPubA.status, resPubB.status].sort();
    expect(codigosEstado).toEqual([200, 409]);
    const respuestaRechazada = resPubA.status === 409 ? resPubA : resPubB;
    expect(respuestaRechazada.body.codigo).toBe('VIGENCIA_SUPERPUESTA');

    // MCA-05.5: Reversión atómica cuando un ejercicio del borrador fue desactivado antes de publicar
    const idPlanFallido = resPubA.status === 409 ? planSolapadoA : planSolapadoB;
    await request(app.getHttpServer())
      .put(`/api/planes/${idPlanFallido}`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        revisionEsperada: 1,
        fechaInicioPropuesta: '2099-01-01',
        semanas: 1,
        dias: [
          {
            ocurrencias: [
              {
                ejercicioId: idEj2,
                cantidadSeries: 3,
                repeticionesPrescritas: 10,
                descansoSegundos: 60,
                cargaKg: 50,
              },
            ],
          },
        ],
      })
      .expect(200);

    // Desactivar idEj2 antes de publicar
    await request(app.getHttpServer())
      .patch(`/api/ejercicios/${idEj2}/desactivar`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .expect(200);

    const resFalloEjInactivo = await request(app.getHttpServer())
      .post(`/api/planes/${idPlanFallido}/publicar`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({ revisionEsperada: 2 })
      .expect(409);
    expect(resFalloEjInactivo.body.codigo).toBe('EJERCICIO_INACTIVO_EN_PLAN');

    // Verificar que idEj2 NO quedó marcado como usadoEnPlanPublicado y el plan sigue en BORRADOR
    const ej2TrasFallo = await request(app.getHttpServer())
      .get(`/api/ejercicios/${idEj2}`)
      .set('Cookie', sesionProfe1.cookies)
      .expect(200);
    expect(ej2TrasFallo.body.ejercicio.usadoEnPlanPublicado).toBe(false);

    // MCA-05.5 (Refinamiento): Provocar fallo DESPUÉS de haber ejecutado las escrituras SQL intra-transacción
    // (después de UPDATE ejercicios SET usado_en_plan_publicado = 1 y UPDATE planes_entrenamiento SET estado = 'PUBLICADO')
    // y comprobar en MySQL que el rollback revierte tanto el plan como el marcado de primer uso en el catálogo.
    const resEj3 = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Press militar de pie',
        grupoMuscular: 'Hombros',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
      })
      .expect(201);
    const idEj3 = resEj3.body.ejercicio.id as string;

    await request(app.getHttpServer())
      .put(`/api/planes/${idPlanFallido}`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        revisionEsperada: 2,
        fechaInicioPropuesta: '2099-02-01',
        semanas: 1,
        dias: [
          {
            ocurrencias: [
              {
                ejercicioId: idEj3,
                cantidadSeries: 3,
                repeticionesPrescritas: 8,
                descansoSegundos: 90,
                cargaKg: 40,
              },
            ],
          },
        ],
      })
      .expect(200);

    const spyObtenerVistaPostEscritura = jest
      .spyOn(RepositorioPlanMysql.prototype, 'obtenerVistaDetallePorId')
      .mockRejectedValueOnce(new Error('Fallo simulado post-escrituras intra-transacción'));

    await request(app.getHttpServer())
      .post(`/api/planes/${idPlanFallido}/publicar`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({ revisionEsperada: 3 })
      .expect(500);

    spyObtenerVistaPostEscritura.mockRestore();

    // Comprobar directamente en MySQL que se revirtieron tanto los cambios del plan/ocurrencias como usado_en_plan_publicado de idEj3
    const filasPlanTrasRollback = await dataSource.query(
      'SELECT `estado`, `publicado_en`, `revision` FROM `planes_entrenamiento` WHERE `id` = ?',
      [idPlanFallido],
    );
    expect(filasPlanTrasRollback[0].estado).toBe('BORRADOR');
    expect(filasPlanTrasRollback[0].publicado_en).toBeNull();
    expect(Number(filasPlanTrasRollback[0].revision)).toBe(3);

    const filasOcurrenciaTrasRollback = await dataSource.query(
      'SELECT o.`ficha_nombre` FROM `ocurrencias_plan` o INNER JOIN `dias_plan` d ON d.`id` = o.`dia_plan_id` WHERE d.`plan_id` = ?',
      [idPlanFallido],
    );
    expect(filasOcurrenciaTrasRollback[0].ficha_nombre).toBeNull();

    const filasEj3TrasRollback = await dataSource.query(
      'SELECT `usado_en_plan_publicado` FROM `ejercicios` WHERE `id` = ?',
      [idEj3],
    );
    expect(Number(filasEj3TrasRollback[0].usado_en_plan_publicado)).toBe(0);

    // MCA-02.3: Desactivar y reactivar al alumno conserva sus planes publicados y borradores
    await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({ nombre: 'Intento con alumno inactivo' })
      .expect(409);

    await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({ estado: EstadoCuenta.ACTIVA })
      .expect(200);

    // MCA-13.3: Reasignar el alumno a Profe 2 conserva los planes y el autor original (Profe 1),
    // pero Profe 1 pierde acceso (403) y Profe 2 lo obtiene (200)
    await request(app.getHttpServer())
      .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ nuevoProfesorId: profe2Id })
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', sesionProfe1.cookies)
      .expect(403);

    const planesParaProfe2 = await request(app.getHttpServer())
      .get(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', sesionProfe2.cookies)
      .expect(200);

    expect(planesParaProfe2.body.planes).toHaveLength(2);
    expect(planesParaProfe2.body.planes[0].autorId).toBe(profe1Id);
    expect(planesParaProfe2.body.planes[0].autorNombre).toBe('Profe Uno');
  });

  it('HU-06, HU-07 y MCA-09.1: ejecuta el flujo completo de inicio de entrenamiento, concurrencia de sesión única, registro de series, finalización aún tras vencer el plan, semáforo (Verde/Amarillo/Rojo), cancelación y consulta paginada tras reasignación y reactivación', async () => {
    instanteSimulado = new Date('2026-08-10T15:00:00.000Z'); // 2026-08-10 en Argentina

    await inicializarAdminUseCase.ejecutar({
      nombre: 'Admin Sesiones',
      correo: 'admin.sesiones@gimnasio.local',
      contrasena: 'AdminPassword123',
    });
    const sesionAdmin = await autenticarEnServidor(
      'admin.sesiones@gimnasio.local',
      'AdminPassword123',
    );

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profe Autor Sesiones',
        correo: 'profe1.sesiones@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);

    const resProfe2 = await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profe Destino Sesiones',
        correo: 'profe2.sesiones@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);
    const profe2Id = resProfe2.body.profesor.id as string;

    const sesionProfe1 = await autenticarEnServidor(
      'profe1.sesiones@gimnasio.local',
      'ProfePassword123',
    );

    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Valentina Alumna',
        correo: 'valentina.sesiones@gimnasio.local',
        contrasenaInicial: 'AlumnoPassword123',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id as string;

    const sesionAlumno = await autenticarEnServidor(
      'valentina.sesiones@gimnasio.local',
      'AlumnoPassword123',
    );

    // Crear ejercicios en el catálogo (con carga y sin carga)
    const resEjSentadilla = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Sentadilla trasera',
        grupoMuscular: 'Cuádriceps',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Romper el paralelo',
        urlVideo: 'https://youtu.be/dQw4w9WgXcQ',
      })
      .expect(201);
    const idSentadilla = resEjSentadilla.body.ejercicio.id as string;

    const resEjPlancha = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Plancha frontal',
        grupoMuscular: 'Core',
        modalidad: 'TIEMPO',
        admiteCarga: false,
        indicaciones: 'Abdomen firme',
      })
      .expect(201);
    const idPlancha = resEjPlancha.body.ejercicio.id as string;

    // Crear un plan publicado con 1 semana (2026-08-10 al 2026-08-16) y dos ocurrencias del mismo ejercicio Sentadilla + 1 de Plancha
    const resPlan = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Plan Agosto Fuerza',
        objetivoEntrenamiento: 'Fuerza de piernas y core',
        fechaInicioPropuesta: '2026-08-10',
        semanas: 1,
        dias: [
          {
            ocurrencias: [
              {
                ejercicioId: idSentadilla,
                cantidadSeries: 2,
                repeticionesPrescritas: 5,
                descansoSegundos: 120,
                cargaKg: 80,
              },
              {
                ejercicioId: idSentadilla,
                cantidadSeries: 1,
                repeticionesPrescritas: 12,
                descansoSegundos: 90,
                cargaKg: 50,
              },
              {
                ejercicioId: idPlancha,
                cantidadSeries: 2,
                segundosPrescritos: 45,
                descansoSegundos: 45,
                cargaKg: null,
              },
            ],
          },
        ],
      })
      .expect(201);
    const planId = resPlan.body.plan.id as string;

    // Intentar iniciar entrenamiento sobre un plan en BORRADOR debe fallar (409 PLAN_NO_VIGENTE_PARA_INICIAR)
    const dia1Id = resPlan.body.plan.dias[0].id as string;
    await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ planId, diaPlanId: dia1Id })
      .expect(409);

    // Publicar el plan
    await request(app.getHttpServer())
      .post(`/api/planes/${planId}/publicar`)
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({ revisionEsperada: 1 })
      .expect(200);

    // Consultar el plan publicado no crea ninguna sesión (MCA-06.4)
    await request(app.getHttpServer())
      .get(`/api/mis-planes/${planId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    const resEnCursoAntes = await request(app.getHttpServer())
      .get('/api/mis-sesiones/en-curso')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resEnCursoAntes.body.sesion).toBeNull();

    // MCA-06.5: Dos solicitudes concurrentes de inicio de entrenamiento para el mismo alumno
    // producen una única sesión EN_CURSO en MySQL (una la inicia y la otra la retoma)
    const [resInicioA, resInicioB] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/mis-sesiones/iniciar')
        .set('Cookie', sesionAlumno.cookies)
        .set('X-CSRF-Token', sesionAlumno.csrfToken)
        .send({ planId, diaPlanId: dia1Id }),
      request(app.getHttpServer())
        .post('/api/mis-sesiones/iniciar')
        .set('Cookie', sesionAlumno.cookies)
        .set('X-CSRF-Token', sesionAlumno.csrfToken)
        .send({ planId, diaPlanId: dia1Id }),
    ]);

    expect(resInicioA.status).toBe(200);
    expect(resInicioB.status).toBe(200);
    expect(resInicioA.body.sesion.id).toBe(resInicioB.body.sesion.id);
    expect([resInicioA.body.retomada, resInicioB.body.retomada].sort()).toEqual([false, true]);

    const sesion1Id = resInicioA.body.sesion.id as string;
    const filasEnCurso = await dataSource.query(
      'SELECT COUNT(*) AS total FROM `sesiones_entrenamiento` WHERE `alumno_id` = ? AND `estado` = ?',
      [alumnoId, 'EN_CURSO'],
    );
    expect(Number(filasEnCurso[0].total)).toBe(1);

    // Verificar que las dos ocurrencias de Sentadilla son independientes (MCA-06.4)
    const ejerciciosSesion = resInicioA.body.sesion.ejercicios as Array<{
      id: string;
      ocurrenciaPlanId: string;
      nombreEjercicio: string;
      cantidadSeries: number;
      cargaPrescritaKg: number | null;
    }>;
    expect(ejerciciosSesion).toHaveLength(3);
    expect(ejerciciosSesion[0].cantidadSeries).toBe(2);
    expect(ejerciciosSesion[0].cargaPrescritaKg).toBe(80);
    expect(ejerciciosSesion[1].cantidadSeries).toBe(1);
    expect(ejerciciosSesion[1].cargaPrescritaKg).toBe(50);

    const ejSentadillaPesadaId = ejerciciosSesion[0].id;
    const ejSentadillaLivianaId = ejerciciosSesion[1].id;
    const ejPlanchaSesionId = ejerciciosSesion[2].id;

    // MCA-07.1 y MCA-07.2: Registrar una serie omitida primero, luego corregirla a realizada (debe limpiar motivoOmision en MySQL)
    const resAvance1 = await request(app.getHttpServer())
      .put(`/api/mis-sesiones/${sesion1Id}`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({
        revisionEsperada: 1,
        ejercicios: [
          {
            ejercicioEnSesionId: ejSentadillaPesadaId,
            series: [
              {
                ordinal: 1,
                estado: 'OMITIDA',
                motivoOmision: 'Rack ocupado temporalmente',
              },
            ],
          },
        ],
      })
      .expect(200);
    expect(resAvance1.body.sesion.revision).toBe(2);

    // Corregir la serie #1 de OMITIDA a REALIZADA y completar el resto salvo la última serie de Plancha
    const resAvance2 = await request(app.getHttpServer())
      .put(`/api/mis-sesiones/${sesion1Id}`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({
        revisionEsperada: 2,
        ejercicios: [
          {
            ejercicioEnSesionId: ejSentadillaPesadaId,
            percepcion: 'DIFICIL', // Todo cumplido pero DIFICIL -> AMARILLO
            series: [
              { ordinal: 1, estado: 'REALIZADA', cumplioObjetivo: true, cargaKg: 80 },
              { ordinal: 2, estado: 'REALIZADA', cumplioObjetivo: true, cargaKg: 82.5 },
            ],
          },
          {
            ejercicioEnSesionId: ejSentadillaLivianaId,
            percepcion: 'FACIL', // Todo cumplido y FACIL -> VERDE
            series: [{ ordinal: 1, estado: 'REALIZADA', cumplioObjetivo: true, cargaKg: 50 }],
          },
          {
            ejercicioEnSesionId: ejPlanchaSesionId,
            series: [{ ordinal: 1, estado: 'REALIZADA', cumplioObjetivo: true }],
          },
        ],
      })
      .expect(200);
    expect(resAvance2.body.sesion.revision).toBe(3);

    // Comprobar en MySQL que el motivo de omisión de la serie #1 de Sentadilla Pesada quedó limpio (NULL)
    const filaSerieCorregida = await dataSource.query(
      'SELECT `estado`, `cumplio_objetivo`, `carga_utilizada_kg`, `motivo_omision` FROM `series_registradas` WHERE `ejercicio_en_sesion_id` = ? AND `ordinal` = 1',
      [ejSentadillaPesadaId],
    );
    expect(filaSerieCorregida[0].estado).toBe('REALIZADA');
    expect(filaSerieCorregida[0].motivo_omision).toBeNull();
    expect(Number(filaSerieCorregida[0].carga_utilizada_kg)).toBe(80);

    // MCA-07.3: Intentar finalizar sin completar la valoración final de Plancha ni la encuesta Wellness
    // debe rechazarse con FINALIZACION_SESION_INVALIDA y mantener la sesión EN_CURSO.
    const resFalloIncompleta = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion1Id}/finalizar`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ revisionEsperada: 3 })
      .expect(400);
    expect(resFalloIncompleta.body.codigo).toBe('FINALIZACION_SESION_INVALIDA');
    expect(resFalloIncompleta.body.mensaje).toMatch(/Plancha frontal/i);
    expect(resFalloIncompleta.body.mensaje).toMatch(/Wellness/i);

    const resSigueEnCurso = await request(app.getHttpServer())
      .get('/api/mis-sesiones/en-curso')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resSigueEnCurso.body.sesion.id).toBe(sesion1Id);
    expect(resSigueEnCurso.body.sesion.estado).toBe('EN_CURSO');
    expect(resSigueEnCurso.body.sesion.revision).toBe(3);

    // Reasignar el alumno a Profe 2 mientras la sesión está EN_CURSO (HU-13, MR-03, MR-18)
    await request(app.getHttpServer())
      .post(`/api/administracion/alumnos/${alumnoId}/reasignaciones`)
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({ nuevoProfesorId: profe2Id })
      .expect(200);

    // Avanzar el reloj más allá del fin de vigencia del plan (el plan venció el 2026-08-16; avanzamos al 2026-08-20)
    // y volver a ingresar (porque la sesión de autenticación HTTP dura 12 horas)
    instanteSimulado = new Date('2026-08-20T18:00:00.000Z');
    const sesionAlumnoPostVencimiento = await autenticarEnServidor(
      'valentina.sesiones@gimnasio.local',
      'AlumnoPassword123',
    );

    // Registrar encuesta Wellness obligatoria mediante API real (incrementa revisión 3 -> 4)
    const resWellnessSesion1 = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion1Id}/wellness`)
      .set('Cookie', sesionAlumnoPostVencimiento.cookies)
      .set('X-CSRF-Token', sesionAlumnoPostVencimiento.csrfToken)
      .send({
        revisionEsperada: 3,
        fatiga: 4,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 4,
      })
      .expect(200);
    expect(resWellnessSesion1.body.sesion.revision).toBe(4);

    // MCA-06.5: La sesión que ya había sido iniciada cuando el plan era vigente PUEDE finalizarse tras vencer el plan.
    // Además enviamos una serie #2 en Plancha con cumplioObjetivo: false -> ROJO (y un color falso en el body que debe ser ignorado).
    const resFinalizar = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion1Id}/finalizar`)
      .set('Cookie', sesionAlumnoPostVencimiento.cookies)
      .set('X-CSRF-Token', sesionAlumnoPostVencimiento.csrfToken)
      .send({
        revisionEsperada: 4,
        semaforo: 'VERDE', // intento de inyección cliente ignorado por el backend (MR-14)
        ejercicios: [
          {
            ejercicioEnSesionId: ejPlanchaSesionId,
            percepcion: 'ADECUADA',
            series: [
              { ordinal: 1, estado: 'REALIZADA', cumplioObjetivo: true },
              { ordinal: 2, estado: 'REALIZADA', cumplioObjetivo: false },
            ],
          },
        ],
      })
      .expect(200);

    expect(resFinalizar.body.sesion.estado).toBe('FINALIZADA');
    expect(resFinalizar.body.sesion.ejercicios[0].semaforo.color).toBe('AMARILLO');
    expect(resFinalizar.body.sesion.ejercicios[1].semaforo.color).toBe('VERDE');
    expect(resFinalizar.body.sesion.ejercicios[2].semaforo.color).toBe('ROJO');
    expect(resFinalizar.body.sesion.ejercicios[2].semaforo.explicacion).toContain(
      'Serie #2: no alcanzó el objetivo de segundos prescrito',
    );
    expect(resFinalizar.body.sesion.resumenSemaforo).toEqual({
      verdes: 1,
      amarillos: 1,
      rojos: 1,
    });

    // Repetir finalizar sobre una sesión ya FINALIZADA es idempotente (200)
    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion1Id}/finalizar`)
      .set('Cookie', sesionAlumnoPostVencimiento.cookies)
      .set('X-CSRF-Token', sesionAlumnoPostVencimiento.csrfToken)
      .send({ revisionEsperada: 4 })
      .expect(200);

    // Intentar editar o cancelar una sesión FINALIZADA se rechaza con 409 SESION_CERRADA_INMUTABLE
    await request(app.getHttpServer())
      .put(`/api/mis-sesiones/${sesion1Id}`)
      .set('Cookie', sesionAlumnoPostVencimiento.cookies)
      .set('X-CSRF-Token', sesionAlumnoPostVencimiento.csrfToken)
      .send({ revisionEsperada: 5, ejercicios: [] })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion1Id}/cancelar`)
      .set('Cookie', sesionAlumnoPostVencimiento.cookies)
      .set('X-CSRF-Token', sesionAlumnoPostVencimiento.csrfToken)
      .send({ motivo: 'Intento cancelar finalizada' })
      .expect(409);

    // Ahora que el plan está VENCIDO (2026-08-20) y no hay sesión abierta, intentar iniciar una nueva sesión sobre ese plan falla (409)
    await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', sesionAlumnoPostVencimiento.cookies)
      .set('X-CSRF-Token', sesionAlumnoPostVencimiento.csrfToken)
      .send({ planId, diaPlanId: dia1Id })
      .expect(409);

    // Volver el reloj a una fecha dentro de la vigencia (2026-08-12) para verificar repetición del mismo día y cancelación con motivo (MCA-06.4, MCA-07.4)
    instanteSimulado = new Date('2026-08-12T15:00:00.000Z');
    const sesionAlumnoDia12 = await autenticarEnServidor(
      'valentina.sesiones@gimnasio.local',
      'AlumnoPassword123',
    );
    const sesionProfe1Dia12 = await autenticarEnServidor(
      'profe1.sesiones@gimnasio.local',
      'ProfePassword123',
    );
    const sesionProfe2Dia12 = await autenticarEnServidor(
      'profe2.sesiones@gimnasio.local',
      'ProfePassword123',
    );
    const resInicio2 = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', sesionAlumnoDia12.cookies)
      .set('X-CSRF-Token', sesionAlumnoDia12.csrfToken)
      .send({ planId, diaPlanId: dia1Id })
      .expect(200);
    expect(resInicio2.body.retomada).toBe(false);
    const sesion2Id = resInicio2.body.sesion.id as string;

    // Cancelar sin motivo debe fallar (400 MOTIVO_INVALIDO)
    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion2Id}/cancelar`)
      .set('Cookie', sesionAlumnoDia12.cookies)
      .set('X-CSRF-Token', sesionAlumnoDia12.csrfToken)
      .send({ motivo: '   ' })
      .expect(400);

    // Cancelar con motivo válido cierra la sesión sin color de semáforo (MCA-07.4)
    const resCancelada = await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion2Id}/cancelar`)
      .set('Cookie', sesionAlumnoDia12.cookies)
      .set('X-CSRF-Token', sesionAlumnoDia12.csrfToken)
      .send({ motivo: 'Malestar estomacal a mitad de sesión' })
      .expect(200);
    expect(resCancelada.body.sesion.estado).toBe('CANCELADA');
    expect(resCancelada.body.sesion.ejercicios[0].semaforo.color).toBeNull();
    expect(resCancelada.body.sesion.ejercicios[0].semaforo.texto).toBe('Cancelada');

    // Profe 1 (anterior responsable) no puede listar ni ver sesiones del alumno reasignado (403)
    await request(app.getHttpServer())
      .get(`/api/alumnos/${alumnoId}/sesiones`)
      .set('Cookie', sesionProfe1Dia12.cookies)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/api/sesiones/${sesion1Id}`)
      .set('Cookie', sesionProfe1Dia12.cookies)
      .expect(403);

    // Profe 2 (nuevo responsable actual) puede listar las sesiones en orden descendente y ver el detalle con semáforo (MCA-07.5, MCA-09.1)
    const resHistorialProfe2 = await request(app.getHttpServer())
      .get(`/api/alumnos/${alumnoId}/sesiones?pagina=1`)
      .set('Cookie', sesionProfe2Dia12.cookies)
      .expect(200);
    expect(resHistorialProfe2.body.tamanoPagina).toBe(20);
    expect(resHistorialProfe2.body.totalItems).toBe(2);
    // La sesión 1 (2026-08-10 15:00) y la sesión 2 (2026-08-12 15:00) ordenadas de más reciente a más antigua:
    expect(resHistorialProfe2.body.items[0].id).toBe(sesion2Id);
    expect(resHistorialProfe2.body.items[1].id).toBe(sesion1Id);

    const resDetalleProfe2 = await request(app.getHttpServer())
      .get(`/api/sesiones/${sesion1Id}`)
      .set('Cookie', sesionProfe2Dia12.cookies)
      .expect(200);
    expect(resDetalleProfe2.body.sesion.resumenSemaforo).toEqual({
      verdes: 1,
      amarillos: 1,
      rojos: 1,
    });

    // MCA-02.3: Desactivar y reactivar al alumno conserva sus sesiones de entrenamiento
    await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfe2Dia12.cookies)
      .set('X-CSRF-Token', sesionProfe2Dia12.csrfToken)
      .send({ estado: EstadoCuenta.INACTIVA })
      .expect(200);

    // Mientras está inactivo, la sesión HTTP previa del alumno recibe 401
    await request(app.getHttpServer())
      .get('/api/mis-sesiones')
      .set('Cookie', sesionAlumnoDia12.cookies)
      .expect(401);

    // Reactivar al alumno y volver a ingresar: conserva intactas sus 2 sesiones
    await request(app.getHttpServer())
      .patch(`/api/alumnos/${alumnoId}/estado`)
      .set('Cookie', sesionProfe2Dia12.cookies)
      .set('X-CSRF-Token', sesionProfe2Dia12.csrfToken)
      .send({ estado: EstadoCuenta.ACTIVA })
      .expect(200);

    const sesionAlumnoReactivado = await autenticarEnServidor(
      'valentina.sesiones@gimnasio.local',
      'AlumnoPassword123',
    );
    const resMisSesionesPostReactivacion = await request(app.getHttpServer())
      .get('/api/mis-sesiones')
      .set('Cookie', sesionAlumnoReactivado.cookies)
      .expect(200);
    expect(resMisSesionesPostReactivacion.body.totalItems).toBe(2);
  });

  it('HU-08 (MCA-08.1 a MCA-08.5): registro de peso corporal, unicidad de fecha en BD, validación fecha futura/pesos y control de acceso', async () => {
    // 1. Inicializar Admin
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Admin Peso',
      correo: 'admin.peso@gimnasio.local',
      contrasena: 'AdminPassword123',
    });
    const sesionAdmin = await autenticarEnServidor('admin.peso@gimnasio.local', 'AdminPassword123');

    // 2. Crear dos profesores
    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor Peso 1',
        correo: 'profe.peso1@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor Peso 2',
        correo: 'profe.peso2@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);

    const sesionProfe1 = await autenticarEnServidor(
      'profe.peso1@gimnasio.local',
      'ProfePassword123',
    );
    const sesionProfe2 = await autenticarEnServidor(
      'profe.peso2@gimnasio.local',
      'ProfePassword123',
    );

    // 3. Profe 1 crea Alumno
    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfe1.cookies)
      .set('X-CSRF-Token', sesionProfe1.csrfToken)
      .send({
        nombre: 'Alumno Peso Test',
        correo: 'alumno.peso@gimnasio.local',
        contrasenaInicial: 'AlumnoPassword123',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id;

    const sesionAlumno = await autenticarEnServidor(
      'alumno.peso@gimnasio.local',
      'AlumnoPassword123',
    );

    // 4. Rechazar fecha futura (MCA-08.2)
    const resFutura = await request(app.getHttpServer())
      .post('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ fecha: '2099-01-01', pesoKg: 75.5 })
      .expect(400);
    expect(resFutura.body.codigo).toBe('FECHA_INVALIDA');

    // 5. Rechazar peso inválido (<= 0 o > 2 decimales sin redondear)
    await request(app.getHttpServer())
      .post('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ fecha: '2026-06-01', pesoKg: 0 })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ fecha: '2026-06-01', pesoKg: 75.123 })
      .expect(400);

    // 6. Registrar medición válida en el pasado (MCA-08.1)
    const resMed1 = await request(app.getHttpServer())
      .post('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ fecha: '2026-06-01', pesoKg: 75.5 })
      .expect(201);
    expect(resMed1.body.fecha).toBe('2026-06-01');
    expect(resMed1.body.pesoKg).toBe(75.5);
    const med1Id = resMed1.body.id;

    // 7. Rechazar fecha duplicada (concurrencia / unicidad en BD - MCA-08.3)
    const resDuplicada = await request(app.getHttpServer())
      .post('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ fecha: '2026-06-01', pesoKg: 76.0 })
      .expect(409);
    expect(resDuplicada.body.codigo).toBe('MEDICION_DUPLICADA');

    // 8. Registrar una segunda medición en la fecha actual (Argentina)
    const fechaHoy = obtenerFechaLocalArgentina(new Date());
    await request(app.getHttpServer())
      .post('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ fecha: fechaHoy, pesoKg: 74.8 })
      .expect(201);

    // 9. Consultar listado propio -> Ordenado por fecha ASC
    const resListado = await request(app.getHttpServer())
      .get('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resListado.body.length).toBe(2);
    expect(resListado.body[0].fecha).toBe('2026-06-01');
    expect(resListado.body[1].fecha).toBe(fechaHoy);

    // 10. Filtrar por rango inclusivo
    const resFiltro = await request(app.getHttpServer())
      .get('/api/mis-mediciones?desde=2026-06-01&hasta=2026-06-05')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resFiltro.body.length).toBe(1);
    expect(resFiltro.body[0].id).toBe(med1Id);

    // 11. Editar medición propia (MCA-08.4)
    const resEdit = await request(app.getHttpServer())
      .put(`/api/mis-mediciones/${med1Id}`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ fecha: '2026-06-01', pesoKg: 75.25 })
      .expect(200);
    expect(resEdit.body.pesoKg).toBe(75.25);

    // 12. Profesor responsable (Profe 1) consulta las mediciones de su alumno (MCA-08.5)
    const resProfe1Consulta = await request(app.getHttpServer())
      .get(`/api/profesores/mis-alumnos/${alumnoId}/mediciones`)
      .set('Cookie', sesionProfe1.cookies)
      .expect(200);
    expect(resProfe1Consulta.body.length).toBe(2);
    expect(resProfe1Consulta.body[0].pesoKg).toBe(75.25);

    // 13. Profesor NO responsable (Profe 2) recibe 403
    await request(app.getHttpServer())
      .get(`/api/profesores/mis-alumnos/${alumnoId}/mediciones`)
      .set('Cookie', sesionProfe2.cookies)
      .expect(403);

    // 14. Administrador recibe 403 (MCA-08.5)
    await request(app.getHttpServer())
      .get(`/api/profesores/mis-alumnos/${alumnoId}/mediciones`)
      .set('Cookie', sesionAdmin.cookies)
      .expect(403);

    // 15. Alumno elimina medición propia (MCA-08.4)
    await request(app.getHttpServer())
      .delete(`/api/mis-mediciones/${med1Id}`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .expect(204);

    const resListadoPostDelete = await request(app.getHttpServer())
      .get('/api/mis-mediciones')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resListadoPostDelete.body.length).toBe(1);

    // 16. Concurrencia real en base de datos para la misma fecha:
    // Queda una sola medición y la otra solicitud recibe 409 MEDICION_DUPLICADA (no 500)
    const fechaConcurrente = '2026-05-15';
    const [resConc1, resConc2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/mis-mediciones')
        .set('Cookie', sesionAlumno.cookies)
        .set('X-CSRF-Token', sesionAlumno.csrfToken)
        .send({ fecha: fechaConcurrente, pesoKg: 78.0 }),
      request(app.getHttpServer())
        .post('/api/mis-mediciones')
        .set('Cookie', sesionAlumno.cookies)
        .set('X-CSRF-Token', sesionAlumno.csrfToken)
        .send({ fecha: fechaConcurrente, pesoKg: 78.5 }),
    ]);

    const estados = [resConc1.status, resConc2.status].sort();
    expect(estados).toEqual([201, 409]);
    const resFallida = resConc1.status === 409 ? resConc1 : resConc2;
    expect(resFallida.body.codigo).toBe('MEDICION_DUPLICADA');
  });

  it('HU-09 (MCA-09.1 a MCA-09.5): consulta de evolución de cargas calculada desde sesiones finalizadas reales', async () => {
    // 1. Inicializar Admin, Profe y Alumno
    await inicializarAdminUseCase.ejecutar({
      nombre: 'Admin Evol',
      correo: 'admin.evol@gimnasio.local',
      contrasena: 'AdminPassword123',
    });
    const sesionAdmin = await autenticarEnServidor('admin.evol@gimnasio.local', 'AdminPassword123');

    await request(app.getHttpServer())
      .post('/api/profesores')
      .set('Cookie', sesionAdmin.cookies)
      .set('X-CSRF-Token', sesionAdmin.csrfToken)
      .send({
        nombre: 'Profesor Evol',
        correo: 'profe.evol@gimnasio.local',
        contrasenaInicial: 'ProfePassword123',
      })
      .expect(201);
    const sesionProfe = await autenticarEnServidor('profe.evol@gimnasio.local', 'ProfePassword123');

    const resAlumno = await request(app.getHttpServer())
      .post('/api/alumnos')
      .set('Cookie', sesionProfe.cookies)
      .set('X-CSRF-Token', sesionProfe.csrfToken)
      .send({
        nombre: 'Alumno Evol Test',
        correo: 'alumno.evol@gimnasio.local',
        contrasenaInicial: 'AlumnoPassword123',
      })
      .expect(201);
    const alumnoId = resAlumno.body.alumno.id;
    const sesionAlumno = await autenticarEnServidor(
      'alumno.evol@gimnasio.local',
      'AlumnoPassword123',
    );

    // 2. Crear dos ejercicios en el catálogo
    const resBanca = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfe.cookies)
      .set('X-CSRF-Token', sesionProfe.csrfToken)
      .send({
        nombre: 'Press de Banca E2E',
        grupoMuscular: 'Pecho',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
      })
      .expect(201);
    const ejBancaId = resBanca.body.ejercicio.id;

    const resPlancha = await request(app.getHttpServer())
      .post('/api/ejercicios')
      .set('Cookie', sesionProfe.cookies)
      .set('X-CSRF-Token', sesionProfe.csrfToken)
      .send({
        nombre: 'Plancha Abdominal E2E',
        grupoMuscular: 'Core',
        modalidad: ModalidadEjercicio.TIEMPO,
        admiteCarga: false,
      })
      .expect(201);
    const ejPlanchaId = resPlancha.body.ejercicio.id;

    // 3. Consultar evolución de ejercicio sin carga -> NO_APLICA (MCA-09.2)
    const resNoAplica = await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ejPlanchaId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resNoAplica.body.estado).toBe('NO_APLICA');

    // 4. Consultar evolución sin sesiones finalizadas -> SIN_REGISTROS (MCA-09.2)
    const resSinRegistros = await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ejBancaId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resSinRegistros.body.estado).toBe('SIN_REGISTROS');

    // 5. Crear y publicar plan con Press de Banca
    const fechaHoy = obtenerFechaLocalArgentina(new Date());
    const resPlan = await request(app.getHttpServer())
      .post(`/api/alumnos/${alumnoId}/planes`)
      .set('Cookie', sesionProfe.cookies)
      .set('X-CSRF-Token', sesionProfe.csrfToken)
      .send({
        nombre: 'Plan Evolución Cargas',
        objetivoEntrenamiento: 'Fuerza',
        semanas: 4,
        dias: [
          {
            ocurrencias: [
              {
                ejercicioId: ejBancaId,
                cantidadSeries: 2,
                repeticionesPrescritas: 8,
                descansoSegundos: 60,
                cargaKg: 40,
              },
            ],
          },
        ],
      })
      .expect(201);
    const planId = resPlan.body.plan.id;
    const dia1Id = resPlan.body.plan.dias[0].id;

    await request(app.getHttpServer())
      .post(`/api/planes/${planId}/publicar`)
      .set('Cookie', sesionProfe.cookies)
      .set('X-CSRF-Token', sesionProfe.csrfToken)
      .send({ fechaInicio: fechaHoy })
      .expect(200);

    // 6. Iniciar sesión, completar Wellness obligatoria vía API real y finalizar con series realizadas (50 kg y 55 kg)
    const resSesion = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ planId, diaPlanId: dia1Id })
      .expect(200);
    const sesionId = resSesion.body.sesion.id;
    const ocurrenciaId = resSesion.body.sesion.ejercicios[0].id;

    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesionId}/wellness`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({
        revisionEsperada: resSesion.body.sesion.revision,
        fatiga: 4,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 4,
      })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesionId}/finalizar`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({
        ejercicios: [
          {
            ejercicioEnSesionId: ocurrenciaId,
            percepcion: PercepcionEsfuerzo.ADECUADA,
            series: [
              {
                ordinal: 1,
                estado: EstadoSerie.REALIZADA,
                cumplioObjetivo: true,
                cargaKg: 50,
              },
              {
                ordinal: 2,
                estado: EstadoSerie.REALIZADA,
                cumplioObjetivo: false,
                cargaKg: 55,
              },
            ],
          },
        ],
      })
      .expect(200);

    // 7. Consultar evolución de Press de Banca -> UN_PUNTO con carga máxima 55 kg (MCA-09.1)
    const resEvolucion = await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ejBancaId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resEvolucion.body.estado).toBe('UN_PUNTO');
    expect(resEvolucion.body.puntos.length).toBe(1);
    expect(resEvolucion.body.puntos[0].cargaMaximaKg).toBe(55);
    expect(resEvolucion.body.puntos[0].unidad).toBe('kg');
    expect(resEvolucion.body.convencionCarga).toBe(ConvencionCarga.TOTAL);

    // 8. Profesor responsable consulta evolución de su alumno (MCA-09.4)
    const resProfeEvol = await request(app.getHttpServer())
      .get(`/api/profesores/mis-alumnos/${alumnoId}/evolucion/cargas?ejercicioId=${ejBancaId}`)
      .set('Cookie', sesionProfe.cookies)
      .expect(200);
    expect(resProfeEvol.body.estado).toBe('UN_PUNTO');
    expect(resProfeEvol.body.puntos[0].cargaMaximaKg).toBe(55);

    // 9. Iniciar una segunda sesión en la misma fecha, completar Wellness vía API real y finalizar con 60 kg -> Dos puntos independientes en la misma fecha (MCA-09.3)
    const resSesion2 = await request(app.getHttpServer())
      .post('/api/mis-sesiones/iniciar')
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({ planId, diaPlanId: dia1Id })
      .expect(200);
    const sesion2Id = resSesion2.body.sesion.id;
    const ocurrencia2Id = resSesion2.body.sesion.ejercicios[0].id;

    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion2Id}/wellness`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({
        revisionEsperada: resSesion2.body.sesion.revision,
        fatiga: 4,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 4,
      })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/mis-sesiones/${sesion2Id}/finalizar`)
      .set('Cookie', sesionAlumno.cookies)
      .set('X-CSRF-Token', sesionAlumno.csrfToken)
      .send({
        ejercicios: [
          {
            ejercicioEnSesionId: ocurrencia2Id,
            percepcion: PercepcionEsfuerzo.ADECUADA,
            series: [
              {
                ordinal: 1,
                estado: EstadoSerie.REALIZADA,
                cumplioObjetivo: true,
                cargaKg: 60,
              },
              {
                ordinal: 2,
                estado: EstadoSerie.REALIZADA,
                cumplioObjetivo: true,
                cargaKg: 60,
              },
            ],
          },
        ],
      })
      .expect(200);

    const resDosSesiones = await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ejBancaId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resDosSesiones.body.estado).toBe('HISTORIAL');
    expect(resDosSesiones.body.puntos.length).toBe(2);
    expect(resDosSesiones.body.puntos[0].cargaMaximaKg).toBe(55);
    expect(resDosSesiones.body.puntos[1].cargaMaximaKg).toBe(60);

    // 10. Desactivar ejercicio en el catálogo: debe seguir seleccionable y conservar su historial (MR-16)
    await request(app.getHttpServer())
      .patch(`/api/ejercicios/${ejBancaId}/desactivar`)
      .set('Cookie', sesionProfe.cookies)
      .set('X-CSRF-Token', sesionProfe.csrfToken)
      .expect(200);

    const resEjerciciosAlumno = await request(app.getHttpServer())
      .get('/api/mi-evolucion/ejercicios')
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resEjerciciosAlumno.body.some((e: { id: string }) => e.id === ejBancaId)).toBe(true);

    const resPostDesactivar = await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ejBancaId}`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(200);
    expect(resPostDesactivar.body.estado).toBe('HISTORIAL');
    expect(resPostDesactivar.body.puntos.length).toBe(2);

    // 11. Validación de filtros de fecha en evolución: rechazar fechas inexistentes y desde > hasta
    await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ejBancaId}&inicio=2026-02-30`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(400);

    await request(app.getHttpServer())
      .get(`/api/mi-evolucion/cargas?ejercicioId=${ejBancaId}&inicio=2026-12-01&fin=2026-01-01`)
      .set('Cookie', sesionAlumno.cookies)
      .expect(400);

    // 12. Administrador no puede acceder a evolución ni mediciones de alumnos (MCA-08.5, MCA-09.4)
    await request(app.getHttpServer())
      .get(`/api/profesores/mis-alumnos/${alumnoId}/evolucion/cargas?ejercicioId=${ejBancaId}`)
      .set('Cookie', sesionAdmin.cookies)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/profesores/mis-alumnos/${alumnoId}/mediciones`)
      .set('Cookie', sesionAdmin.cookies)
      .expect(403);
  });
});
