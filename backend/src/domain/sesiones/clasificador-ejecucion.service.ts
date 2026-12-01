import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { EjercicioEnSesion } from './ejercicio-en-sesion.entity';
import { EstadoSerie } from './estado-serie.enum';
import { EstadoSesion } from './estado-sesion.enum';
import { PercepcionEsfuerzo } from './percepcion-esfuerzo.enum';
import { ResultadoSemaforo } from './resultado-semaforo.vo';

/**
 * Servicio puro de dominio ClasificadorEjecucion (MR-14, MCA-07.5, DOC-03-DOM §1.7 / §7).
 *
 * Distingue explícitamente dos modos de evaluación para preservar sesiones históricas:
 * 1. Modo histórico detallado por serie: cuando todas las series de la ocurrencia fueron
 *    registradas (sin series PENDIENTE) y no se declaró NO_COMPLETADO. Conserva los resultados
 *    originales basados en omisiones, cumplimiento por serie, cargas y percepción.
 * 2. Modo autovaloración del alumno (flujo simplificado actual): cuando la sesión no registra
 *    series/cargas detalladas o se declara NO_COMPLETADO. Determina el semáforo únicamente a
 *    partir de la autovaloración final del alumno sin afirmar verificación de cargas/repeticiones.
 */
export class ClasificadorEjecucion {
  public static esModoDetalladoPorSerie(ejercicio: EjercicioEnSesion): boolean {
    return (
      !ejercicio.tieneSeriesPendientes() &&
      ejercicio.percepcion !== PercepcionEsfuerzo.NO_COMPLETADO
    );
  }

  public static clasificar(
    ejercicio: EjercicioEnSesion,
    estadoSesion: EstadoSesion,
  ): ResultadoSemaforo {
    if (estadoSesion === EstadoSesion.EN_CURSO) {
      return ResultadoSemaforo.pendiente();
    }

    if (estadoSesion === EstadoSesion.CANCELADA) {
      return ResultadoSemaforo.cancelada();
    }

    // Modo histórico detallado por serie: preserva resultados de sesiones finalizadas previas
    if (this.esModoDetalladoPorSerie(ejercicio)) {
      if (ejercicio.todasLasSeriesOmitidas()) {
        const motivos = ejercicio.series.map(
          (serie) =>
            `Serie #${serie.ordinal}: serie omitida (${serie.motivoOmision?.valor ?? 'sin motivo'}).`,
        );
        return ResultadoSemaforo.rojo(
          'Ocurrencia omitida; todas las series fueron omitidas.',
          motivos,
        );
      }

      const motivosPorSerie: string[] = [];
      const prescripcion = ejercicio.prescripcion;
      const seriesOrdenadas = [...ejercicio.series].sort((a, b) => a.ordinal - b.ordinal);

      for (const serie of seriesOrdenadas) {
        if (serie.estado === EstadoSerie.OMITIDA) {
          motivosPorSerie.push(
            `Serie #${serie.ordinal}: serie omitida (${serie.motivoOmision?.valor ?? 'sin motivo'}).`,
          );
          continue;
        }

        if (serie.cumplioObjetivo !== true) {
          const etiquetaObjetivo =
            prescripcion.modalidad === ModalidadEjercicio.REPETICIONES
              ? 'repeticiones'
              : 'segundos';
          motivosPorSerie.push(
            `Serie #${serie.ordinal}: no alcanzó el objetivo de ${etiquetaObjetivo} prescrito (una mayor carga no compensa el incumplimiento).`,
          );
          continue;
        }

        if (prescripcion.admiteCarga && prescripcion.cargaKg !== null) {
          const cargaRealizadaCentesimas = serie.cargaUtilizada?.enCentesimas ?? -1;
          if (cargaRealizadaCentesimas < prescripcion.cargaKg.enCentesimas) {
            const textoRealizada = serie.cargaUtilizada
              ? serie.cargaUtilizada.formatear()
              : '0 kg';
            motivosPorSerie.push(
              `Serie #${serie.ordinal}: no alcanzó la carga indicada en esa serie (${textoRealizada} de ${prescripcion.cargaKg.formatear()}).`,
            );
          }
        }
      }

      if (motivosPorSerie.length > 0) {
        return ResultadoSemaforo.rojo(motivosPorSerie.join(' '), motivosPorSerie);
      }

      if (ejercicio.percepcion === PercepcionEsfuerzo.DIFICIL) {
        return ResultadoSemaforo.amarillo('Completó lo indicado con dificultad.');
      }

      return ResultadoSemaforo.verde('Completó lo indicado sin dificultad informada.');
    }

    // Modo autovaloración del alumno (sin registro detallado por serie ni carga)
    switch (ejercicio.percepcion) {
      case PercepcionEsfuerzo.FACIL:
        return ResultadoSemaforo.verde(
          'Autovaloración del alumno: lo completó bien, sin problemas (Fácil).',
        );
      case PercepcionEsfuerzo.ADECUADA:
        return ResultadoSemaforo.verde(
          'Autovaloración del alumno: lo completó bien, sin problemas (Adecuada).',
        );
      case PercepcionEsfuerzo.DIFICIL:
        return ResultadoSemaforo.amarillo(
          'Autovaloración del alumno: le costó, pero lo completó (Difícil).',
        );
      case PercepcionEsfuerzo.NO_COMPLETADO:
      default:
        return ResultadoSemaforo.rojo(
          'Autovaloración del alumno: no logró completarlo o no lo realizó.',
          [],
        );
    }
  }
}
