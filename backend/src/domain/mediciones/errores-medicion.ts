export type CodigoErrorMedicion =
  | 'PESO_INVALIDO'
  | 'FECHA_INVALIDA'
  | 'MEDICION_DUPLICADA'
  | 'MEDICION_NO_ENCONTRADA'
  | 'PERMISO_DENEGADO'
  | 'ALUMNO_NO_ACTIVO_PARA_MEDICION'
  | 'DATOS_MEDICION_INVALIDOS';

export class ErrorDominioMedicion extends Error {
  public readonly codigo: CodigoErrorMedicion;

  constructor(codigo: CodigoErrorMedicion, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominioMedicion';
    this.codigo = codigo;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
