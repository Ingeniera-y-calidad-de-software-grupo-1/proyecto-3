import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { VistaCuentaDto, mapearCuentaAVista } from '../dto/vista-cuenta.dto';

/**
 * Caso de uso HU-12 (CA-12.2, CA-12.5, RN-01):
 * Lista las cuentas de profesores mostrando su identidad y estado, sin contraseñas ni hashes.
 * Acceso exclusivo del administrador activo.
 */
export class ListarProfesoresUseCase {
  constructor(private readonly repositorioCuenta: RepositorioCuenta) {}

  public async ejecutar(actorId: string): Promise<VistaCuentaDto[]> {
    const actor = await this.repositorioCuenta.buscarPorId(actorId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.ADMINISTRADOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el administrador puede consultar el listado de profesores.',
      );
    }

    const profesores = await this.repositorioCuenta.listarProfesores();
    return profesores.map(mapearCuentaAVista);
  }
}
