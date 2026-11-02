export const REPOSITORIO_SESION_AUTENTICACION = Symbol('REPOSITORIO_SESION_AUTENTICACION');

export interface DatosSesionAutenticacion {
  id: string;
  cuentaId: string;
  tokenCsrf: string;
  creadaEn: Date;
  expiraEn: Date;
}

/**
 * Contrato para la persistencia de sesiones de autenticación del servidor (DOC-03-DOM §1.7 / §9.1).
 */
export interface RepositorioSesionAutenticacion {
  guardar(sesion: DatosSesionAutenticacion): Promise<void>;
  buscarPorId(sesionId: string): Promise<DatosSesionAutenticacion | null>;
  eliminarPorId(sesionId: string): Promise<void>;
  eliminarPorCuentaId(cuentaId: string): Promise<void>;
}
