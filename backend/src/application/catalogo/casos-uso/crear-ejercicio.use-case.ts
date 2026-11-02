import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import {
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
  mapearEjercicioAVistaCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';

export interface ComandoCrearEjercicio {
  profesorAutenticadoId: string;
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga?: ConvencionCarga | null;
  indicaciones?: string | null;
  enlaceVideo?: string | null;
}

/**
 * Caso de uso HU-03 (MCA-03.1, MCA-03.3, MCA-03.5, MR-01, MR-04, MR-06):
 * Registra un nuevo ejercicio activo en el catálogo compartido por parte de un profesor activo.
 */
export class CrearEjercicioUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioEjercicio: RepositorioEjercicio,
    private readonly generadorIdentidad: GeneradorIdentidad,
  ) {}

  public async ejecutar(comando: ComandoCrearEjercicio): Promise<VistaEjercicioCatalogo> {
    const actor = await this.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede administrar el catálogo de ejercicios.',
      );
    }

    const ejercicio = Ejercicio.crear({
      id: this.generadorIdentidad.generarUuid(),
      nombre: comando.nombre,
      grupoMuscular: comando.grupoMuscular,
      modalidad: comando.modalidad,
      admiteCarga: comando.admiteCarga,
      convencionCarga: comando.convencionCarga,
      indicaciones: comando.indicaciones,
      enlaceVideo: comando.enlaceVideo,
    });

    await this.repositorioEjercicio.guardar(ejercicio);
    return mapearEjercicioAVistaCatalogo(ejercicio);
  }
}
