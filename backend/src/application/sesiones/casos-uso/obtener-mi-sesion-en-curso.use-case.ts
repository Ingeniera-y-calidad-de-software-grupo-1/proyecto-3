import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import {
  RepositorioSesionEntrenamiento,
  VistaDetalleSesion,
  construirVistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';

/**
 * Caso de uso HU-06 / HU-07 (MCA-06.5, MCA-07.2):
 * Permite al alumno autenticado y activo consultar su sesión EN_CURSO actual
 * para retomarla tras recargar o reingresar, sin crear sesiones nuevas.
 */
export class ObtenerMiSesionEnCursoUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(cuentaAlumnoAutenticadoId: string): Promise<VistaDetalleSesion | null> {
    const cuenta = await this.repositorioCuenta.buscarPorId(cuentaAlumnoAutenticadoId);
    if (!cuenta || !cuenta.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuenta.rol !== RolCuenta.ALUMNO) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Este recurso es exclusivo para cuentas con rol ALUMNO.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorCuentaId(cuenta.id);
    if (!alumno) {
      throw new ErrorDominioIdentidad(
        'CUENTA_NO_ENCONTRADA',
        'No se encontró la ficha de alumno asociada a la cuenta autenticada.',
      );
    }

    const sesion = await this.repositorioSesionEntrenamiento.buscarEnCursoPorAlumno(alumno.id);
    if (!sesion) {
      return null;
    }

    return construirVistaDetalleSesion(sesion);
  }
}
