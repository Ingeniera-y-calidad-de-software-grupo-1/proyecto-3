import {
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

export interface ConsultaCatalogoEjercicios {
  profesorAutenticadoId: string;
  busquedaNombre?: string;
  grupoMuscular?: string;
  soloActivos?: boolean;
}

export interface ResultadoCatalogoEjercicios {
  ejercicios: VistaEjercicioCatalogo[];
  gruposMusculares: string[];
}

/**
 * Caso de uso HU-03 (MCA-03.2, MCA-03.5, MR-01, MR-04):
 * Consulta y filtra el catálogo compartido de ejercicios ordenado por nombre e ID.
 */
export class ListarCatalogoEjerciciosUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioEjercicio: RepositorioEjercicio,
  ) {}

  public async ejecutar(
    consulta: ConsultaCatalogoEjercicios,
  ): Promise<ResultadoCatalogoEjercicios> {
    const actor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede consultar y administrar el catálogo de ejercicios.',
      );
    }

    const [ejercicios, gruposMusculares] = await Promise.all([
      this.repositorioEjercicio.buscarCatalogo({
        busquedaNombre: consulta.busquedaNombre,
        grupoMuscular: consulta.grupoMuscular,
        soloActivos: consulta.soloActivos,
      }),
      this.repositorioEjercicio.listarGruposMusculares(),
    ]);

    return {
      ejercicios,
      gruposMusculares,
    };
  }
}
