import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { VistaAlumnoProfesor } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoCambiarEstadoAlumnoPropio {
  profesorAutenticadoId: string;
  alumnoId: string;
  nuevoEstado: EstadoCuenta;
}

/**
 * Caso de uso HU-02 (MCA-02.3, MCA-02.5, MR-01, MR-03, MR-18):
 * Desactiva o reactiva la cuenta de un alumno propio conservando su identidad y su profesor responsable.
 *
 * Garantías:
 * - Protege la referencia del alumno dentro de la transacción y revalida que el profesor siga siendo
 *   el responsable actual (DOC-03-DOM §9).
 * - Al desactivar, invalida todas las sesiones activas de la cuenta del alumno para bloquear su acceso de inmediato.
 * - Al reactivar, restaura su estado ACTIVA sin modificar su asignación ni sus datos.
 */
export class CambiarEstadoAlumnoPropioUseCase {
  constructor(private readonly unidadDeTrabajo: UnidadDeTrabajo) {}

  public async ejecutar(comando: ComandoCambiarEstadoAlumnoPropio): Promise<VistaAlumnoProfesor> {
    if (
      comando.nuevoEstado !== EstadoCuenta.ACTIVA &&
      comando.nuevoEstado !== EstadoCuenta.INACTIVA
    ) {
      throw new ErrorDominioIdentidad('ACCESO_PROHIBIDO', 'Estado de cuenta no válido.');
    }

    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const alumnoInicial = await ctx.repositorioAlumno.buscarPorId(comando.alumnoId);

      // Jerarquía global de bloqueos: alumno -> cuentas ordenadas por ID
      await ctx.bloquearAlumno(comando.alumnoId);
      const cuentasABloquear = alumnoInicial
        ? [comando.profesorAutenticadoId, alumnoInicial.cuentaId]
        : [comando.profesorAutenticadoId];
      await ctx.bloquearCuentasEnOrden(cuentasABloquear);

      const actor = await ctx.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
      if (!actor || !actor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'La cuenta del profesor no está activa.');
      }
      if (actor.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un profesor puede cambiar el estado de sus alumnos.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorId(comando.alumnoId);
      if (!alumno) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno indicado no existe.');
      }

      if (!alumno.esResponsableActual(actor.id)) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tiene permisos para modificar un alumno asignado a otro profesor.',
        );
      }

      const cuentaAlumno = await ctx.repositorioCuenta.buscarPorId(alumno.cuentaId);
      if (!cuentaAlumno || cuentaAlumno.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'La cuenta del alumno no existe.');
      }

      if (comando.nuevoEstado === EstadoCuenta.INACTIVA) {
        cuentaAlumno.desactivar();
        await ctx.repositorioCuenta.actualizarEstado(cuentaAlumno);
        await ctx.repositorioSesion.eliminarPorCuentaId(cuentaAlumno.id);
      } else {
        cuentaAlumno.reactivar();
        await ctx.repositorioCuenta.actualizarEstado(cuentaAlumno);
      }

      return {
        id: alumno.id,
        cuentaId: cuentaAlumno.id,
        nombre: cuentaAlumno.nombre,
        correo: cuentaAlumno.correo.valor,
        estado: cuentaAlumno.estado,
        profesorResponsableId: alumno.profesorResponsableId,
      };
    });
  }
}
