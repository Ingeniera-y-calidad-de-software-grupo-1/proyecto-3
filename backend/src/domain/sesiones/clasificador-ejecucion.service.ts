import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { EjercicioEnSesion } from './ejercicio-en-sesion.entity';
import { EstadoSerie } from './estado-serie.enum';
import { EstadoSesion } from './estado-sesion.enum';
import { PercepcionEsfuerzo } from './percepcion-esfuerzo.enum';
import { ResultadoSemaforo } from './resultado-semaforo.vo';

/**
 * Servicio puro de dominio ClasificadorEjecucion (MR-14, MCA-07.5, DOC-03-DOM §1.7 / §7).
 *
 * No accede a base de datos, red, HTTP ni reloj del sistema.
 * Determina el ResultadoSemaforo de una ocurrencia EjercicioEnSesion según el estado de la sesión,
 * su Prescripcion, sus SerieRegistrada en orden 1..N y su PercepcionEsfuerzo.
 */
export class ClasificadorEjecucion {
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
      if (serie.estado === EstadoSerie.PENDIENTE) {
        motivosPorSerie.push(`Serie #${serie.ordinal}: serie pendiente.`);
        continue;
      }

      if (serie.estado === EstadoSerie.OMITIDA) {
        motivosPorSerie.push(
          `Serie #${serie.ordinal}: serie omitida (${serie.motivoOmision?.valor ?? 'sin motivo'}).`,
        );
        continue;
      }

      if (serie.cumplioObjetivo !== true) {
        const etiquetaObjetivo =
          prescripcion.modalidad === ModalidadEjercicio.REPETICIONES ? 'repeticiones' : 'segundos';
        motivosPorSerie.push(
          `Serie #${serie.ordinal}: no alcanzó el objetivo de ${etiquetaObjetivo} prescrito (una mayor carga no compensa el incumplimiento).`,
        );
        continue;
      }

      if (prescripcion.admiteCarga && prescripcion.cargaKg !== null) {
        const cargaRealizadaCentesimas = serie.cargaUtilizada?.enCentesimas ?? -1;
        if (cargaRealizadaCentesimas < prescripcion.cargaKg.enCentesimas) {
          const textoRealizada = serie.cargaUtilizada ? serie.cargaUtilizada.formatear() : '0 kg';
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
}
