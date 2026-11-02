/**
 * Errores de negocio del dominio de Identidad y Acceso.
 * Independiente de códigos de estado HTTP o frameworks.
 */
export type CodigoErrorIdentidad =
  | 'NOMBRE_CUENTA_INVALIDO'
  | 'CORREO_INVALIDO'
  | 'CONTRASENA_INVALIDA'
  | 'ROL_CUENTA_INVALIDO'
  | 'ADMINISTRADOR_INICIAL_PROTEGIDO'
  | 'CORREO_DUPLICADO'
  | 'CREDENCIALES_INVALIDAS'
  | 'CUENTA_NO_ENCONTRADA'
  | 'NO_AUTORIZADO'
  | 'ACCESO_PROHIBIDO'
  | 'CONTRASENA_ACTUAL_INCORRECTA'
  | 'DESACTIVACION_PROFESOR_CON_ALUMNOS';

export class ErrorDominioIdentidad extends Error {
  public readonly codigo: CodigoErrorIdentidad;

  constructor(codigo: CodigoErrorIdentidad, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominioIdentidad';
    this.codigo = codigo;
    Object.setPrototypeOf(this, ErrorDominioIdentidad.prototype);
  }
}
