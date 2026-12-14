import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import { EstadoSesion } from '../../../domain/sesiones/estado-sesion.enum';
import { Motivo } from '../../../domain/sesiones/motivo.vo';
import {
  VistaDetalleSesion,
  construirVistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoCancelarSesion {
  cuentaAlumnoAutenticadoId: string;
  sesionId: string;
  motivo: string;
  revisionEsperada?: number;
}

/**
 * Caso de uso HU-07 (MCA-07.4, MCA-06.5, MR-13, MR-17, DOC-03-DOM §9):
 * Cancela la sesión de entrenamiento en curso del alumno autenticado y activo con un motivo
 * obligatorio de 1 a 500 caracteres, conservando el avance parcial registrado y liberando
 * la restricción de sesión abierta.
 * Repetir cancelar sobre una sesión ya CANCELADA es idempotente.
 */
export class CancelarSesionUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoCancelarSesion): Promise<VistaDetalleSesion> {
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
          'Solo el alumno titular puede cancelar su sesión de entrenamiento.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuenta.id);
      if (!alumno || sesion.alumnoId !== alumno.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para cancelar una sesión de entrenamiento de otro alumno.',
        );
      }

      if (sesion.estado === EstadoSesion.CANCELADA) {
        return construirVistaDetalleSesion(sesion);
      }

      if (sesion.estado === EstadoSesion.FINALIZADA) {
        throw new ErrorDominioSesion(
          'SESION_CERRADA_INMUTABLE',
          'No se puede cancelar una sesión que ya fue finalizada.',
        );
      }

      const motivoVo = Motivo.crear(comando.motivo, 'el motivo de cancelación de la sesión');

      const transicionRealizada = sesion.cancelar({
        motivo: motivoVo,
        revisionEsperada: comando.revisionEsperada,
        fechaCierre: this.relojSistema.ahora(),
      });

      if (transicionRealizada) {
        await ctx.repositorioSesionEntrenamiento.guardar(sesion);
      }

      return construirVistaDetalleSesion(sesion);
    });
  }
}
