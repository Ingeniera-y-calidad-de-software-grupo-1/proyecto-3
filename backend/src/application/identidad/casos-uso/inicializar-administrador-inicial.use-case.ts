import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { validarContrasenaPlana } from '../../../domain/identidad/validador-contrasena';
import { GeneradorIdentidad } from '../contratos/generador-identidad.interface';
import { ServicioHashContrasena } from '../contratos/servicio-hash-contrasena.interface';
import { VistaCuentaDto, mapearCuentaAVista } from '../dto/vista-cuenta.dto';

export interface ComandoInicializarAdministradorInicial {
  nombre: string;
  correo: string;
  contrasena: string;
}

export type ResultadoInicializarAdministrador =
  | { estado: 'CREADO'; cuenta: VistaCuentaDto }
  | { estado: 'YA_EXISTIA_SIN_CAMBIOS'; cuenta: VistaCuentaDto };

/**
 * Caso de uso explícito e idempotente para inicializar el administrador único del gimnasio (RN-02, CA-12.5).
 *
 * Garantías:
 * - Si ya existe una cuenta administradora inicial, no altera su contraseña, correo ni estado,
 *   ni crea administradores adicionales.
 * - Si el correo indicado pertenece a otra cuenta existente (ej. profesor o alumno),
 *   nunca eleva su rol a administrador y rechaza con CORREO_DUPLICADO.
 */
export class InicializarAdministradorInicialUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly servicioHash: ServicioHashContrasena,
    private readonly generadorIdentidad: GeneradorIdentidad,
  ) {}

  public async ejecutar(
    comando: ComandoInicializarAdministradorInicial,
  ): Promise<ResultadoInicializarAdministrador> {
    // 1. Validar formato de los datos de configuración antes de operar
    const nombreValido = Cuenta.validarYRecortarNombre(comando.nombre);
    const correoValido = CorreoElectronico.crear(comando.correo);
    validarContrasenaPlana(comando.contrasena);

    // 2. Comprobar si ya existe la cuenta administradora inicial (idempotencia estricta)
    const adminExistente = await this.repositorioCuenta.buscarAdministradorInicial();
    if (adminExistente) {
      return {
        estado: 'YA_EXISTIA_SIN_CAMBIOS',
        cuenta: mapearCuentaAVista(adminExistente),
      };
    }

    // 3. Comprobar que el correo no pertenezca a una cuenta común existente (nunca elevar rol)
    const cuentaConMismoCorreo = await this.repositorioCuenta.buscarPorCorreo(correoValido);
    if (cuentaConMismoCorreo) {
      throw new ErrorDominioIdentidad(
        'CORREO_DUPLICADO',
        'El correo configurado ya pertenece a una cuenta existente y no puede elevarse a administrador.',
      );
    }

    // 4. Crear agregado Cuenta administradora inicial y persistir con hash seguro
    const nuevaCuenta = Cuenta.crearAdministradorInicial({
      id: this.generadorIdentidad.generarUuid(),
      nombre: nombreValido,
      correo: correoValido,
    });

    const hash = await this.servicioHash.generarHash(comando.contrasena);
    await this.repositorioCuenta.guardarNuevaConCredencial(nuevaCuenta, hash);

    return {
      estado: 'CREADO',
      cuenta: mapearCuentaAVista(nuevaCuenta),
    };
  }
}
