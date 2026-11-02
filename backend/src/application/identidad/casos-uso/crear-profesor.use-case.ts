import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { validarContrasenaPlana } from '../../../domain/identidad/validador-contrasena';
import { GeneradorIdentidad } from '../contratos/generador-identidad.interface';
import { ServicioHashContrasena } from '../contratos/servicio-hash-contrasena.interface';
import { VistaCuentaDto, mapearCuentaAVista } from '../dto/vista-cuenta.dto';

export interface ComandoCrearProfesor {
  actorId: string;
  nombre: string;
  correo: string;
  contrasenaInicial: string;
}

/**
 * Caso de uso HU-12 (CA-12.1, CA-12.5, RN-01, RN-02):
 * El administrador activo crea una cuenta de profesor con rol fijo PROFESOR y contraseña protegida.
 */
export class CrearProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly servicioHash: ServicioHashContrasena,
    private readonly generadorIdentidad: GeneradorIdentidad,
  ) {}

  public async ejecutar(comando: ComandoCrearProfesor): Promise<VistaCuentaDto> {
    await this.verificarActorAdministradorActivo(comando.actorId);

    const nombreValido = Cuenta.validarYRecortarNombre(comando.nombre);
    const correoValido = CorreoElectronico.crear(comando.correo);
    validarContrasenaPlana(comando.contrasenaInicial);

    const existente = await this.repositorioCuenta.buscarPorCorreo(correoValido);
    if (existente) {
      throw new ErrorDominioIdentidad(
        'CORREO_DUPLICADO',
        'El correo electrónico ya está registrado en otra cuenta.',
      );
    }

    const nuevoProfesor = Cuenta.crearProfesor({
      id: this.generadorIdentidad.generarUuid(),
      nombre: nombreValido,
      correo: correoValido,
    });

    const hash = await this.servicioHash.generarHash(comando.contrasenaInicial);
    await this.repositorioCuenta.guardarNuevaConCredencial(nuevoProfesor, hash);

    return mapearCuentaAVista(nuevoProfesor);
  }

  private async verificarActorAdministradorActivo(actorId: string): Promise<void> {
    const actor = await this.repositorioCuenta.buscarPorId(actorId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.ADMINISTRADOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el administrador puede gestionar las cuentas de profesores.',
      );
    }
  }
}
