import { ErrorDominioMedicion } from './errores-medicion';

/**
 * Objeto de valor PesoCorporalKg según MR-15, DOC-02-HU §CA-08.1 / §CA-08.2 y DOC-03-DOM §1.6 / §5.
 *
 * Invariantes:
 * - Número decimal finito > 0.
 * - Hasta 2 decimales exactos (rechaza más de dos decimales sin redondear, p. ej. 75.125).
 * - Cota técnica de almacenamiento (<= 999.99 kg): decisión técnica de persistencia basada en la definición
 *   de columna MySQL `decimal(5,2)` de la tabla `mediciones_corporales` para prevenir desbordamientos numéricos;
 *   no representa una regla original del negocio ni un límite funcional del dominio.
 * - Rechaza cero, valores negativos, no numéricos, NaN o infinitos.
 * - Peso corporal en kilogramos del alumno; tipo conceptualmente distinto de CargaKg externa.
 */
export class PesoCorporalKg {
  public readonly valor: number;
  public readonly centesimas: number;

  private constructor(valor: number, centesimas: number) {
    this.valor = valor;
    this.centesimas = centesimas;
  }

  public static crear(entrada: unknown): PesoCorporalKg {
    if (typeof entrada !== 'number' || !Number.isFinite(entrada)) {
      throw new ErrorDominioMedicion(
        'PESO_INVALIDO',
        'El peso corporal debe ser un número positivo finito.',
      );
    }

    if (entrada <= 0) {
      throw new ErrorDominioMedicion(
        'PESO_INVALIDO',
        'El peso corporal debe ser estrictamente mayor a cero.',
      );
    }

    if (entrada > 999.99) {
      throw new ErrorDominioMedicion(
        'PESO_INVALIDO',
        'El peso corporal supera el límite máximo permitido de 999.99 kg.',
      );
    }

    const texto = String(entrada);
    if (/[eE]/.test(texto)) {
      throw new ErrorDominioMedicion(
        'PESO_INVALIDO',
        'El peso corporal admite como máximo dos decimales sin redondeo.',
      );
    }

    const partes = texto.split('.');
    if (partes.length === 2 && partes[1].length > 2) {
      throw new ErrorDominioMedicion(
        'PESO_INVALIDO',
        'El peso corporal admite como máximo dos decimales sin redondeo.',
      );
    }

    const centesimas = Math.round(entrada * 100);
    const valorNormalizado = centesimas / 100;
    return new PesoCorporalKg(valorNormalizado, centesimas);
  }

  public toFixed(decimales: number = 2): string {
    return this.valor.toFixed(decimales);
  }

  public toString(): string {
    return `${this.toFixed(2)} kg`;
  }
}
