import { DynamicModule, Module, Provider } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CambiarEstadoAlumnoPropioUseCase } from '../../application/alumnos/casos-uso/cambiar-estado-alumno-propio.use-case';
import { CrearAlumnoUseCase } from '../../application/alumnos/casos-uso/crear-alumno.use-case';
import { EditarAlumnoPropioUseCase } from '../../application/alumnos/casos-uso/editar-alumno-propio.use-case';
import { ListarAlumnosAdministracionUseCase } from '../../application/alumnos/casos-uso/listar-alumnos-administracion.use-case';
import { ListarAlumnosPropiosUseCase } from '../../application/alumnos/casos-uso/listar-alumnos-propios.use-case';
import { ListarHistorialReasignacionesUseCase } from '../../application/alumnos/casos-uso/listar-historial-reasignaciones.use-case';
import { ObtenerAlumnoPropioUseCase } from '../../application/alumnos/casos-uso/obtener-alumno-propio.use-case';
import { ReasignarAlumnoUseCase } from '../../application/alumnos/casos-uso/reasignar-alumno.use-case';
import { CrearEjercicioUseCase } from '../../application/catalogo/casos-uso/crear-ejercicio.use-case';
import { DesactivarEjercicioUseCase } from '../../application/catalogo/casos-uso/desactivar-ejercicio.use-case';
import { EditarEjercicioUseCase } from '../../application/catalogo/casos-uso/editar-ejercicio.use-case';
import { ListarCatalogoEjerciciosUseCase } from '../../application/catalogo/casos-uso/listar-catalogo-ejercicios.use-case';
import { ObtenerEjercicioUseCase } from '../../application/catalogo/casos-uso/obtener-ejercicio.use-case';
import { CambiarContrasenaPropiaUseCase } from '../../application/identidad/casos-uso/cambiar-contrasena-propia.use-case';
import { CambiarEstadoProfesorUseCase } from '../../application/identidad/casos-uso/cambiar-estado-profesor.use-case';
import { CerrarSesionUseCase } from '../../application/identidad/casos-uso/cerrar-sesion.use-case';
import { CrearProfesorUseCase } from '../../application/identidad/casos-uso/crear-profesor.use-case';
import { EditarProfesorUseCase } from '../../application/identidad/casos-uso/editar-profesor.use-case';
import { InicializarAdministradorInicialUseCase } from '../../application/identidad/casos-uso/inicializar-administrador-inicial.use-case';
import { IniciarSesionUseCase } from '../../application/identidad/casos-uso/iniciar-sesion.use-case';
import { ListarProfesoresUseCase } from '../../application/identidad/casos-uso/listar-profesores.use-case';
import { ObtenerSesionActualUseCase } from '../../application/identidad/casos-uso/obtener-sesion-actual.use-case';
import {
  GENERADOR_IDENTIDAD,
  GeneradorIdentidad,
} from '../../application/identidad/contratos/generador-identidad.interface';
import {
  RELOJ_SISTEMA,
  RelojSistema,
} from '../../application/identidad/contratos/reloj-sistema.interface';
import {
  REPOSITORIO_SESION_AUTENTICACION,
  RepositorioSesionAutenticacion,
} from '../../application/identidad/contratos/repositorio-sesion-autenticacion.interface';
import {
  SERVICIO_HASH_CONTRASENA,
  ServicioHashContrasena,
} from '../../application/identidad/contratos/servicio-hash-contrasena.interface';
import {
  UNIDAD_DE_TRABAJO,
  UnidadDeTrabajo,
} from '../../application/identidad/contratos/unidad-de-trabajo.interface';
import { VERIFICADOR_ASIGNACIONES_PROFESOR } from '../../application/identidad/contratos/verificador-asignaciones-profesor.interface';
import { CrearBorradorActualizacionPlanUseCase } from '../../application/planes/casos-uso/crear-borrador-actualizacion-plan.use-case';
import { CrearBorradorPlanUseCase } from '../../application/planes/casos-uso/crear-borrador-plan.use-case';
import { DescartarBorradorActualizacionUseCase } from '../../application/planes/casos-uso/descartar-borrador-actualizacion.use-case';
import { GuardarBorradorPlanUseCase } from '../../application/planes/casos-uso/guardar-borrador-plan.use-case';
import { ListarMisPlanesAlumnoUseCase } from '../../application/planes/casos-uso/listar-mis-planes-alumno.use-case';
import { ListarPlanesAlumnoProfesorUseCase } from '../../application/planes/casos-uso/listar-planes-alumno-profesor.use-case';
import { ObtenerMiPlanPublicadoUseCase } from '../../application/planes/casos-uso/obtener-mi-plan-publicado.use-case';
import { ObtenerPlanProfesorUseCase } from '../../application/planes/casos-uso/obtener-plan-profesor.use-case';
import { PublicarPlanUseCase } from '../../application/planes/casos-uso/publicar-plan.use-case';
import { CancelarSesionUseCase } from '../../application/sesiones/casos-uso/cancelar-sesion.use-case';
import { FinalizarSesionUseCase } from '../../application/sesiones/casos-uso/finalizar-sesion.use-case';
import { GuardarAvanceSesionUseCase } from '../../application/sesiones/casos-uso/guardar-avance-sesion.use-case';
import { IniciarEntrenamientoUseCase } from '../../application/sesiones/casos-uso/iniciar-entrenamiento.use-case';
import { RegistrarEncuestaWellnessUseCase } from '../../application/sesiones/casos-uso/registrar-encuesta-wellness.use-case';
import { ListarMisSesionesAlumnoUseCase } from '../../application/sesiones/casos-uso/listar-mis-sesiones-alumno.use-case';
import { ListarSesionesAlumnoProfesorUseCase } from '../../application/sesiones/casos-uso/listar-sesiones-alumno-profesor.use-case';
import { ObtenerEstadoDiasPlanAlumnoUseCase } from '../../application/sesiones/casos-uso/obtener-estado-dias-plan-alumno.use-case';
import { ObtenerMiSesionAlumnoUseCase } from '../../application/sesiones/casos-uso/obtener-mi-sesion-alumno.use-case';
import { ObtenerMiSesionEnCursoUseCase } from '../../application/sesiones/casos-uso/obtener-mi-sesion-en-curso.use-case';
import { ObtenerSeguimientoPlanProfesorUseCase } from '../../application/sesiones/casos-uso/obtener-seguimiento-plan-profesor.use-case';
import { ObtenerSesionProfesorUseCase } from '../../application/sesiones/casos-uso/obtener-sesion-profesor.use-case';
import { EditarMedicionCorporalUseCase } from '../../application/mediciones/casos-uso/editar-medicion-corporal.use-case';
import { EliminarMedicionCorporalUseCase } from '../../application/mediciones/casos-uso/eliminar-medicion-corporal.use-case';
import { ListarMedicionesAlumnoProfesorUseCase } from '../../application/mediciones/casos-uso/listar-mediciones-alumno-profesor.use-case';
import { ListarMisMedicionesAlumnoUseCase } from '../../application/mediciones/casos-uso/listar-mis-mediciones-alumno.use-case';
import { RegistrarMedicionCorporalUseCase } from '../../application/mediciones/casos-uso/registrar-medicion-corporal.use-case';
import { ConsultarEvolucionCargasAlumnoProfesorUseCase } from '../../application/evolucion/casos-uso/consultar-evolucion-cargas-alumno-profesor.use-case';
import { ConsultarEvolucionCargasAlumnoUseCase } from '../../application/evolucion/casos-uso/consultar-evolucion-cargas-alumno.use-case';
import { ListarEjerciciosEvolucionUseCase } from '../../application/evolucion/casos-uso/listar-ejercicios-evolucion.use-case';
import {
  REPOSITORIO_MEDICION,
  RepositorioMedicion,
} from '../../domain/mediciones/repositorio-medicion.interface';
import { MedicionCorporalOrmEntity } from '../../infrastructure/mediciones/persistencia/medicion-corporal.orm-entity';
import { RepositorioMedicionMysql } from '../../infrastructure/mediciones/persistencia/repositorio-medicion-mysql';
import { MisMedicionesAlumnoController } from '../mediciones/mis-mediciones-alumno.controller';
import { MedicionesAlumnoProfesorController } from '../mediciones/mediciones-alumno-profesor.controller';
import { MiEvolucionAlumnoController } from '../evolucion/mi-evolucion-alumno.controller';
import { EvolucionAlumnoProfesorController } from '../evolucion/evolucion-alumno-profesor.controller';
import {
  REPOSITORIO_ALUMNO,
  RepositorioAlumno,
} from '../../domain/alumnos/repositorio-alumno.interface';
import {
  REPOSITORIO_EJERCICIO,
  RepositorioEjercicio,
} from '../../domain/catalogo/repositorio-ejercicio.interface';
import {
  REPOSITORIO_CUENTA,
  RepositorioCuenta,
} from '../../domain/identidad/repositorio-cuenta.interface';
import { REPOSITORIO_PLAN, RepositorioPlan } from '../../domain/planes/repositorio-plan.interface';
import {
  REPOSITORIO_SESION_ENTRENAMIENTO,
  RepositorioSesionEntrenamiento,
} from '../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { AlumnoOrmEntity } from '../../infrastructure/alumnos/persistencia/alumno.orm-entity';
import { RegistroReasignacionOrmEntity } from '../../infrastructure/alumnos/persistencia/registro-reasignacion.orm-entity';
import { RepositorioAlumnoMysql } from '../../infrastructure/alumnos/persistencia/repositorio-alumno-mysql';
import { UnidadDeTrabajoMysql } from '../../infrastructure/alumnos/persistencia/unidad-de-trabajo-mysql';
import { EjercicioOrmEntity } from '../../infrastructure/catalogo/persistencia/ejercicio.orm-entity';
import { RepositorioEjercicioMysql } from '../../infrastructure/catalogo/persistencia/repositorio-ejercicio-mysql';
import { CuentaOrmEntity } from '../../infrastructure/identidad/persistencia/cuenta.orm-entity';
import { RepositorioCuentaMysql } from '../../infrastructure/identidad/persistencia/repositorio-cuenta-mysql';
import { RepositorioSesionAutenticacionMysql } from '../../infrastructure/identidad/persistencia/repositorio-sesion-autenticacion-mysql';
import { SesionAutenticacionOrmEntity } from '../../infrastructure/identidad/persistencia/sesion-autenticacion.orm-entity';
import { VerificadorAsignacionesMysql } from '../../infrastructure/identidad/persistencia/verificador-asignaciones-mysql';
import { GeneradorIdentidadCripto } from '../../infrastructure/identidad/seguridad/generador-identidad-cripto';
import { RelojSistemaReal } from '../../infrastructure/identidad/seguridad/reloj-sistema-real';
import { ServicioHashScrypt } from '../../infrastructure/identidad/seguridad/servicio-hash-scrypt';
import { CalentamientoDiaPlanOrmEntity } from '../../infrastructure/planes/persistencia/calentamiento-dia-plan.orm-entity';
import { DiaPlanOrmEntity } from '../../infrastructure/planes/persistencia/dia-plan.orm-entity';
import { OcurrenciaPlanOrmEntity } from '../../infrastructure/planes/persistencia/ocurrencia-plan.orm-entity';
import { PlanEntrenamientoOrmEntity } from '../../infrastructure/planes/persistencia/plan-entrenamiento.orm-entity';
import { PlanEstructuraConfigOrmEntity } from '../../infrastructure/planes/persistencia/plan-estructura-config.orm-entity';
import { PlanSemanaPrescripcionOrmEntity } from '../../infrastructure/planes/persistencia/plan-semana-prescripcion.orm-entity';
import { RepositorioPlanMysql } from '../../infrastructure/planes/persistencia/repositorio-plan-mysql';
import { CalentamientoEnSesionOrmEntity } from '../../infrastructure/sesiones/persistencia/calentamiento-en-sesion.orm-entity';
import { EjercicioEnSesionOrmEntity } from '../../infrastructure/sesiones/persistencia/ejercicio-en-sesion.orm-entity';
import { RepositorioSesionEntrenamientoMysql } from '../../infrastructure/sesiones/persistencia/repositorio-sesion-entrenamiento-mysql';
import { SerieRegistradaOrmEntity } from '../../infrastructure/sesiones/persistencia/serie-registrada.orm-entity';
import { SesionEntrenamientoOrmEntity } from '../../infrastructure/sesiones/persistencia/sesion-entrenamiento.orm-entity';
import { AlumnosAdministracionController } from '../alumnos/alumnos-administracion.controller';
import { AlumnosProfesorController } from '../alumnos/alumnos-profesor.controller';
import { EjerciciosController } from '../catalogo/ejercicios.controller';
import { MisPlanesAlumnoController } from '../planes/mis-planes-alumno.controller';
import { PlanesProfesorController } from '../planes/planes-profesor.controller';
import { MisSesionesAlumnoController } from '../sesiones/mis-sesiones-alumno.controller';
import { SesionesProfesorController } from '../sesiones/sesiones-profesor.controller';
import { AutenticacionController } from './autenticacion.controller';
import { ProfesoresController } from './profesores.controller';
import { SesionAutenticadaGuard } from './sesion-autenticada.guard';

@Module({})
export class IdentidadModule {
  public static forRoot(): DynamicModule {
    if (process.env.DB_ENABLED === 'false') {
      return {
        module: IdentidadModule,
      };
    }

    const providers: Provider[] = [
      {
        provide: REPOSITORIO_CUENTA,
        useClass: RepositorioCuentaMysql,
      },
      {
        provide: REPOSITORIO_SESION_AUTENTICACION,
        useClass: RepositorioSesionAutenticacionMysql,
      },
      {
        provide: REPOSITORIO_ALUMNO,
        useClass: RepositorioAlumnoMysql,
      },
      {
        provide: REPOSITORIO_EJERCICIO,
        useClass: RepositorioEjercicioMysql,
      },
      {
        provide: REPOSITORIO_PLAN,
        useClass: RepositorioPlanMysql,
      },
      {
        provide: REPOSITORIO_SESION_ENTRENAMIENTO,
        useClass: RepositorioSesionEntrenamientoMysql,
      },
      {
        provide: REPOSITORIO_MEDICION,
        useClass: RepositorioMedicionMysql,
      },
      {
        provide: UNIDAD_DE_TRABAJO,
        useClass: UnidadDeTrabajoMysql,
      },
      {
        provide: SERVICIO_HASH_CONTRASENA,
        useClass: ServicioHashScrypt,
      },
      {
        provide: GENERADOR_IDENTIDAD,
        useClass: GeneradorIdentidadCripto,
      },
      {
        provide: RELOJ_SISTEMA,
        useClass: RelojSistemaReal,
      },
      {
        provide: VERIFICADOR_ASIGNACIONES_PROFESOR,
        useFactory: (repoAlumno: RepositorioAlumno) => new VerificadorAsignacionesMysql(repoAlumno),
        inject: [REPOSITORIO_ALUMNO],
      },
      {
        provide: InicializarAdministradorInicialUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          servicioHash: ServicioHashContrasena,
          generador: GeneradorIdentidad,
        ) => new InicializarAdministradorInicialUseCase(repoCuenta, servicioHash, generador),
        inject: [REPOSITORIO_CUENTA, SERVICIO_HASH_CONTRASENA, GENERADOR_IDENTIDAD],
      },
      {
        provide: IniciarSesionUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoSesion: RepositorioSesionAutenticacion,
          servicioHash: ServicioHashContrasena,
          generador: GeneradorIdentidad,
          reloj: RelojSistema,
        ) => new IniciarSesionUseCase(repoCuenta, repoSesion, servicioHash, generador, reloj),
        inject: [
          REPOSITORIO_CUENTA,
          REPOSITORIO_SESION_AUTENTICACION,
          SERVICIO_HASH_CONTRASENA,
          GENERADOR_IDENTIDAD,
          RELOJ_SISTEMA,
        ],
      },
      {
        provide: ObtenerSesionActualUseCase,
        useFactory: (
          repoSesion: RepositorioSesionAutenticacion,
          repoCuenta: RepositorioCuenta,
          reloj: RelojSistema,
        ) => new ObtenerSesionActualUseCase(repoSesion, repoCuenta, reloj),
        inject: [REPOSITORIO_SESION_AUTENTICACION, REPOSITORIO_CUENTA, RELOJ_SISTEMA],
      },
      {
        provide: CerrarSesionUseCase,
        useFactory: (repoSesion: RepositorioSesionAutenticacion) =>
          new CerrarSesionUseCase(repoSesion),
        inject: [REPOSITORIO_SESION_AUTENTICACION],
      },
      {
        provide: CambiarContrasenaPropiaUseCase,
        useFactory: (repoCuenta: RepositorioCuenta, servicioHash: ServicioHashContrasena) =>
          new CambiarContrasenaPropiaUseCase(repoCuenta, servicioHash),
        inject: [REPOSITORIO_CUENTA, SERVICIO_HASH_CONTRASENA],
      },
      {
        provide: CrearProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          servicioHash: ServicioHashContrasena,
          generador: GeneradorIdentidad,
        ) => new CrearProfesorUseCase(repoCuenta, servicioHash, generador),
        inject: [REPOSITORIO_CUENTA, SERVICIO_HASH_CONTRASENA, GENERADOR_IDENTIDAD],
      },
      {
        provide: ListarProfesoresUseCase,
        useFactory: (repoCuenta: RepositorioCuenta) => new ListarProfesoresUseCase(repoCuenta),
        inject: [REPOSITORIO_CUENTA],
      },
      {
        provide: EditarProfesorUseCase,
        useFactory: (repoCuenta: RepositorioCuenta) => new EditarProfesorUseCase(repoCuenta),
        inject: [REPOSITORIO_CUENTA],
      },
      {
        provide: CambiarEstadoProfesorUseCase,
        useFactory: (uow: UnidadDeTrabajo) => new CambiarEstadoProfesorUseCase(uow),
        inject: [UNIDAD_DE_TRABAJO],
      },
      {
        provide: CrearAlumnoUseCase,
        useFactory: (
          uow: UnidadDeTrabajo,
          servicioHash: ServicioHashContrasena,
          generador: GeneradorIdentidad,
        ) => new CrearAlumnoUseCase(uow, servicioHash, generador),
        inject: [UNIDAD_DE_TRABAJO, SERVICIO_HASH_CONTRASENA, GENERADOR_IDENTIDAD],
      },
      {
        provide: ListarAlumnosPropiosUseCase,
        useFactory: (repoCuenta: RepositorioCuenta, repoAlumno: RepositorioAlumno) =>
          new ListarAlumnosPropiosUseCase(repoCuenta, repoAlumno),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO],
      },
      {
        provide: ObtenerAlumnoPropioUseCase,
        useFactory: (repoCuenta: RepositorioCuenta, repoAlumno: RepositorioAlumno) =>
          new ObtenerAlumnoPropioUseCase(repoCuenta, repoAlumno),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO],
      },
      {
        provide: EditarAlumnoPropioUseCase,
        useFactory: (uow: UnidadDeTrabajo) => new EditarAlumnoPropioUseCase(uow),
        inject: [UNIDAD_DE_TRABAJO],
      },
      {
        provide: CambiarEstadoAlumnoPropioUseCase,
        useFactory: (uow: UnidadDeTrabajo) => new CambiarEstadoAlumnoPropioUseCase(uow),
        inject: [UNIDAD_DE_TRABAJO],
      },
      {
        provide: ListarAlumnosAdministracionUseCase,
        useFactory: (repoCuenta: RepositorioCuenta, repoAlumno: RepositorioAlumno) =>
          new ListarAlumnosAdministracionUseCase(repoCuenta, repoAlumno),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO],
      },
      {
        provide: ReasignarAlumnoUseCase,
        useFactory: (uow: UnidadDeTrabajo, generador: GeneradorIdentidad, reloj: RelojSistema) =>
          new ReasignarAlumnoUseCase(uow, generador, reloj),
        inject: [UNIDAD_DE_TRABAJO, GENERADOR_IDENTIDAD, RELOJ_SISTEMA],
      },
      {
        provide: ListarHistorialReasignacionesUseCase,
        useFactory: (repoCuenta: RepositorioCuenta, repoAlumno: RepositorioAlumno) =>
          new ListarHistorialReasignacionesUseCase(repoCuenta, repoAlumno),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO],
      },
      {
        provide: CrearEjercicioUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoEjercicio: RepositorioEjercicio,
          generador: GeneradorIdentidad,
        ) => new CrearEjercicioUseCase(repoCuenta, repoEjercicio, generador),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_EJERCICIO, GENERADOR_IDENTIDAD],
      },
      {
        provide: ListarCatalogoEjerciciosUseCase,
        useFactory: (repoCuenta: RepositorioCuenta, repoEjercicio: RepositorioEjercicio) =>
          new ListarCatalogoEjerciciosUseCase(repoCuenta, repoEjercicio),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_EJERCICIO],
      },
      {
        provide: ObtenerEjercicioUseCase,
        useFactory: (repoCuenta: RepositorioCuenta, repoEjercicio: RepositorioEjercicio) =>
          new ObtenerEjercicioUseCase(repoCuenta, repoEjercicio),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_EJERCICIO],
      },
      {
        provide: EditarEjercicioUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoEjercicio: RepositorioEjercicio,
          uow: UnidadDeTrabajo,
        ) => new EditarEjercicioUseCase(repoCuenta, repoEjercicio, uow),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_EJERCICIO, UNIDAD_DE_TRABAJO],
      },
      {
        provide: DesactivarEjercicioUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoEjercicio: RepositorioEjercicio,
          uow: UnidadDeTrabajo,
        ) => new DesactivarEjercicioUseCase(repoCuenta, repoEjercicio, uow),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_EJERCICIO, UNIDAD_DE_TRABAJO],
      },
      {
        provide: CrearBorradorPlanUseCase,
        useFactory: (uow: UnidadDeTrabajo, generador: GeneradorIdentidad, reloj: RelojSistema) =>
          new CrearBorradorPlanUseCase(uow, generador, reloj),
        inject: [UNIDAD_DE_TRABAJO, GENERADOR_IDENTIDAD, RELOJ_SISTEMA],
      },
      {
        provide: GuardarBorradorPlanUseCase,
        useFactory: (uow: UnidadDeTrabajo, generador: GeneradorIdentidad, reloj: RelojSistema) =>
          new GuardarBorradorPlanUseCase(uow, generador, reloj),
        inject: [UNIDAD_DE_TRABAJO, GENERADOR_IDENTIDAD, RELOJ_SISTEMA],
      },
      {
        provide: PublicarPlanUseCase,
        useFactory: (uow: UnidadDeTrabajo, reloj: RelojSistema) =>
          new PublicarPlanUseCase(uow, reloj),
        inject: [UNIDAD_DE_TRABAJO, RELOJ_SISTEMA],
      },
      {
        provide: CrearBorradorActualizacionPlanUseCase,
        useFactory: (uow: UnidadDeTrabajo, generador: GeneradorIdentidad, reloj: RelojSistema) =>
          new CrearBorradorActualizacionPlanUseCase(uow, generador, reloj),
        inject: [UNIDAD_DE_TRABAJO, GENERADOR_IDENTIDAD, RELOJ_SISTEMA],
      },
      {
        provide: DescartarBorradorActualizacionUseCase,
        useFactory: (uow: UnidadDeTrabajo) => new DescartarBorradorActualizacionUseCase(uow),
        inject: [UNIDAD_DE_TRABAJO],
      },
      {
        provide: ListarPlanesAlumnoProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoPlan: RepositorioPlan,
          reloj: RelojSistema,
        ) => new ListarPlanesAlumnoProfesorUseCase(repoCuenta, repoAlumno, repoPlan, reloj),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_PLAN, RELOJ_SISTEMA],
      },
      {
        provide: ObtenerPlanProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoPlan: RepositorioPlan,
          reloj: RelojSistema,
        ) => new ObtenerPlanProfesorUseCase(repoCuenta, repoAlumno, repoPlan, reloj),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_PLAN, RELOJ_SISTEMA],
      },
      {
        provide: ListarMisPlanesAlumnoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoPlan: RepositorioPlan,
          reloj: RelojSistema,
        ) => new ListarMisPlanesAlumnoUseCase(repoCuenta, repoAlumno, repoPlan, reloj),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_PLAN, RELOJ_SISTEMA],
      },
      {
        provide: ObtenerMiPlanPublicadoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoPlan: RepositorioPlan,
          reloj: RelojSistema,
        ) => new ObtenerMiPlanPublicadoUseCase(repoCuenta, repoAlumno, repoPlan, reloj),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_PLAN, RELOJ_SISTEMA],
      },
      {
        provide: IniciarEntrenamientoUseCase,
        useFactory: (uow: UnidadDeTrabajo, generador: GeneradorIdentidad, reloj: RelojSistema) =>
          new IniciarEntrenamientoUseCase(uow, generador, reloj),
        inject: [UNIDAD_DE_TRABAJO, GENERADOR_IDENTIDAD, RELOJ_SISTEMA],
      },
      {
        provide: RegistrarEncuestaWellnessUseCase,
        useFactory: (uow: UnidadDeTrabajo, reloj: RelojSistema) =>
          new RegistrarEncuestaWellnessUseCase(uow, reloj),
        inject: [UNIDAD_DE_TRABAJO, RELOJ_SISTEMA],
      },
      {
        provide: ObtenerMiSesionEnCursoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoSesionEntrenamiento: RepositorioSesionEntrenamiento,
          repoPlan: RepositorioPlan,
        ) =>
          new ObtenerMiSesionEnCursoUseCase(
            repoCuenta,
            repoAlumno,
            repoSesionEntrenamiento,
            repoPlan,
          ),
        inject: [
          REPOSITORIO_CUENTA,
          REPOSITORIO_ALUMNO,
          REPOSITORIO_SESION_ENTRENAMIENTO,
          REPOSITORIO_PLAN,
        ],
      },
      {
        provide: GuardarAvanceSesionUseCase,
        useFactory: (uow: UnidadDeTrabajo, reloj: RelojSistema) =>
          new GuardarAvanceSesionUseCase(uow, reloj),
        inject: [UNIDAD_DE_TRABAJO, RELOJ_SISTEMA],
      },
      {
        provide: FinalizarSesionUseCase,
        useFactory: (uow: UnidadDeTrabajo, reloj: RelojSistema) =>
          new FinalizarSesionUseCase(uow, reloj),
        inject: [UNIDAD_DE_TRABAJO, RELOJ_SISTEMA],
      },
      {
        provide: CancelarSesionUseCase,
        useFactory: (uow: UnidadDeTrabajo, reloj: RelojSistema) =>
          new CancelarSesionUseCase(uow, reloj),
        inject: [UNIDAD_DE_TRABAJO, RELOJ_SISTEMA],
      },
      {
        provide: ListarMisSesionesAlumnoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoSesionEntrenamiento: RepositorioSesionEntrenamiento,
        ) => new ListarMisSesionesAlumnoUseCase(repoCuenta, repoAlumno, repoSesionEntrenamiento),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_SESION_ENTRENAMIENTO],
      },
      {
        provide: ObtenerMiSesionAlumnoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoSesionEntrenamiento: RepositorioSesionEntrenamiento,
        ) => new ObtenerMiSesionAlumnoUseCase(repoCuenta, repoAlumno, repoSesionEntrenamiento),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_SESION_ENTRENAMIENTO],
      },
      {
        provide: ObtenerEstadoDiasPlanAlumnoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoPlan: RepositorioPlan,
          repoSesionEntrenamiento: RepositorioSesionEntrenamiento,
        ) =>
          new ObtenerEstadoDiasPlanAlumnoUseCase(
            repoCuenta,
            repoAlumno,
            repoPlan,
            repoSesionEntrenamiento,
          ),
        inject: [
          REPOSITORIO_CUENTA,
          REPOSITORIO_ALUMNO,
          REPOSITORIO_PLAN,
          REPOSITORIO_SESION_ENTRENAMIENTO,
        ],
      },
      {
        provide: ListarSesionesAlumnoProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoSesionEntrenamiento: RepositorioSesionEntrenamiento,
        ) =>
          new ListarSesionesAlumnoProfesorUseCase(repoCuenta, repoAlumno, repoSesionEntrenamiento),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_SESION_ENTRENAMIENTO],
      },
      {
        provide: ObtenerSesionProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoSesionEntrenamiento: RepositorioSesionEntrenamiento,
        ) => new ObtenerSesionProfesorUseCase(repoCuenta, repoAlumno, repoSesionEntrenamiento),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_SESION_ENTRENAMIENTO],
      },
      {
        provide: ObtenerSeguimientoPlanProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoPlan: RepositorioPlan,
          repoSesionEntrenamiento: RepositorioSesionEntrenamiento,
        ) =>
          new ObtenerSeguimientoPlanProfesorUseCase(
            repoCuenta,
            repoAlumno,
            repoPlan,
            repoSesionEntrenamiento,
          ),
        inject: [
          REPOSITORIO_CUENTA,
          REPOSITORIO_ALUMNO,
          REPOSITORIO_PLAN,
          REPOSITORIO_SESION_ENTRENAMIENTO,
        ],
      },
      {
        provide: RegistrarMedicionCorporalUseCase,
        useFactory: (udt: UnidadDeTrabajo, gen: GeneradorIdentidad, reloj: RelojSistema) =>
          new RegistrarMedicionCorporalUseCase(udt, gen, reloj),
        inject: [UNIDAD_DE_TRABAJO, GENERADOR_IDENTIDAD, RELOJ_SISTEMA],
      },
      {
        provide: EditarMedicionCorporalUseCase,
        useFactory: (udt: UnidadDeTrabajo, reloj: RelojSistema) =>
          new EditarMedicionCorporalUseCase(udt, reloj),
        inject: [UNIDAD_DE_TRABAJO, RELOJ_SISTEMA],
      },
      {
        provide: EliminarMedicionCorporalUseCase,
        useFactory: (udt: UnidadDeTrabajo) => new EliminarMedicionCorporalUseCase(udt),
        inject: [UNIDAD_DE_TRABAJO],
      },
      {
        provide: ListarMisMedicionesAlumnoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoMedicion: RepositorioMedicion,
        ) => new ListarMisMedicionesAlumnoUseCase(repoCuenta, repoAlumno, repoMedicion),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_MEDICION],
      },
      {
        provide: ListarMedicionesAlumnoProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoMedicion: RepositorioMedicion,
        ) => new ListarMedicionesAlumnoProfesorUseCase(repoCuenta, repoAlumno, repoMedicion),
        inject: [REPOSITORIO_CUENTA, REPOSITORIO_ALUMNO, REPOSITORIO_MEDICION],
      },
      {
        provide: ConsultarEvolucionCargasAlumnoUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoEjercicio: RepositorioEjercicio,
          repoSesion: RepositorioSesionEntrenamiento,
        ) =>
          new ConsultarEvolucionCargasAlumnoUseCase(
            repoCuenta,
            repoAlumno,
            repoEjercicio,
            repoSesion,
          ),
        inject: [
          REPOSITORIO_CUENTA,
          REPOSITORIO_ALUMNO,
          REPOSITORIO_EJERCICIO,
          REPOSITORIO_SESION_ENTRENAMIENTO,
        ],
      },
      {
        provide: ConsultarEvolucionCargasAlumnoProfesorUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoEjercicio: RepositorioEjercicio,
          repoSesion: RepositorioSesionEntrenamiento,
        ) =>
          new ConsultarEvolucionCargasAlumnoProfesorUseCase(
            repoCuenta,
            repoAlumno,
            repoEjercicio,
            repoSesion,
          ),
        inject: [
          REPOSITORIO_CUENTA,
          REPOSITORIO_ALUMNO,
          REPOSITORIO_EJERCICIO,
          REPOSITORIO_SESION_ENTRENAMIENTO,
        ],
      },
      {
        provide: ListarEjerciciosEvolucionUseCase,
        useFactory: (
          repoCuenta: RepositorioCuenta,
          repoAlumno: RepositorioAlumno,
          repoEjercicio: RepositorioEjercicio,
          repoSesion: RepositorioSesionEntrenamiento,
        ) =>
          new ListarEjerciciosEvolucionUseCase(repoCuenta, repoAlumno, repoEjercicio, repoSesion),
        inject: [
          REPOSITORIO_CUENTA,
          REPOSITORIO_ALUMNO,
          REPOSITORIO_EJERCICIO,
          REPOSITORIO_SESION_ENTRENAMIENTO,
        ],
      },
      SesionAutenticadaGuard,
    ];

    return {
      module: IdentidadModule,
      imports: [
        TypeOrmModule.forFeature([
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
        ]),
      ],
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
      providers,
      exports: [
        REPOSITORIO_CUENTA,
        REPOSITORIO_SESION_AUTENTICACION,
        REPOSITORIO_ALUMNO,
        REPOSITORIO_EJERCICIO,
        REPOSITORIO_PLAN,
        REPOSITORIO_SESION_ENTRENAMIENTO,
        REPOSITORIO_MEDICION,
        UNIDAD_DE_TRABAJO,
        SERVICIO_HASH_CONTRASENA,
        GENERADOR_IDENTIDAD,
        RELOJ_SISTEMA,
        VERIFICADOR_ASIGNACIONES_PROFESOR,
        InicializarAdministradorInicialUseCase,
        ObtenerSesionActualUseCase,
        SesionAutenticadaGuard,
      ],
    };
  }
}
