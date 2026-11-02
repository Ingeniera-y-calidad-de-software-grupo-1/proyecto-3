export type CodigoErrorCatalogo =
  | 'DATOS_EJERCICIO_INVALIDOS'
  | 'COMBINACION_CARGA_INVALIDA'
  | 'VIDEO_URL_INVALIDA'
  | 'EJERCICIO_NO_ENCONTRADO'
  | 'EJERCICIO_CARACTERISTICAS_CONGELADAS'
  | 'EJERCICIO_YA_INACTIVO';

export class ErrorDominioCatalogo extends Error {
  public readonly codigo: CodigoErrorCatalogo;

  constructor(codigo: CodigoErrorCatalogo, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominioCatalogo';
    this.codigo = codigo;
  }
}
