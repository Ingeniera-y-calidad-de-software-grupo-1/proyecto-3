import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import {
  RepositorioSesionEntrenamiento,
  VistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';

export interface ConsultaObtenerSesionProfesor {
  profesorAutenticadoId: string;
  sesionId: string;
}

/**
 * Caso de uso HU-07 / MCA-07.5 / MCA-09.1:
 * Permite al profesor activo responsable actual del alumno consultar el detalle completo
 * de una sesión de entrenamiento (incluyendo series registradas, percepción y ResultadoSemaforo).
 * Si el alumno fue reasignado (HU-13), el nuevo profesor responsable obtiene acceso y el anterior lo pierde (MR-03, MR-18).
 */
export class ObtenerSesionProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(consulta: ConsultaObtenerSesionProfesor): Promise<VistaDetalleSesion> {
    const cuentaProfesor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede consultar el detalle de sesiones de sus alumnos.',
      );
    }

    const detalle = await this.repositorioSesionEntrenamiento.obtenerDetallePorId(
      consulta.sesionId,
    );
    if (!detalle) {
      throw new ErrorDominioSesion(
        'SESION_NO_ENCONTRADA',
        'La sesión de entrenamiento solicitada no existe.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorId(detalle.alumnoId);
    if (!alumno || alumno.profesorResponsableId !== cuentaProfesor.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés permiso para consultar una sesión de un alumno que no está bajo tu responsabilidad.',
      );
    }

    return detalle;
  }
}
