import { ErrorDominioPlan } from './errores-plan';

export interface PropiedadesPrescripcionSemanaEstructura {
  semana: number;
  vueltas: number | null;
  repeticiones: number | null;
  segundos: number | null;
  rirObjetivo: number | null;
}

export interface EntradaPrescripcionSemanaEstructura {
  semana: number;
  vueltas?: number | null;
  repeticiones?: number | null;
  segundos?: number | null;
  rirObjetivo?: number | null;
}

/**
 * Objeto de valor que representa la prescripción compartida de una estructura para una semana específica (1..4).
 */
export class PrescripcionSemanaEstructura {
  private readonly _semana: number;
  private readonly _vueltas: number | null;
  private readonly _repeticiones: number | null;
  private readonly _segundos: number | null;
  private readonly _rirObjetivo: number | null;

  private constructor(props: PropiedadesPrescripcionSemanaEstructura) {
    this._semana = props.semana;
    this._vueltas = props.vueltas;
    this._repeticiones = props.repeticiones;
    this._segundos = props.segundos;
    this._rirObjetivo = props.rirObjetivo;
  }

  public static crear(
    entrada: EntradaPrescripcionSemanaEstructura,
    contexto: string = '',
  ): PrescripcionSemanaEstructura {
    if (!Number.isInteger(entrada.semana) || entrada.semana < 1 || entrada.semana > 4) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `El número de semana debe estar entre 1 y 4${contexto ? ` (${contexto})` : ''}.`,
      );
    }

    let vueltas: number | null = null;
    if (entrada.vueltas !== undefined && entrada.vueltas !== null) {
      if (!Number.isInteger(entrada.vueltas) || entrada.vueltas < 1) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `La cantidad de vueltas debe ser un número entero positivo${contexto ? ` (${contexto})` : ''}.`,
        );
      }
      vueltas = entrada.vueltas;
    }

    let repeticiones: number | null = null;
    if (entrada.repeticiones !== undefined && entrada.repeticiones !== null) {
      if (!Number.isInteger(entrada.repeticiones) || entrada.repeticiones < 1) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `Las repeticiones prescritas deben ser un número entero positivo${contexto ? ` (${contexto})` : ''}.`,
        );
      }
      repeticiones = entrada.repeticiones;
    }

    let segundos: number | null = null;
    if (entrada.segundos !== undefined && entrada.segundos !== null) {
      if (!Number.isInteger(entrada.segundos) || entrada.segundos < 1) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `Los segundos prescritos deben ser un número entero positivo${contexto ? ` (${contexto})` : ''}.`,
        );
      }
      segundos = entrada.segundos;
    }

    let rirObjetivo: number | null = null;
    if (entrada.rirObjetivo !== undefined && entrada.rirObjetivo !== null) {
      if (!Number.isInteger(entrada.rirObjetivo) || entrada.rirObjetivo < 0) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `El RIR objetivo debe ser un número entero no negativo${contexto ? ` (${contexto})` : ''}.`,
        );
      }
      rirObjetivo = entrada.rirObjetivo;
    }

    return new PrescripcionSemanaEstructura({
      semana: entrada.semana,
      vueltas,
      repeticiones,
      segundos,
      rirObjetivo,
    });
  }

  public get semana(): number {
    return this._semana;
  }

  public get vueltas(): number | null {
    return this._vueltas;
  }

  public get repeticiones(): number | null {
    return this._repeticiones;
  }

  public get segundos(): number | null {
    return this._segundos;
  }

  public get rirObjetivo(): number | null {
    return this._rirObjetivo;
  }

  public validarParaPublicar(params: {
    tieneRepeticiones: boolean;
    tieneTiempo: boolean;
    etiquetaContexto: string;
  }): void {
    if (this._vueltas === null || this._vueltas < 1) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INCOMPLETA',
        `Para publicar el plan es obligatorio definir las vueltas de la Semana ${this._semana} en ${params.etiquetaContexto}.`,
      );
    }
    if (params.tieneRepeticiones && (this._repeticiones === null || this._repeticiones < 1)) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INCOMPLETA',
        `Para publicar el plan es obligatorio definir las repeticiones de la Semana ${this._semana} en ${params.etiquetaContexto}.`,
      );
    }
    if (params.tieneTiempo && (this._segundos === null || this._segundos < 1)) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INCOMPLETA',
        `Para publicar el plan es obligatorio definir el tiempo en segundos de la Semana ${this._semana} en ${params.etiquetaContexto}.`,
      );
    }
    if (!params.tieneRepeticiones && this._rirObjetivo !== null) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `La estructura ${params.etiquetaContexto} solo contiene ejercicios por tiempo y no admite RIR objetivo en la Semana ${this._semana}.`,
      );
    }
  }
}
