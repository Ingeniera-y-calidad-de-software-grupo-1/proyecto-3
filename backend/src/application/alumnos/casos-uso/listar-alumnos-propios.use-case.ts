import {
  RepositorioAlumno,
  VistaAlumnoProfesor,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

/**
 * Caso de uso HU-02 (MCA-02.3, MR-01, MR-03):
 * Lista únicamente los alumnos cuyo responsable actual es el profesor autenticado.
 */
export class ListarAlumnosPropiosUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
  ) {}

  public async ejecutar(profesorAutenticadoId: string): Promise<VistaAlumnoProfesor[]> {
    const actor = await this.repositorioCuenta.buscarPorId(profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'La cuenta del profesor no está activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor puede listar sus alumnos asignados.',
      );
    }

    return this.repositorioAlumno.listarPorProfesorResponsable(actor.id);
  }
}
