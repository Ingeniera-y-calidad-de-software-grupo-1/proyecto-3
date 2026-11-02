import { ErrorDominioCatalogo } from '../../../domain/catalogo/errores-catalogo';
import {
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
  mapearEjercicioAVistaCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

export interface ConsultaObtenerEjercicio {
  profesorAutenticadoId: string;
  ejercicioId: string;
}

/**
 * Caso de uso HU-03 (MCA-03.3, MCA-03.5, MR-01, MR-04, MR-06):
 * Obtiene el detalle de un ejercicio del catálogo compartido para un profesor activo.
 */
export class ObtenerEjercicioUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioEjercicio: RepositorioEjercicio,
  ) {}

  public async ejecutar(consulta: ConsultaObtenerEjercicio): Promise<VistaEjercicioCatalogo> {
    const actor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede consultar el catálogo de ejercicios.',
      );
    }

    const ejercicio = await this.repositorioEjercicio.buscarPorId(consulta.ejercicioId);
    if (!ejercicio) {
      throw new ErrorDominioCatalogo(
        'EJERCICIO_NO_ENCONTRADO',
        'El ejercicio solicitado no existe en el catálogo.',
      );
    }

    return mapearEjercicioAVistaCatalogo(ejercicio);
  }
}
