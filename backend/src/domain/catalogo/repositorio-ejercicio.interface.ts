import { ConvencionCarga } from './convencion-carga.enum';
import { Ejercicio } from './ejercicio.entity';
import { ModalidadEjercicio } from './modalidad-ejercicio.enum';

export const REPOSITORIO_EJERCICIO = Symbol('REPOSITORIO_EJERCICIO');

export interface FiltroCatalogoEjercicios {
  busquedaNombre?: string;
  grupoMuscular?: string;
  soloActivos?: boolean;
}

export interface VistaEjercicioCatalogo {
  id: string;
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  indicaciones: string | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  activo: boolean;
  usadoEnPlanPublicado: boolean;
}

export function mapearEjercicioAVistaCatalogo(ejercicio: Ejercicio): VistaEjercicioCatalogo {
  return {
    id: ejercicio.id,
    nombre: ejercicio.nombre,
    grupoMuscular: ejercicio.grupoMuscular,
    modalidad: ejercicio.modalidad,
    admiteCarga: ejercicio.admiteCarga,
    convencionCarga: ejercicio.convencionCarga,
    indicaciones: ejercicio.indicaciones,
    videoId: ejercicio.video ? ejercicio.video.videoId : null,
    videoUrlEmbed: ejercicio.video ? ejercicio.video.urlEmbed : null,
    videoUrlExterna: ejercicio.video ? ejercicio.video.urlCanonicaWatch : null,
    activo: ejercicio.activo,
    usadoEnPlanPublicado: ejercicio.usadoEnPlanPublicado,
  };
}

/**
 * Contrato de repositorio para el catálogo compartido de ejercicios (HU-03, MR-04 a MR-06, DOC-03-DOM §9.1 / §10).
 */
export interface RepositorioEjercicio {
  guardar(ejercicio: Ejercicio): Promise<void>;
  buscarPorId(id: string): Promise<Ejercicio | null>;
  buscarCatalogo(filtro?: FiltroCatalogoEjercicios): Promise<VistaEjercicioCatalogo[]>;
  listarGruposMusculares(): Promise<string[]>;
}
