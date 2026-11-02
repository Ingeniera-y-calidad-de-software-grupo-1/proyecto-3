export const SERVICIO_HASH_CONTRASENA = Symbol('SERVICIO_HASH_CONTRASENA');

/**
 * Contrato de aplicación para el servicio de hashing seguro de contraseñas (DOC-03-DOM §9.1).
 * Implementado en la capa de infraestructura.
 */
export interface ServicioHashContrasena {
  generarHash(contrasenaPlana: string): Promise<string>;
  verificar(contrasenaPlana: string, hashAlmacenado: string): Promise<boolean>;
}
