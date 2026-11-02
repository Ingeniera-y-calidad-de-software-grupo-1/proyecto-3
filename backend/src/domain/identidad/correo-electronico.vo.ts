import { ErrorDominioIdentidad } from './errores-identidad';

/**
 * Objeto de valor CorreoElectronico según RN-02 y DOC-03-DOM §5.
 * Recorta espacios, normaliza a minúsculas y valida formato.
 * Inmutable y comparado por su valor normalizado.
 */
export class CorreoElectronico {
  private static readonly MAX_LONGITUD = 254;
  // Formato estándar: parte local sin espacios/@ + @ + dominio con al menos un punto y TLD válido
  private static readonly REGEX_CORREO =
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

  private readonly valorInterno: string;

  private constructor(valorNormalizado: string) {
    this.valorInterno = valorNormalizado;
  }

  public static crear(valorCrudo: string): CorreoElectronico {
    if (typeof valorCrudo !== 'string') {
      throw new ErrorDominioIdentidad(
        'CORREO_INVALIDO',
        'El correo electrónico es obligatorio y debe ser un texto válido.',
      );
    }

    const normalizado = valorCrudo.trim().toLowerCase();

    if (
      normalizado.length === 0 ||
      normalizado.length > CorreoElectronico.MAX_LONGITUD ||
      normalizado.includes('..') ||
      !CorreoElectronico.REGEX_CORREO.test(normalizado)
    ) {
      throw new ErrorDominioIdentidad(
        'CORREO_INVALIDO',
        'El formato del correo electrónico no es válido.',
      );
    }

    return new CorreoElectronico(normalizado);
  }

  public get valor(): string {
    return this.valorInterno;
  }

  public esIgualA(otro: CorreoElectronico): boolean {
    if (!(otro instanceof CorreoElectronico)) {
      return false;
    }
    return this.valorInterno === otro.valorInterno;
  }

  public toString(): string {
    return this.valorInterno;
  }
}
