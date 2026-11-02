import { ErrorDominioSesion } from './errores-sesion';

/**
 * Objeto de valor Motivo según MR-12, MR-13 y DOC-03-DOM §1.7 / §5.
 * Texto recortado obligatorio de 1 a 500 caracteres que justifica la omisión
 * de una serie o la cancelación de una sesión de entrenamiento.
 */
export class Motivo {
  public readonly valor: string;

  private constructor(valor: string) {
    this.valor = valor;
  }

  public static crear(entrada: unknown, contexto = 'El motivo'): Motivo {
    if (typeof entrada !== 'string') {
      throw new ErrorDominioSesion(
        'MOTIVO_INVALIDO',
        `${contexto} es obligatorio y debe tener entre 1 y 500 caracteres.`,
      );
    }

    const limpio = entrada.trim();
    if (limpio.length < 1 || limpio.length > 500) {
      throw new ErrorDominioSesion(
        'MOTIVO_INVALIDO',
        `${contexto} es obligatorio y debe tener entre 1 y 500 caracteres tras recortar espacios.`,
      );
    }

    return new Motivo(limpio);
  }

  public esIgualA(otro: Motivo | null): boolean {
    if (!otro) {
      return false;
    }
    return this.valor === otro.valor;
  }
}
