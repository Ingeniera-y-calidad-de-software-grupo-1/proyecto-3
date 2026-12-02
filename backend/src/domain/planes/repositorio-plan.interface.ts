import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { BloqueEstructura } from './bloque-estructura.enum';
import { CondicionVigenciaPlan } from './condicion-vigencia.enum';
import { EstadoPlan } from './estado-plan.enum';
import { ModalidadPlan } from './modalidad-plan.enum';
import { PlanEntrenamiento } from './plan-entrenamiento.entity';

export const REPOSITORIO_PLAN = Symbol('REPOSITORIO_PLAN');

export interface VistaOcurrenciaPlan {
  id: string;
  ejercicioId: string;
  orden: number;
  bloque?: BloqueEstructura | null;
  nombreEjercicio: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  indicaciones: string | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  ejercicioActivoEnCatalogo: boolean;
  cantidadSeries: number | null;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  descansoSegundos: number | null;
  cargaKg: number | null;
}

export interface VistaCalentamientoPlan {
  id: string;
  ejercicioId: string;
  orden: number;
  nombreEjercicio: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  indicaciones: string | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  ejercicioActivoEnCatalogo: boolean;
  cantidadSeries: number | null;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  notaCalentamiento: string | null;
}

export interface VistaDiaPlan {
  id: string;
  orden: number;
  etiqueta: string;
  calentamiento: VistaCalentamientoPlan[];
  ocurrencias: VistaOcurrenciaPlan[];
}

export interface VistaPrescripcionSemanaDto {
  semana: number;
  vueltas: number | null;
  repeticiones: number | null;
  segundos: number | null;
  rirObjetivo: number | null;
}

export interface VistaConfiguracionEstructuraDto {
  estructura: BloqueEstructura;
  micropausaSegundos: number | null;
  macropausaSegundos: number | null;
  semanas: VistaPrescripcionSemanaDto[];
}

export interface VistaResumenPlan {
  id: string;
  seriePlanId: string;
  versionNumero: number;
  planBaseId: string | null;
  reemplazadoPorPlanId: string | null;
  reemplazadoEn: string | null;
  motivoActualizacion: string | null;
  esBorradorActualizacion: boolean;
  esVersionVigente: boolean;
  esVersionAnterior: boolean;
  alumnoId: string;
  autorId: string;
  autorNombre: string;
  estado: EstadoPlan;
  modalidad: ModalidadPlan;
  nombre: string | null;
  objetivoEntrenamiento: string | null;
  preparacionFisica: string | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  semanas: number | null;
  condicionVigencia: CondicionVigenciaPlan | null;
  revision: number;
  cantidadDias: number;
  publicadoEn: string | null;
}

export interface AvisoSesionEnCursoPlan {
  sesionId: string;
  versionPlan: number;
  mensaje: string;
}

export interface VistaDetallePlan extends VistaResumenPlan {
  dias: VistaDiaPlan[];
  configuracionEstructuras?: VistaConfiguracionEstructuraDto[];
  avisoSesionEnCurso?: AvisoSesionEnCursoPlan | null;
}

/**
 * Contrato de persistencia del agregado PlanEntrenamiento (DOC-03-DOM §9.1 / §10).
 */
export interface RepositorioPlan {
  guardar(plan: PlanEntrenamiento): Promise<void>;
  buscarPorId(planId: string): Promise<PlanEntrenamiento | null>;
  buscarBorradorActualizacionPorSerie?(seriePlanId: string): Promise<PlanEntrenamiento | null>;
  buscarVersionVigentePorSerie?(seriePlanId: string): Promise<PlanEntrenamiento | null>;
  eliminarBorrador?(planId: string): Promise<void>;
  listarPublicadosPorAlumno(alumnoId: string): Promise<PlanEntrenamiento[]>;
  listarResumenesPorAlumno(
    alumnoId: string,
    opciones: { incluirBorradores: boolean; fechaActualArgentina: string },
  ): Promise<VistaResumenPlan[]>;
  obtenerVistaDetallePorId(
    planId: string,
    fechaActualArgentina: string,
  ): Promise<VistaDetallePlan | null>;
}
