import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RelojSistema } from '../contratos/reloj-sistema.interface';
import { RepositorioSesionAutenticacion } from '../contratos/repositorio-sesion-autenticacion.interface';
import { VistaCuentaDto, mapearCuentaAVista } from '../dto/vista-cuenta.dto';

export interface SesionAutenticadaActiva {
  cuenta: VistaCuentaDto;
  sesionId: string;
  tokenCsrf: string;
}

/**
 * Caso de uso HU-01 (RN-01, CA-01.1, CA-01.3, CA-01.5, CA-12.3):
 * Valida la sesión en servidor comprobando:
 * 1. Existencia de la sesión en MySQL.
 * 2. Vigencia temporal (no expirada según reloj del servidor).
 * 3. Existencia y estado ACTIVA de la cuenta asociada en el servidor.
 *
 * Si la sesión expiró o la cuenta fue desactivada, elimina la sesión y rechaza el acceso.
 */
export class ObtenerSesionActualUseCase {
  constructor(
    private readonly repositorioSesion: RepositorioSesionAutenticacion,
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly reloj: RelojSistema,
  ) {}

  public async ejecutar(sesionId?: string): Promise<SesionAutenticadaActiva> {
    if (!sesionId || typeof sesionId !== 'string' || sesionId.trim().length === 0) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Sesión no autenticada.');
    }

    const sesion = await this.repositorioSesion.buscarPorId(sesionId);
    if (!sesion) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'La sesión no existe o ha finalizado.');
    }

    const ahora = this.reloj.ahora();
    if (ahora.getTime() >= sesion.expiraEn.getTime()) {
      await this.repositorioSesion.eliminarPorId(sesion.id);
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'La sesión ha expirado.');
    }

    const cuenta = await this.repositorioCuenta.buscarPorId(sesion.cuentaId);
    if (!cuenta || !cuenta.estaActiva()) {
      await this.repositorioSesion.eliminarPorId(sesion.id);
      throw new ErrorDominioIdentidad(
        'NO_AUTORIZADO',
        'La cuenta asociada a la sesión no se encuentra activa.',
      );
    }

    return {
      cuenta: mapearCuentaAVista(cuenta),
      sesionId: sesion.id,
      tokenCsrf: sesion.tokenCsrf,
    };
  }
}
