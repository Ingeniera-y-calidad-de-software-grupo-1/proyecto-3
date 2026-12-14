import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import {
  VistaDetalleSesion,
  construirVistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { EntradaEjercicioAvance } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoFinalizarSesion {
  cuentaAlumnoAutenticadoId: string;
  sesionId: string;
  revisionEsperada?: number;
  ejercicios?: EntradaEjercicioAvance[];
}

/**
 * Caso de uso HU-07 (MCA-07.3, MCA-07.5, MCA-06.5, MR-13, MR-14, MR-17, DOC-03-DOM §7 / §9):
 * Finaliza la sesión de entrenamiento del alumno autenticado y activo, validando:
 * - Encuesta de bienestar (Wellness) previa registrada.
 * - Valoración final (FACIL, ADECUADA, DIFICIL o NO_COMPLETADO) informada en cada ocurrencia
 *   principal (salvo compatibilidad histórica cuando todas sus series fueron omitidas).
 *
 * Calcula el ResultadoSemaforo de cada ocurrencia mediante ClasificadorEjecucion en el backend.
 * Repetir finalizar sobre una sesión ya FINALIZADA es idempotente.
 */
export class FinalizarSesionUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoFinalizarSesion): Promise<VistaDetalleSesion> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const sesionPreliminar = await ctx.repositorioSesionEntrenamiento.buscarPorId(
        comando.sesionId,
      );
      if (!sesionPreliminar) {
        throw new ErrorDominioSesion(
          'SESION_NO_ENCONTRADA',
          'La sesión de entrenamiento solicitada no existe.',
        );
      }

      // Jerarquía global de bloqueos: alumno -> cuentas -> sesión
      await ctx.bloquearAlumno(sesionPreliminar.alumnoId);
      await ctx.bloquearCuentasEnOrden([comando.cuentaAlumnoAutenticadoId]);
      await ctx.bloquearSesionEntrenamiento(comando.sesionId);

      const sesion = await ctx.repositorioSesionEntrenamiento.buscarPorId(comando.sesionId);
      if (!sesion) {
        throw new ErrorDominioSesion(
          'SESION_NO_ENCONTRADA',
          'La sesión de entrenamiento solicitada no existe.',
        );
      }

      const cuenta = await ctx.repositorioCuenta.buscarPorId(comando.cuentaAlumnoAutenticadoId);
      if (!cuenta || !cuenta.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuenta.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo el alumno titular puede finalizar su sesión de entrenamiento.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuenta.id);
      if (!alumno || sesion.alumnoId !== alumno.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para finalizar una sesión de entrenamiento de otro alumno.',
        );
      }

      const transicionRealizada = sesion.finalizar({
        revisionEsperada: comando.revisionEsperada,
        ejercicios: comando.ejercicios,
        fechaCierre: this.relojSistema.ahora(),
      });

      if (transicionRealizada) {
        await ctx.repositorioSesionEntrenamiento.guardar(sesion);
      }

      return construirVistaDetalleSesion(sesion);
    });
  }
}
