import { CondicionVigenciaPlan } from './condicion-vigencia.enum';
import { ErrorDominioPlan } from './errores-plan';
import { esFechaCalendarioValida, sumarDiasCalendario } from './fecha-argentina.util';

/**
 * Objeto de valor VigenciaPlan según MR-09, MCA-05.1, MCA-05.2, MCA-05.3 y DOC-03-DOM §1.5 / §5 / §9.
 *
 * Invariantes:
 * - Duración de 1 a 4 semanas enteras.
 * - Fecha de inicio en formato YYYY-MM-DD válida.
 * - Al publicar, la fecha de inicio debe ser hoy o futura según America/Argentina/Buenos_Aires.
 * - Fecha de fin inclusiva = inicio + 7 * semanas - 1 días.
 * - Intersección inclusiva de intervalos: inicioA <= finB && inicioB <= finA.
 */
export class VigenciaPlan {
  public readonly fechaInicio: string;
  public readonly semanas: number;
  public readonly fechaFin: string;

  private constructor(fechaInicio: string, semanas: number, fechaFin: string) {
    this.fechaInicio = fechaInicio;
    this.semanas = semanas;
    this.fechaFin = fechaFin;
  }

  public static crearParaPublicacion(
    fechaInicio: unknown,
    semanas: unknown,
    fechaActualArgentina: string,
  ): VigenciaPlan {
    if (!esFechaCalendarioValida(fechaInicio)) {
      throw new ErrorDominioPlan(
        'FECHA_VIGENCIA_INVALIDA',
        'La fecha de inicio del plan es obligatoria y debe tener un formato calendario válido (YYYY-MM-DD).',
      );
    }

    if (typeof semanas !== 'number' || !Number.isInteger(semanas) || semanas < 1 || semanas > 4) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'La duración del plan debe ser de 1 a 4 semanas enteras.',
      );
    }

    const inicioLimpio = fechaInicio.trim();
    if (inicioLimpio < fechaActualArgentina) {
      throw new ErrorDominioPlan(
        'FECHA_VIGENCIA_INVALIDA',
        `La fecha de inicio del plan (${inicioLimpio}) no puede ser anterior a la fecha actual en Argentina (${fechaActualArgentina}).`,
      );
    }

    const diasDuracionInclusivos = 7 * semanas - 1;
    const fechaFin = sumarDiasCalendario(inicioLimpio, diasDuracionInclusivos);

    return new VigenciaPlan(inicioLimpio, semanas, fechaFin);
  }

  public static reconstruir(fechaInicio: string, semanas: number, fechaFin?: string): VigenciaPlan {
    if (!esFechaCalendarioValida(fechaInicio)) {
      throw new ErrorDominioPlan(
        'FECHA_VIGENCIA_INVALIDA',
        `Fecha de inicio persistida inválida: "${fechaInicio}".`,
      );
    }
    if (!Number.isInteger(semanas) || semanas < 1 || semanas > 4) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        `Cantidad de semanas persistida inválida: "${semanas}".`,
      );
    }

    const inicioLimpio = fechaInicio.trim();
    const finCalculado = sumarDiasCalendario(inicioLimpio, 7 * semanas - 1);
    const finFinal = fechaFin ? fechaFin.trim() : finCalculado;

    return new VigenciaPlan(inicioLimpio, semanas, finFinal);
  }

  /**
   * Dos intervalos cerrados [inicioA, finA] y [inicioB, finB] se superponen si y solo si
   * inicioA <= finB && inicioB <= finA (incluidos los extremos de ambos intervalos, MR-09 / MCA-05.3).
   */
  public seSuperponeCon(otra: VigenciaPlan): boolean {
    return this.fechaInicio <= otra.fechaFin && otra.fechaInicio <= this.fechaFin;
  }

  public condicionVigencia(fechaActualArgentina: string): CondicionVigenciaPlan {
    if (fechaActualArgentina < this.fechaInicio) {
      return CondicionVigenciaPlan.FUTURO;
    }
    if (fechaActualArgentina > this.fechaFin) {
      return CondicionVigenciaPlan.VENCIDO;
    }
    return CondicionVigenciaPlan.VIGENTE;
  }

  public estaVigente(fechaActualArgentina: string): boolean {
    return this.condicionVigencia(fechaActualArgentina) === CondicionVigenciaPlan.VIGENTE;
  }
}
