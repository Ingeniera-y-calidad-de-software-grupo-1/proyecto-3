import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import {
  VistaDetalleSesion,
  construirVistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { EncuestaWellness } from '../../../domain/sesiones/encuesta-wellness.vo';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface EntradaWellnessComando {
  fatiga: number;
  calidadSueno: number;
  dolorMuscular: number;
  nivelEstres: number;
  estadoAnimico: number;
}

export interface ComandoIniciarEntrenamiento {
  cuentaAlumnoAutenticadoId: string;
  planId: string;
  diaPlanId: string;
  semana?: number;
  wellness?: EntradaWellnessComando;
}

export interface ResultadoIniciarEntrenamiento {
  sesion: VistaDetalleSesion;
  retomada: boolean;
}

/**
 * Caso de uso HU-06 (MCA-06.4, MCA-06.5, MR-11, MR-17, DOC-03-DOM §9):
 * Inicia explícitamente una sesión de entrenamiento para el alumno autenticado y activo
 * a partir de un día de su plan publicado y vigente en America/Argentina/Buenos_Aires.
 *
 * Garantiza una única sesión EN_CURSO por alumno bloqueando el registro del alumno en la transacción:
 * si ya existe una sesión abierta (incluso ante doble clic o solicitudes concurrentes), la retorna
 * con `retomada: true` sin duplicarla.
 */
export class IniciarEntrenamientoUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly generadorId: GeneradorIdentidad,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(
    comando: ComandoIniciarEntrenamiento,
  ): Promise<ResultadoIniciarEntrenamiento> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const cuentaPreliminar = await ctx.repositorioCuenta.buscarPorId(
        comando.cuentaAlumnoAutenticadoId,
      );
      if (!cuentaPreliminar || !cuentaPreliminar.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuentaPreliminar.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un alumno activo puede iniciar su propio entrenamiento.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuentaPreliminar.id);
      if (!alumno) {
        throw new ErrorDominioIdentidad(
          'CUENTA_NO_ENCONTRADA',
          'No se encontró la ficha de alumno asociada a la cuenta autenticada.',
        );
      }

      // Serializar inicios concurrentes para el mismo alumno (MCA-06.5, DOC-03-DOM §9)
      await ctx.bloquearAlumno(alumno.id);
      await ctx.bloquearCuentasEnOrden([cuentaPreliminar.id]);

      const cuenta = await ctx.repositorioCuenta.buscarPorId(cuentaPreliminar.id);
      if (!cuenta || !cuenta.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }

      const sesionEnCursoExistente =
        await ctx.repositorioSesionEntrenamiento.buscarEnCursoPorAlumno(alumno.id);
      if (sesionEnCursoExistente) {
        if (comando.wellness && !sesionEnCursoExistente.wellness) {
          sesionEnCursoExistente.registrarWellness(
            EncuestaWellness.crear({
              fatiga: comando.wellness.fatiga,
              calidadSueno: comando.wellness.calidadSueno,
              dolorMuscular: comando.wellness.dolorMuscular,
              nivelEstres: comando.wellness.nivelEstres,
              estadoAnimico: comando.wellness.estadoAnimico,
              registradaEn: this.relojSistema.ahora(),
            }),
          );
          await ctx.repositorioSesionEntrenamiento.guardar(sesionEnCursoExistente);
        }
        const vistaExistente = construirVistaDetalleSesion(sesionEnCursoExistente);
        const planSesion = await ctx.repositorioPlan.buscarPorId(sesionEnCursoExistente.planId);
        if (planSesion && planSesion.estaReemplazado) {
          const planVigente = ctx.repositorioPlan.buscarVersionVigentePorSerie
            ? await ctx.repositorioPlan.buscarVersionVigentePorSerie(planSesion.seriePlanId)
            : null;
          if (planVigente) {
            vistaExistente.planActualizadoDisponible = {
              planVigenteId: planVigente.id,
              versionVigente: planVigente.versionNumero,
              motivoActualizacion: planVigente.motivoActualizacion,
            };
          }
        }
        return {
          sesion: vistaExistente,
          retomada: true,
        };
      }

      const plan = await ctx.repositorioPlan.buscarPorId(comando.planId);
      if (!plan) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
      }

      if (plan.alumnoId !== alumno.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para iniciar entrenamientos sobre un plan de otro alumno.',
        );
      }

      const instanteActual = this.relojSistema.ahora();
      const fechaActualArgentina = obtenerFechaLocalArgentina(instanteActual);

      let encuestaWellness: EncuestaWellness | null = null;
      if (comando.wellness) {
        encuestaWellness = EncuestaWellness.crear({
          fatiga: comando.wellness.fatiga,
          calidadSueno: comando.wellness.calidadSueno,
          dolorMuscular: comando.wellness.dolorMuscular,
          nivelEstres: comando.wellness.nivelEstres,
          estadoAnimico: comando.wellness.estadoAnimico,
          registradaEn: instanteActual,
        });
      }

      const nuevaSesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: this.generadorId.generarUuid(),
        alumnoId: alumno.id,
        plan,
        diaPlanId: comando.diaPlanId,
        semana: comando.semana,
        wellness: encuestaWellness,
        fechaActualArgentina,
        generarIdEjercicioEnSesion: () => this.generadorId.generarUuid(),
        fechaInicio: instanteActual,
      });

      await ctx.repositorioSesionEntrenamiento.guardar(nuevaSesion);

      return {
        sesion: construirVistaDetalleSesion(nuevaSesion),
        retomada: false,
      };
    });
  }
}
