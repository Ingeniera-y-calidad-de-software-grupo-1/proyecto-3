import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { GeneradorIdentidad } from '../contratos/generador-identidad.interface';
import { RelojSistema } from '../contratos/reloj-sistema.interface';
import {
  DatosSesionAutenticacion,
  RepositorioSesionAutenticacion,
} from '../contratos/repositorio-sesion-autenticacion.interface';
import { ServicioHashContrasena } from '../contratos/servicio-hash-contrasena.interface';
import { VistaCuentaDto, mapearCuentaAVista } from '../dto/vista-cuenta.dto';

export interface ComandoIniciarSesion {
  correo: string;
  contrasena: string;
  sesionPreviaId?: string;
}

export interface ResultadoIniciarSesion {
  cuenta: VistaCuentaDto;
  sesion: DatosSesionAutenticacion;
}

/**
 * Caso de uso HU-01 (CA-01.1, CA-01.2): Iniciar sesión con correo y contraseña.
 *
 * Garantías:
 * - Mensaje genérico idéntico ante correo inválido, cuenta inexistente, cuenta inactiva o contraseña incorrecta.
 * - Regenera la sesión autenticada eliminando cualquier sesión previa enviada por el cliente.
 * - Caducidad absoluta de 8 horas desde la creación según DOC-02-HU §5 y DOC-03-DOM §9.1.
 */
export class IniciarSesionUseCase {
  public static readonly DURACION_SESION_MS = 8 * 60 * 60 * 1000; // 8 horas exactas
  public static readonly MENSAJE_CREDENCIALES_INVALIDAS =
    'Correo electrónico o contraseña inválidos.';

  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioSesion: RepositorioSesionAutenticacion,
    private readonly servicioHash: ServicioHashContrasena,
    private readonly generadorIdentidad: GeneradorIdentidad,
    private readonly reloj: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoIniciarSesion): Promise<ResultadoIniciarSesion> {
    if (
      typeof comando.correo !== 'string' ||
      typeof comando.contrasena !== 'string' ||
      comando.correo.trim().length === 0 ||
      comando.contrasena.length === 0
    ) {
      throw new ErrorDominioIdentidad(
        'CREDENCIALES_INVALIDAS',
        IniciarSesionUseCase.MENSAJE_CREDENCIALES_INVALIDAS,
      );
    }

    let correoNormalizado: CorreoElectronico;
    try {
      correoNormalizado = CorreoElectronico.crear(comando.correo);
    } catch {
      throw new ErrorDominioIdentidad(
        'CREDENCIALES_INVALIDAS',
        IniciarSesionUseCase.MENSAJE_CREDENCIALES_INVALIDAS,
      );
    }

    const cuenta = await this.repositorioCuenta.buscarPorCorreo(correoNormalizado);
    if (!cuenta) {
      throw new ErrorDominioIdentidad(
        'CREDENCIALES_INVALIDAS',
        IniciarSesionUseCase.MENSAJE_CREDENCIALES_INVALIDAS,
      );
    }

    const hashAlmacenado = await this.repositorioCuenta.obtenerHashContrasena(cuenta.id);
    if (!hashAlmacenado) {
      throw new ErrorDominioIdentidad(
        'CREDENCIALES_INVALIDAS',
        IniciarSesionUseCase.MENSAJE_CREDENCIALES_INVALIDAS,
      );
    }

    const coincide = await this.servicioHash.verificar(comando.contrasena, hashAlmacenado);
    if (!coincide || !cuenta.estaActiva()) {
      throw new ErrorDominioIdentidad(
        'CREDENCIALES_INVALIDAS',
        IniciarSesionUseCase.MENSAJE_CREDENCIALES_INVALIDAS,
      );
    }

    // Regenerar sesión: si había una sesión previa en el navegador, invalidarla antes de crear la nueva
    if (comando.sesionPreviaId) {
      await this.repositorioSesion.eliminarPorId(comando.sesionPreviaId);
    }

    const ahora = this.reloj.ahora();
    const expiraEn = new Date(ahora.getTime() + IniciarSesionUseCase.DURACION_SESION_MS);

    const nuevaSesion: DatosSesionAutenticacion = {
      id: this.generadorIdentidad.generarTokenSeguro(32),
      cuentaId: cuenta.id,
      tokenCsrf: this.generadorIdentidad.generarTokenSeguro(24),
      creadaEn: ahora,
      expiraEn,
    };

    await this.repositorioSesion.guardar(nuevaSesion);

    return {
      cuenta: mapearCuentaAVista(cuenta),
      sesion: nuevaSesion,
    };
  }
}
