import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoEliminarMedicion {
  cuentaAlumnoAutenticadoId: string;
  medicionId: string;
}

/**
 * Caso de uso HU-08 (CA-08.4, MR-15):
 * Permite a un alumno activo eliminar una medición propia.
 */
export class EliminarMedicionCorporalUseCase {
  constructor(private readonly unidadDeTrabajo: UnidadDeTrabajo) {}

  public async ejecutar(comando: ComandoEliminarMedicion): Promise<void> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const cuenta = await ctx.repositorioCuenta.buscarPorId(comando.cuentaAlumnoAutenticadoId);
      if (!cuenta || !cuenta.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuenta.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo los alumnos activos pueden eliminar sus propias mediciones.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuenta.id);
      if (!alumno) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'No se encontró el perfil de alumno.');
      }

      const medicion = await ctx.repositorioMedicion.buscarPorId(comando.medicionId);
      if (!medicion) {
        throw new ErrorDominioMedicion(
          'MEDICION_NO_ENCONTRADA',
          'La medición especificada no existe.',
        );
      }

      if (medicion.alumnoId !== alumno.id) {
        throw new ErrorDominioMedicion(
          'PERMISO_DENEGADO',
          'No podés eliminar mediciones que pertenecen a otro alumno.',
        );
      }

      await ctx.repositorioMedicion.eliminar(medicion.id);
    });
  }
}
