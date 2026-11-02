import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import {
  RepositorioAlumno,
  VistaAlumnoProfesor,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

export interface ConsultaObtenerAlumnoPropio {
  profesorAutenticadoId: string;
  alumnoId: string;
}

/**
 * Caso de uso HU-02 (MCA-02.3, MR-01, MR-03):
 * Consulta el detalle de un alumno por su ID verificando que pertenezca al profesor responsable actual.
 * Si el alumno pertenece a otro profesor, rechaza sin exponer datos.
 */
export class ObtenerAlumnoPropioUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
  ) {}

  public async ejecutar(consulta: ConsultaObtenerAlumnoPropio): Promise<VistaAlumnoProfesor> {
    const actor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'La cuenta del profesor no está activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor puede consultar fichas de sus alumnos.',
      );
    }

    const vista = await this.repositorioAlumno.obtenerVistaProfesorPorId(consulta.alumnoId);
    if (!vista) {
      throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno solicitado no existe.');
    }

    if (vista.profesorResponsableId !== actor.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tiene permisos sobre un alumno asignado a otro profesor.',
      );
    }

    return vista;
  }
}
