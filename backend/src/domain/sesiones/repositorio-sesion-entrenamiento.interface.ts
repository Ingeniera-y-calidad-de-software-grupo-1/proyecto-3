import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { BloqueEstructura } from '../planes/bloque-estructura.enum';
import { ModalidadPlan } from '../planes/modalidad-plan.enum';
import { ClasificadorEjecucion } from './clasificador-ejecucion.service';
import { EstadoSerie } from './estado-serie.enum';
import { EstadoSesion } from './estado-sesion.enum';
import { PercepcionEsfuerzo } from './percepcion-esfuerzo.enum';
import { ColorSemaforo, TextoResultadoSemaforo } from './resultado-semaforo.vo';
import { SesionEntrenamiento } from './sesion-entrenamiento.entity';
import { VistaWellnessPlano } from './encuesta-wellness.vo';

export const REPOSITORIO_SESION_ENTRENAMIENTO = Symbol('REPOSITORIO_SESION_ENTRENAMIENTO');

export interface VistaSemaforoEjercicio {
  color: ColorSemaforo | null;
  texto: TextoResultadoSemaforo;
  explicacion: string;
  motivosPorSerie: readonly string[];
}

export interface VistaSerieSesion {
  ordinal: number;
  estado: EstadoSerie;
  cumplioObjetivo: boolean | null;
  cargaKg: number | null;
  cargaTexto: string | null;
  motivoOmision: string | null;
}

export interface VistaEjercicioEnSesion {
  id: string;
  ocurrenciaPlanId: string;
  ejercicioId: string;
  orden: number;
  bloque?: BloqueEstructura | null;
  rirObjetivo?: number | null;
  micropausaSegundos?: number | null;
  macropausaSegundos?: number | null;
  nombreEjercicio: string;
  grupoMuscular: string;
  indicaciones: string | null;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  cantidadSeries: number;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  descansoSegundos: number;
  cargaPrescritaKg: number | null;
  cargaPrescritaTexto: string;
  percepcion: PercepcionEsfuerzo | null;
  semaforo: VistaSemaforoEjercicio;
  series: VistaSerieSesion[];
}

export interface ResumenConteoSemaforo {
  verdes: number;
  amarillos: number;
  rojos: number;
}

export interface VistaResumenSesion {
  id: string;
  alumnoId: string;
  planId: string;
  versionPlan: number;
  nombrePlan: string;
  diaPlanId: string;
  ordenDia: number;
  nombreDia: string;
  modalidad: ModalidadPlan;
  semanaSeleccionada: number | null;
  estado: EstadoSesion;
  revision: number;
  cantidadEjercicios: number;
  seriesRealizadas: number;
  seriesOmitidas: number;
  seriesPendientes: number;
  resumenSemaforo: ResumenConteoSemaforo;
  motivoCancelacion: string | null;
  wellness: VistaWellnessPlano | null;
  iniciadaEn: Date;
  actualizadaEn: Date;
  cerradaEn: Date | null;
}

export interface VistaCalentamientoEnSesion {
  id: string;
  ocurrenciaPlanId: string;
  ejercicioId: string;
  orden: number;
  nombreEjercicio: string;
  grupoMuscular: string;
  indicaciones: string | null;
  modalidad: ModalidadEjercicio;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  cantidadSeries: number;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  notaCalentamiento: string | null;
}

export interface AvisoPlanActualizadoSesion {
  planVigenteId: string;
  versionVigente: number;
  motivoActualizacion: string | null;
}

export interface VistaDetalleSesion extends VistaResumenSesion {
  calentamiento: VistaCalentamientoEnSesion[];
  ejercicios: VistaEjercicioEnSesion[];
  planActualizadoDisponible?: AvisoPlanActualizadoSesion | null;
}

export interface PaginaHistorialSesiones {
  items: VistaResumenSesion[];
  pagina: number;
  tamanoPagina: number;
  totalItems: number;
  totalPaginas: number;
}

export function construirVistaDetalleSesion(sesion: SesionEntrenamiento): VistaDetalleSesion {
  let seriesRealizadas = 0;
  let seriesOmitidas = 0;
  let seriesPendientes = 0;
  let verdes = 0;
  let amarillos = 0;
  let rojos = 0;

  const ejercicios: VistaEjercicioEnSesion[] = sesion.ejercicios.map((ej) => {
    const resultadoSemaforo = ClasificadorEjecucion.clasificar(ej, sesion.estado);
    if (resultadoSemaforo.color === 'VERDE') {
      verdes += 1;
    } else if (resultadoSemaforo.color === 'AMARILLO') {
      amarillos += 1;
    } else if (resultadoSemaforo.color === 'ROJO') {
      rojos += 1;
    }

    const seriesVista: VistaSerieSesion[] = ej.series.map((s) => {
      if (s.estado === EstadoSerie.REALIZADA) {
        seriesRealizadas += 1;
      } else if (s.estado === EstadoSerie.OMITIDA) {
        seriesOmitidas += 1;
      } else {
        seriesPendientes += 1;
      }

      return {
        ordinal: s.ordinal,
        estado: s.estado,
        cumplioObjetivo: s.cumplioObjetivo,
        cargaKg: s.cargaUtilizada ? s.cargaUtilizada.valor : null,
        cargaTexto: s.cargaUtilizada ? s.cargaUtilizada.formatear() : null,
        motivoOmision: s.motivoOmision ? s.motivoOmision.valor : null,
      };
    });

    const ficha = ej.fichaEjercicio;
    const presc = ej.prescripcion;

    let cargaPrescritaTexto = 'Sin carga externa';
    if (presc.admiteCarga) {
      cargaPrescritaTexto = presc.cargaKg ? presc.cargaKg.formatear() : 'Sin carga objetivo';
    }

    return {
      id: ej.id,
      ocurrenciaPlanId: ej.ocurrenciaPlanId,
      ejercicioId: ej.ejercicioId,
      orden: ej.orden,
      bloque: ej.bloque,
      rirObjetivo: ej.rirObjetivo,
      micropausaSegundos: ej.micropausaSegundos,
      macropausaSegundos: ej.macropausaSegundos,
      nombreEjercicio: ficha.nombre,
      grupoMuscular: ficha.grupoMuscular,
      indicaciones: ficha.indicaciones,
      modalidad: presc.modalidad,
      admiteCarga: presc.admiteCarga,
      convencionCarga: presc.convencionCarga,
      videoId: ficha.video ? ficha.video.videoId : null,
      videoUrlEmbed: ficha.video ? ficha.video.urlEmbed : null,
      videoUrlExterna: ficha.video ? ficha.video.urlCanonicaWatch : null,
      cantidadSeries: presc.cantidadSeries,
      repeticionesPrescritas: presc.repeticionesPrescritas,
      segundosPrescritos: presc.segundosPrescritos,
      descansoSegundos: presc.descansoSegundos,
      cargaPrescritaKg: presc.cargaKg ? presc.cargaKg.valor : null,
      cargaPrescritaTexto,
      percepcion: ej.percepcion,
      semaforo: {
        color: resultadoSemaforo.color,
        texto: resultadoSemaforo.texto,
        explicacion: resultadoSemaforo.explicacion,
        motivosPorSerie: resultadoSemaforo.motivosPorSerie,
      },
      series: seriesVista,
    };
  });

  const calentamiento: VistaCalentamientoEnSesion[] = sesion.calentamiento.map((cal) => {
    const ficha = cal.fichaEjercicio;
    const presc = cal.prescripcion;
    return {
      id: cal.id,
      ocurrenciaPlanId: cal.ocurrenciaPlanId,
      ejercicioId: cal.ejercicioId,
      orden: cal.orden,
      nombreEjercicio: ficha.nombre,
      grupoMuscular: ficha.grupoMuscular,
      indicaciones: ficha.indicaciones,
      modalidad: presc.modalidad,
      videoId: ficha.video ? ficha.video.videoId : null,
      videoUrlEmbed: ficha.video ? ficha.video.urlEmbed : null,
      videoUrlExterna: ficha.video ? ficha.video.urlCanonicaWatch : null,
      cantidadSeries: presc.cantidadSeries,
      repeticionesPrescritas: presc.repeticionesPrescritas,
      segundosPrescritos: presc.segundosPrescritos,
      notaCalentamiento: cal.nota,
    };
  });

  return {
    id: sesion.id,
    alumnoId: sesion.alumnoId,
    planId: sesion.planId,
    versionPlan: sesion.versionPlan,
    nombrePlan: sesion.nombrePlan,
    diaPlanId: sesion.diaPlanId,
    ordenDia: sesion.ordenDia,
    nombreDia: sesion.nombreDia,
    modalidad: sesion.modalidad,
    semanaSeleccionada: sesion.semanaSeleccionada,
    estado: sesion.estado,
    revision: sesion.revision,
    cantidadEjercicios: ejercicios.length,
    seriesRealizadas,
    seriesOmitidas,
    seriesPendientes,
    resumenSemaforo: {
      verdes,
      amarillos,
      rojos,
    },
    motivoCancelacion: sesion.motivoCancelacion ? sesion.motivoCancelacion.valor : null,
    wellness: sesion.wellness ? sesion.wellness.aObjetoPlano() : null,
    iniciadaEn: sesion.iniciadaEn,
    actualizadaEn: sesion.actualizadaEn,
    cerradaEn: sesion.cerradaEn,
    calentamiento,
    ejercicios,
  };
}

export function construirVistaResumenSesion(sesion: SesionEntrenamiento): VistaResumenSesion {
  const detalle = construirVistaDetalleSesion(sesion);
  return {
    id: detalle.id,
    alumnoId: detalle.alumnoId,
    planId: detalle.planId,
    versionPlan: detalle.versionPlan,
    nombrePlan: detalle.nombrePlan,
    diaPlanId: detalle.diaPlanId,
    ordenDia: detalle.ordenDia,
    nombreDia: detalle.nombreDia,
    modalidad: detalle.modalidad,
    semanaSeleccionada: detalle.semanaSeleccionada,
    estado: detalle.estado,
    revision: detalle.revision,
    cantidadEjercicios: detalle.cantidadEjercicios,
    seriesRealizadas: detalle.seriesRealizadas,
    seriesOmitidas: detalle.seriesOmitidas,
    seriesPendientes: detalle.seriesPendientes,
    resumenSemaforo: detalle.resumenSemaforo,
    motivoCancelacion: detalle.motivoCancelacion,
    wellness: detalle.wellness,
    iniciadaEn: detalle.iniciadaEn,
    actualizadaEn: detalle.actualizadaEn,
    cerradaEn: detalle.cerradaEn,
  };
}

export interface RepositorioSesionEntrenamiento {
  guardar(sesion: SesionEntrenamiento): Promise<void>;
  buscarPorId(sesionId: string): Promise<SesionEntrenamiento | null>;
  buscarEnCursoPorAlumno(alumnoId: string): Promise<SesionEntrenamiento | null>;
  obtenerDetallePorId(sesionId: string): Promise<VistaDetalleSesion | null>;
  listarPorAlumnoPaginado(params: {
    alumnoId: string;
    pagina: number;
    tamanoPagina: number;
  }): Promise<PaginaHistorialSesiones>;
  listarTodasFinalizadasPorAlumno(alumnoId: string): Promise<SesionEntrenamiento[]>;
  listarResumenesPorAlumnoYPlan?(
    alumnoId: string,
    planId: string,
    semana: number | null,
  ): Promise<VistaResumenSesion[]>;
}
