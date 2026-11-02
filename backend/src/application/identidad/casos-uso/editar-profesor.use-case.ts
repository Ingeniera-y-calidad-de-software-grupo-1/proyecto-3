import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { VistaCuentaDto, mapearCuentaAVista } from '../dto/vista-cuenta.dto';

export interface ComandoEditarProfesor {
  actorId: string;
  profesorId: string;
  nombre: string;
  correo: string;
}

/**
 * Caso de uso HU-12 (CA-12.2, CA-12.5, RN-01, RN-02):
 * Edita el nombre y el correo electrónico de un profesor existente conservando su ID, rol y estado.
 * Rechaza nombres vacíos, correos inválidos o correos ya ocupados por otra cuenta.
 */
export class EditarProfesorUseCase {
  constructor(private readonly repositorioCuenta: RepositorioCuenta) {}

  public async ejecutar(comando: ComandoEditarProfesor): Promise<VistaCuentaDto> {
    const actor = await this.repositorioCuenta.buscarPorId(comando.actorId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.ADMINISTRADOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el administrador puede editar cuentas de profesores.',
      );
    }

    const cuentaProfesor = await this.repositorioCuenta.buscarPorId(comando.profesorId);
    if (!cuentaProfesor || cuentaProfesor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'CUENTA_NO_ENCONTRADA',
        'La cuenta de profesor indicada no existe.',
      );
    }

    const nuevoCorreo = CorreoElectronico.crear(comando.correo);

    // Verificar si el correo normalizado ya pertenece a otra cuenta distinta
    const cuentaConCorreo = await this.repositorioCuenta.buscarPorCorreo(nuevoCorreo);
    if (cuentaConCorreo && cuentaConCorreo.id !== cuentaProfesor.id) {
      throw new ErrorDominioIdentidad(
        'CORREO_DUPLICADO',
        'El correo electrónico ya está registrado en otra cuenta.',
      );
    }

    cuentaProfesor.actualizarIdentidad({
      nombre: comando.nombre,
      correo: nuevoCorreo,
    });

    await this.repositorioCuenta.actualizarIdentidad(cuentaProfesor);

    return mapearCuentaAVista(cuentaProfesor);
  }
}
