import { DiaPlan } from '../planes/dia-plan.entity';
import { EstadoSesion } from './estado-sesion.enum';
import { VistaResumenSesion } from './repositorio-sesion-entrenamiento.interface';

export type EstadoDiaPlan = 'SIN_REALIZAR' | 'EN_CURSO' | 'REALIZADO';

export interface VistaEstadoDiaPlan {
  diaPlanId: string;
  orden: number;
  etiqueta: string;
  estado: EstadoDiaPlan;
  sesionEnCursoId: string | null;
  ultimaSesionFinalizadaId: string | null;
  ultimaSesionFinalizadaEn: Date | null;
  cantidadFinalizadas: number;
}

export interface ResumenEstadoDiasPlan {
  diasTotales: number;
  diasRealizados: number;
  dias: VistaEstadoDiaPlan[];
}

/**
 * Servicio puro de dominio que deriva el estado de realización de cada día de un plan publicado
 * y el conteo de días distintos realizados a partir de sesiones persistidas.
 *
 * Reglas de negocio:
 * - No depende de columnas booleanas manuales en el plan: el estado se deriva de sesiones reales.
 * - Una sesión CANCELADA nunca marca un día como REALIZADO ni incrementa `diasRealizados`.
 * - Una sesión FINALIZADA marca el día como REALIZADO independientemente del color del semáforo.
 * - Si un día ya realizado tiene además una nueva sesión EN_CURSO, prioriza EN_CURSO conservando
 *   `cantidadFinalizadas` y `ultimaSesionFinalizadaId`.
 * - `diasRealizados` cuenta días distintos con al menos una sesión FINALIZADA (repetir un día no suma más de 1).
 */
export class DerivadorEstadoDiasPlan {
  public static derivar(
    diasPlan: readonly DiaPlan[],
    sesiones: readonly VistaResumenSesion[],
  ): ResumenEstadoDiasPlan {
    const dias: VistaEstadoDiaPlan[] = [...diasPlan]
      .sort((a, b) => a.orden - b.orden)
      .map((dia) => {
        const sesionesDia = sesiones.filter((s) => s.diaPlanId === dia.id);
        const enCurso = sesionesDia.find((s) => s.estado === EstadoSesion.EN_CURSO) ?? null;
        const finalizadas = sesionesDia.filter((s) => s.estado === EstadoSesion.FINALIZADA);
        const ultimaFinalizada = finalizadas[0] ?? null;

        let estado: EstadoDiaPlan = 'SIN_REALIZAR';
        if (enCurso) {
          estado = 'EN_CURSO';
        } else if (finalizadas.length > 0) {
          estado = 'REALIZADO';
        }

        return {
          diaPlanId: dia.id,
          orden: dia.orden,
          etiqueta: dia.etiqueta,
          estado,
          sesionEnCursoId: enCurso ? enCurso.id : null,
          ultimaSesionFinalizadaId: ultimaFinalizada ? ultimaFinalizada.id : null,
          ultimaSesionFinalizadaEn: ultimaFinalizada
            ? (ultimaFinalizada.cerradaEn ?? ultimaFinalizada.iniciadaEn)
            : null,
          cantidadFinalizadas: finalizadas.length,
        };
      });

    const diasRealizados = dias.filter((d) => d.cantidadFinalizadas > 0).length;

    return {
      diasTotales: dias.length,
      diasRealizados,
      dias,
    };
  }
}
