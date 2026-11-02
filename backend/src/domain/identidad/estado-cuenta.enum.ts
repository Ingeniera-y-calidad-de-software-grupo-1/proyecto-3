/**
 * Estado administrativo de una cuenta según RN-01, RN-02 y DOC-03-DOM §1.7 / §6.
 * Se comprueba en cada operación protegida.
 */
export enum EstadoCuenta {
  ACTIVA = 'ACTIVA',
  INACTIVA = 'INACTIVA',
}
