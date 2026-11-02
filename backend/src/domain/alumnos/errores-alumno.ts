export type CodigoErrorAlumno =
  | 'ALUMNO_NO_ENCONTRADO'
  | 'PROFESOR_RESPONSABLE_INVALIDO'
  | 'REASIGNACION_MISMO_PROFESOR'
  | 'DESTINO_REASIGNACION_INVALIDO'
  | 'ALUMNO_CON_RESPONSABLE_ASIGNADO';

export class ErrorDominioAlumno extends Error {
  public readonly codigo: CodigoErrorAlumno;

  constructor(codigo: CodigoErrorAlumno, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominioAlumno';
    this.codigo = codigo;
    Object.setPrototypeOf(this, ErrorDominioAlumno.prototype);
  }
}
