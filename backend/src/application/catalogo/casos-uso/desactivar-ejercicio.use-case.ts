import { ErrorDominioCatalogo } from '../../../domain/catalogo/errores-catalogo';
import {
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
  mapearEjercicioAVistaCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoDesactivarEjercicio {
  profesorAutenticadoId: string;
  ejercicioId: string;
}

/**
 * Caso de uso HU-03 (MCA-03.5, MR-01, MR-05):
 * Desactiva un ejercicio del catálogo compartido conservando su registro histórico
 * y coordinando bloqueos con la publicación de planes (DOC-03-DOM §9).
 */
export class DesactivarEjercicioUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioEjercicio: RepositorioEjercicio,
    private readonly unidadDeTrabajo?: UnidadDeTrabajo,
  ) {}

  public async ejecutar(comando: ComandoDesactivarEjercicio): Promise<VistaEjercicioCatalogo> {
    if (this.unidadDeTrabajo) {
      return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
        await ctx.bloquearCuentasEnOrden([comando.profesorAutenticadoId]);
        await ctx.bloquearEjerciciosEnOrden([comando.ejercicioId]);
        return this.ejecutarConRepositorios(
          comando,
          ctx.repositorioCuenta,
          ctx.repositorioEjercicio,
        );
      });
    }

    return this.ejecutarConRepositorios(comando, this.repositorioCuenta, this.repositorioEjercicio);
  }

  private async ejecutarConRepositorios(
    comando: ComandoDesactivarEjercicio,
    repoCuenta: RepositorioCuenta,
    repoEjercicio: RepositorioEjercicio,
  ): Promise<VistaEjercicioCatalogo> {
    const actor = await repoCuenta.buscarPorId(comando.profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede desactivar ejercicios del catálogo.',
      );
    }

    const ejercicio = await repoEjercicio.buscarPorId(comando.ejercicioId);
    if (!ejercicio) {
      throw new ErrorDominioCatalogo(
        'EJERCICIO_NO_ENCONTRADO',
        'El ejercicio solicitado no existe en el catálogo.',
      );
    }

    ejercicio.desactivar();
    await repoEjercicio.guardar(ejercicio);
    return mapearEjercicioAVistaCatalogo(ejercicio);
  }
}
