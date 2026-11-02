import {
  RepositorioAlumno,
  VistaAlumnoAdministrativa,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

/**
 * Caso de uso HU-13 (MCA-13.1, MCA-13.5, MR-01, MR-18):
 * Consulta el listado administrativo de alumnos (identidad, estado y responsable actual)
 * sin exponer datos deportivos (planes, sesiones ni peso corporal).
 * Funciona incluso si solo existe un profesor o ningún otro profesor activo disponible.
 */
export class ListarAlumnosAdministracionUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
  ) {}

  public async ejecutar(actorId: string): Promise<VistaAlumnoAdministrativa[]> {
    const actor = await this.repositorioCuenta.buscarPorId(actorId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.ADMINISTRADOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el administrador puede consultar la gestión administrativa de alumnos.',
      );
    }

    return this.repositorioAlumno.listarParaAdministracion();
  }
}
