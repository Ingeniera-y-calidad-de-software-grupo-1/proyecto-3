import { RepositorioSesionAutenticacion } from '../contratos/repositorio-sesion-autenticacion.interface';

/**
 * Caso de uso HU-01 (CA-01.5): Cerrar sesión invalidando la credencial en persistencia.
 */
export class CerrarSesionUseCase {
  constructor(private readonly repositorioSesion: RepositorioSesionAutenticacion) {}

  public async ejecutar(sesionId?: string): Promise<void> {
    if (!sesionId || typeof sesionId !== 'string' || sesionId.trim().length === 0) {
      return;
    }
    await this.repositorioSesion.eliminarPorId(sesionId);
  }
}
