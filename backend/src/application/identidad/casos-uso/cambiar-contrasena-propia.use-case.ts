import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { validarContrasenaPlana } from '../../../domain/identidad/validador-contrasena';
import { ServicioHashContrasena } from '../contratos/servicio-hash-contrasena.interface';

export interface ComandoCambiarContrasenaPropia {
  cuentaAutenticadaId: string;
  contrasenaActual: string;
  nuevaContrasena: string;
}

/**
 * Caso de uso HU-01 (RN-02, CA-01.4): Cambiar la propia contraseña.
 *
 * Garantías:
 * - Verifica que la cuenta exista y esté activa.
 * - Comprueba la contraseña actual antes de permitir el cambio.
 * - Valida que la nueva contraseña cumpla los límites de RN-02 (8 a 128 caracteres).
 * - Si la actual es incorrecta o la nueva es inválida, conserva la contraseña anterior intacta.
 * - Almacena únicamente el hash seguro y no devuelve contraseñas ni hashes.
 */
export class CambiarContrasenaPropiaUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly servicioHash: ServicioHashContrasena,
  ) {}

  public async ejecutar(comando: ComandoCambiarContrasenaPropia): Promise<void> {
    if (typeof comando.contrasenaActual !== 'string' || comando.contrasenaActual.length === 0) {
      throw new ErrorDominioIdentidad(
        'CONTRASENA_ACTUAL_INCORRECTA',
        'La contraseña actual ingresada es incorrecta.',
      );
    }

    // Validar primero que la nueva contraseña cumpla 8 a 128 caracteres (RN-02)
    validarContrasenaPlana(comando.nuevaContrasena);

    const cuenta = await this.repositorioCuenta.buscarPorId(comando.cuentaAutenticadaId);
    if (!cuenta || !cuenta.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta no activa o inexistente.');
    }

    const hashActual = await this.repositorioCuenta.obtenerHashContrasena(cuenta.id);
    if (!hashActual) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Credencial no disponible.');
    }

    const coincideActual = await this.servicioHash.verificar(comando.contrasenaActual, hashActual);
    if (!coincideActual) {
      throw new ErrorDominioIdentidad(
        'CONTRASENA_ACTUAL_INCORRECTA',
        'La contraseña actual ingresada es incorrecta.',
      );
    }

    const nuevoHash = await this.servicioHash.generarHash(comando.nuevaContrasena);
    await this.repositorioCuenta.actualizarHashContrasena(cuenta.id, nuevoHash);
  }
}
