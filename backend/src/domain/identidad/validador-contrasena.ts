import { ErrorDominioIdentidad } from './errores-identidad';

/**
 * Validación centralizada de contraseñas en texto plano según RN-02 (8 a 128 caracteres).
 * No recorta espacios silenciosamente para respetar la entrada exacta del usuario,
 * y rechaza valores vacíos o compuestos únicamente por espacios en blanco.
 */
export function validarContrasenaPlana(contrasena: string): void {
  if (typeof contrasena !== 'string') {
    throw new ErrorDominioIdentidad(
      'CONTRASENA_INVALIDA',
      'La contraseña debe tener entre 8 y 128 caracteres.',
    );
  }

  if (contrasena.length < 8 || contrasena.length > 128 || contrasena.trim().length === 0) {
    throw new ErrorDominioIdentidad(
      'CONTRASENA_INVALIDA',
      'La contraseña debe tener entre 8 y 128 caracteres.',
    );
  }
}
