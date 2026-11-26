import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import { EstadoSerie } from './estado-serie.enum';
import { EstadoSesion } from './estado-sesion.enum';
import { SesionEntrenamiento } from './sesion-entrenamiento.entity';
import { obtenerFechaLocalArgentina, ZONA_HORARIA_ARGENTINA } from '../planes/fecha-argentina.util';

export type EstadoEvolucionCargas = 'NO_APLICA' | 'SIN_REGISTROS' | 'UN_PUNTO' | 'HISTORIAL';

export interface PuntoEvolucionCarga {
  sesionId: string;
  fecha: string;
  hora: string;
  instanteInicio: string;
  nombreDia: string;
  nombrePlan: string;
  cargaMaximaKg: number;
  unidad: 'kg';
  convencionCarga: ConvencionCarga | null;
  etiqueta: string;
}

export interface ResultadoEvolucionCargas {
  ejercicioId: string;
  nombreEjercicio: string;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  aplicaEvolucion: boolean;
  estado: EstadoEvolucionCargas;
  mensaje: string | null;
  puntos: PuntoEvolucionCarga[];
}

export interface ParametrosCalculoEvolucionCargas {
  ejercicioId: string;
  admiteCarga: boolean;
  nombreEjercicio: string;
  convencionCarga: ConvencionCarga | null;
  sesiones: SesionEntrenamiento[];
  filtroInicio?: string;
  filtroFin?: string;
}

function extraerHoraLocalArgentina(instante: Date): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: ZONA_HORARIA_ARGENTINA,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(instante);
}

/**
 * Servicio de dominio puro para cálculo descriptivo de evolución de cargas (MR-16, CA-09.3..CA-09.5, DOC-03-DOM §10).
 *
 * Invariantes y reglas de negocio:
 * - Sin carga externa: no aplica evolución ("No aplica evolución de cargas").
 * - Solo sesiones en estado FINALIZADA aportan puntos (excluye EN_CURSO y CANCELADA).
 * - Considera únicamente series en estado REALIZADA de la ocurrencia del ejercicio,
 *   incluso si cumplioObjetivo fue false (MR-16: "incluso si alguna no cumplió las repeticiones").
 * - Excluye series OMITIDAS y PENDIENTES.
 * - 0 kg realizado es una carga válida y sí aporta punto.
 * - Si un ejercicio aparece múltiples veces en la misma sesión, se unifican sus ocurrencias para extraer
 *   el máximo único de esa sesión (DOC-03-DOM §10).
 * - Sesiones en la misma fecha calendario se conservan como puntos independientes desempates por instante y sesiónId.
 * - Orden ascendente por instanteInicio y sesionId.
 * - Estados de salida deterministas: NO_APLICA, SIN_REGISTROS, UN_PUNTO, HISTORIAL.
 * - No inventa tendencias, progresos porcentuales ni afirmaciones clínicas.
 */
export class CalculadorEvolucionCargas {
  public static calcular(params: ParametrosCalculoEvolucionCargas): ResultadoEvolucionCargas {
    const {
      ejercicioId,
      admiteCarga,
      nombreEjercicio,
      convencionCarga,
      sesiones,
      filtroInicio,
      filtroFin,
    } = params;

    if (!admiteCarga) {
      return {
        ejercicioId,
        nombreEjercicio,
        admiteCarga: false,
        convencionCarga,
        aplicaEvolucion: false,
        estado: 'NO_APLICA',
        mensaje: 'No aplica evolución de cargas',
        puntos: [],
      };
    }

    const puntos: PuntoEvolucionCarga[] = [];

    for (const sesion of sesiones) {
      if (sesion.estado !== EstadoSesion.FINALIZADA) {
        continue;
      }

      const fechaLocal = obtenerFechaLocalArgentina(sesion.iniciadaEn);

      if (filtroInicio && fechaLocal < filtroInicio) {
        continue;
      }
      if (filtroFin && fechaLocal > filtroFin) {
        continue;
      }

      // Reunir todas las ocurrencias del ejercicio en esta sesión
      const ocurrencias = sesion.ejercicios.filter((e) => e.ejercicioId === ejercicioId);
      if (ocurrencias.length === 0) {
        continue;
      }

      let maxCargaSesion: number | null = null;
      let convencionPunto: ConvencionCarga | null = null;

      for (const oc of ocurrencias) {
        if (!convencionPunto && oc.fichaEjercicio.convencionCarga) {
          convencionPunto = oc.fichaEjercicio.convencionCarga;
        }

        for (const serie of oc.series) {
          if (serie.estado === EstadoSerie.REALIZADA && serie.cargaUtilizada !== null) {
            const carga = serie.cargaUtilizada.valor;
            if (maxCargaSesion === null || carga > maxCargaSesion) {
              maxCargaSesion = carga;
            }
          }
        }
      }

      if (!convencionPunto) {
        convencionPunto = convencionCarga;
      }

      if (maxCargaSesion !== null) {
        puntos.push({
          sesionId: sesion.id,
          fecha: fechaLocal,
          hora: extraerHoraLocalArgentina(sesion.iniciadaEn),
          instanteInicio: sesion.iniciadaEn.toISOString(),
          nombreDia: sesion.nombreDia,
          nombrePlan: sesion.nombrePlan,
          cargaMaximaKg: maxCargaSesion,
          unidad: 'kg',
          convencionCarga: convencionPunto,
          etiqueta: 'Carga máxima registrada por sesión',
        });
      }
    }

    // Ordenar puntos por instante de inicio ASC y por sesionId ASC (DOC-03-DOM §10)
    puntos.sort((a, b) => {
      const tiempoA = new Date(a.instanteInicio).getTime();
      const tiempoB = new Date(b.instanteInicio).getTime();
      if (tiempoA !== tiempoB) {
        return tiempoA - tiempoB;
      }
      return a.sesionId.localeCompare(b.sesionId);
    });

    let estado: EstadoEvolucionCargas = 'HISTORIAL';
    let mensaje: string | null = null;

    if (puntos.length === 0) {
      estado = 'SIN_REGISTROS';
      mensaje = 'Sin registros';
    } else if (puntos.length === 1) {
      estado = 'UN_PUNTO';
    }

    return {
      ejercicioId,
      nombreEjercicio,
      admiteCarga: true,
      convencionCarga,
      aplicaEvolucion: true,
      estado,
      mensaje,
      puntos,
    };
  }
}
