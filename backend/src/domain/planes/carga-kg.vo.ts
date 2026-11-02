import { ErrorDominioPlan } from './errores-plan';

/**
 * Objeto de valor CargaKg según MR-08 y DOC-03-DOM §1.6 / §5.
 *
 * Invariantes:
 * - Número decimal finito >= 0.
 * - Hasta 2 decimales exactos (rechaza más de 2 decimales sin redondear, p. ej. 12.125).
 * - Distingue 0 kg (meta válida sin carga adicional) de null (ausencia de carga prescrita).
 */
export class CargaKg {
  public readonly valor: number;
  public readonly centesimas: number;

  private constructor(valor: number, centesimas: number) {
    this.valor = valor;
    this.centesimas = centesimas;
  }

  public static crear(entrada: unknown): CargaKg {
    if (typeof entrada !== 'number' || !Number.isFinite(entrada)) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La carga objetivo debe ser un número finito mayor o igual a cero.',
      );
    }

    if (entrada < 0) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La carga objetivo no puede ser negativa.',
      );
    }

    if (entrada > 9999.99) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La carga objetivo supera el límite máximo permitido.',
      );
    }

    const texto = String(entrada);
    if (/[eE]/.test(texto)) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La carga objetivo admite como máximo dos decimales sin redondeo.',
      );
    }

    const partes = texto.split('.');
    if (partes.length === 2 && partes[1].length > 2) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La carga objetivo admite como máximo dos decimales sin redondeo.',
      );
    }

    const centesimas = Math.round(entrada * 100);
    const valorNormalizado = centesimas / 100;
    return new CargaKg(valorNormalizado, centesimas);
  }

  public static desdeEntradaOpcional(entrada: unknown): CargaKg | null {
    if (entrada === null || entrada === undefined || entrada === '') {
      return null;
    }
    return CargaKg.crear(entrada);
  }

  public static cero(): CargaKg {
    return new CargaKg(0, 0);
  }

  public get enCentesimas(): number {
    return this.centesimas;
  }

  public formatear(): string {
    return `${this.valor} kg`;
  }

  public esCero(): boolean {
    return this.centesimas === 0;
  }

  public esPositiva(): boolean {
    return this.centesimas > 0;
  }

  public esIgualA(otra: CargaKg | null): boolean {
    if (!otra) {
      return false;
    }
    return this.centesimas === otra.centesimas;
  }
}
