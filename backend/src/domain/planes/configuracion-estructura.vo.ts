import { BloqueEstructura, esBloqueEstructuraValido } from './bloque-estructura.enum';
import { ErrorDominioPlan } from './errores-plan';
import {
  EntradaPrescripcionSemanaEstructura,
  PrescripcionSemanaEstructura,
} from './prescripcion-semana-estructura.vo';

export interface PropiedadesConfiguracionEstructura {
  estructura: BloqueEstructura;
  micropausaSegundos: number | null;
  macropausaSegundos: number | null;
  semanas: PrescripcionSemanaEstructura[];
}

export interface EntradaConfiguracionEstructura {
  estructura: BloqueEstructura;
  micropausaSegundos?: number | null;
  macropausaSegundos?: number | null;
  semanas?: EntradaPrescripcionSemanaEstructura[];
}

/**
 * Objeto de valor / Entidad interna que representa la configuración de una estructura (E1, E2, E3),
 * sus micropausa y macropausa, y su prescripción por semanas.
 */
export class ConfiguracionEstructura {
  private readonly _estructura: BloqueEstructura;
  private readonly _micropausaSegundos: number | null;
  private readonly _macropausaSegundos: number | null;
  private readonly _semanas: PrescripcionSemanaEstructura[];

  private constructor(props: PropiedadesConfiguracionEstructura) {
    this._estructura = props.estructura;
    this._micropausaSegundos = props.micropausaSegundos;
    this._macropausaSegundos = props.macropausaSegundos;
    this._semanas = [...props.semanas].sort((a, b) => a.semana - b.semana);
  }

  public static crear(
    entrada: EntradaConfiguracionEstructura,
    cantidadSemanasPlan: number = 4,
  ): ConfiguracionEstructura {
    if (!esBloqueEstructuraValido(entrada.estructura)) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `Estructura inválida "${entrada.estructura}". Se admiten E1, E2 y E3.`,
      );
    }

    let micropausa: number | null = null;
    if (entrada.micropausaSegundos !== undefined && entrada.micropausaSegundos !== null) {
      if (!Number.isInteger(entrada.micropausaSegundos) || entrada.micropausaSegundos < 0) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `La micropausa de ${entrada.estructura} debe ser un número entero no negativo.`,
        );
      }
      micropausa = entrada.micropausaSegundos;
    }

    let macropausa: number | null = null;
    if (entrada.macropausaSegundos !== undefined && entrada.macropausaSegundos !== null) {
      if (!Number.isInteger(entrada.macropausaSegundos) || entrada.macropausaSegundos < 0) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `La macropausa de ${entrada.estructura} debe ser un número entero no negativo.`,
        );
      }
      macropausa = entrada.macropausaSegundos;
    }

    const semanasMap = new Map<number, PrescripcionSemanaEstructura>();
    if (Array.isArray(entrada.semanas)) {
      for (const semInput of entrada.semanas) {
        if (semInput.semana <= cantidadSemanasPlan) {
          const sem = PrescripcionSemanaEstructura.crear(
            semInput,
            `Estructura ${entrada.estructura}`,
          );
          semanasMap.set(sem.semana, sem);
        }
      }
    }

    // Asegurar que cada semana del 1 a cantidadSemanasPlan tenga una entrada
    const semanasCompletas: PrescripcionSemanaEstructura[] = [];
    for (let sem = 1; sem <= cantidadSemanasPlan; sem += 1) {
      const existente = semanasMap.get(sem);
      if (existente) {
        semanasCompletas.push(existente);
      } else {
        semanasCompletas.push(
          PrescripcionSemanaEstructura.crear({ semana: sem }, `Estructura ${entrada.estructura}`),
        );
      }
    }

    return new ConfiguracionEstructura({
      estructura: entrada.estructura,
      micropausaSegundos: micropausa,
      macropausaSegundos: macropausa,
      semanas: semanasCompletas,
    });
  }

  public get estructura(): BloqueEstructura {
    return this._estructura;
  }

  public get micropausaSegundos(): number | null {
    return this._micropausaSegundos;
  }

  public get macropausaSegundos(): number | null {
    return this._macropausaSegundos;
  }

  public get semanas(): readonly PrescripcionSemanaEstructura[] {
    return this._semanas;
  }

  public obtenerSemana(semana: number): PrescripcionSemanaEstructura | null {
    return this._semanas.find((s) => s.semana === semana) ?? null;
  }

  public validarParaPublicar(params: {
    cantidadSemanasPlan: number;
    tieneRepeticiones: boolean;
    tieneTiempo: boolean;
  }): void {
    if (this._micropausaSegundos === null || this._micropausaSegundos < 0) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INCOMPLETA',
        `Para publicar el plan es obligatorio definir la micropausa en segundos de la estructura ${this._estructura}.`,
      );
    }
    if (this._macropausaSegundos === null || this._macropausaSegundos < 0) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INCOMPLETA',
        `Para publicar el plan es obligatorio definir la macropausa en segundos de la estructura ${this._estructura}.`,
      );
    }

    for (let s = 1; s <= params.cantidadSemanasPlan; s += 1) {
      const sem = this.obtenerSemana(s);
      if (!sem) {
        throw new ErrorDominioPlan(
          'PRESCRIPCION_INCOMPLETA',
          `Falta la prescripción de la Semana ${s} para la estructura ${this._estructura}.`,
        );
      }
      sem.validarParaPublicar({
        tieneRepeticiones: params.tieneRepeticiones,
        tieneTiempo: params.tieneTiempo,
        etiquetaContexto: `Estructura ${this._estructura}`,
      });
    }
  }
}
