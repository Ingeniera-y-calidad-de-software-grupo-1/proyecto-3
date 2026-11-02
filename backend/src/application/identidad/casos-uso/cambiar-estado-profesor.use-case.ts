import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { UnidadDeTrabajo } from '../contratos/unidad-de-trabajo.interface';
import { VistaCuentaDto, mapearCuentaAVista } from '../dto/vista-cuenta.dto';

export interface ComandoCambiarEstadoProfesor {
  actorId: string;
  profesorId: string;
  nuevoEstado: EstadoCuenta;
}

/**
 * Caso de uso HU-12 (MCA-12.3, MCA-12.4, MCA-12.5, MR-01, MR-02, MR-03, MR-17):
 * Desactiva o reactiva una cuenta de profesor coordinando transaccionalmente con las asignaciones de alumnos.
 *
 * Garantías:
 * - Solo el administrador activo puede ejecutar la operación.
 * - Protege al administrador inicial contra desactivación (MCA-12.5).
 * - Adquiere bloqueo pesimista de escritura (`SELECT ... FOR UPDATE`) sobre la cuenta del profesor
 *   antes de contar sus alumnos asignados (activos o inactivos), impidiendo que una creación o reasignación
 *   concurrente deje a un alumno con responsable inactivo (MCA-12.4, DOC-03-DOM §9).
 * - Si el profesor tiene uno o más alumnos asignados (activos o inactivos), rechaza la desactivación
 *   indicando que deben reasignarse previamente.
 * - Cuando se desactiva sin alumnos asignados, invalida todas sus sesiones activas en la misma transacción.
 * - Al reactivar, restituye el estado ACTIVA sin recuperar alumnos que hayan sido transferidos.
 */
export class CambiarEstadoProfesorUseCase {
  constructor(private readonly unidadDeTrabajo: UnidadDeTrabajo) {}

  public async ejecutar(comando: ComandoCambiarEstadoProfesor): Promise<VistaCuentaDto> {
    if (
      comando.nuevoEstado !== EstadoCuenta.ACTIVA &&
      comando.nuevoEstado !== EstadoCuenta.INACTIVA
    ) {
      throw new ErrorDominioIdentidad('ACCESO_PROHIBIDO', 'Estado de cuenta no válido.');
    }

    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      await ctx.bloquearCuentasEnOrden([comando.actorId, comando.profesorId]);

      const actor = await ctx.repositorioCuenta.buscarPorId(comando.actorId);
      if (!actor || !actor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (actor.rol !== RolCuenta.ADMINISTRADOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo el administrador puede cambiar el estado de cuentas de profesores.',
        );
      }

      const cuentaObjetivo = await ctx.repositorioCuenta.buscarPorId(comando.profesorId);
      if (!cuentaObjetivo) {
        throw new ErrorDominioIdentidad(
          'CUENTA_NO_ENCONTRADA',
          'La cuenta de profesor indicada no existe.',
        );
      }

      if (cuentaObjetivo.esAdministradorInicial) {
        throw new ErrorDominioIdentidad(
          'ADMINISTRADOR_INICIAL_PROTEGIDO',
          'La cuenta administradora inicial no se elimina ni desactiva.',
        );
      }

      if (cuentaObjetivo.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'CUENTA_NO_ENCONTRADA',
          'La cuenta indicada no corresponde a un profesor.',
        );
      }

      if (comando.nuevoEstado === EstadoCuenta.INACTIVA) {
        const cantidadAlumnosAsignados = await ctx.repositorioAlumno.contarPorProfesorResponsable(
          cuentaObjetivo.id,
        );

        if (cantidadAlumnosAsignados > 0) {
          throw new ErrorDominioIdentidad(
            'DESACTIVACION_PROFESOR_CON_ALUMNOS',
            'No se puede desactivar el profesor porque todavía tiene alumnos asignados (activos o inactivos). Debe reasignarlos previamente.',
          );
        }

        cuentaObjetivo.desactivar();
        await ctx.repositorioCuenta.actualizarEstado(cuentaObjetivo);
        await ctx.repositorioSesion.eliminarPorCuentaId(cuentaObjetivo.id);
      } else {
        cuentaObjetivo.reactivar();
        await ctx.repositorioCuenta.actualizarEstado(cuentaObjetivo);
      }

      return mapearCuentaAVista(cuentaObjetivo);
    });
  }
}
