export type CodigoErrorSesion =
  | 'DATOS_SESION_INVALIDOS'
  | 'DATOS_SERIE_INVALIDOS'
  | 'MOTIVO_INVALIDO'
  | 'PERCEPCION_INVALIDA'
  | 'PERCEPCION_SIN_SERIE_REALIZADA'
  | 'SESION_NO_ENCONTRADA'
  | 'PLAN_NO_VIGENTE_PARA_INICIAR'
  | 'PLAN_VERSION_REEMPLAZADA'
  | 'DIA_PLAN_NO_ENCONTRADO'
  | 'SESION_YA_EN_CURSO'
  | 'SESION_CERRADA_INMUTABLE'
  | 'CONFLICTO_REVISION_SESION'
  | 'FINALIZACION_SESION_INVALIDA'
  | 'ALUMNO_NO_ACTIVO_PARA_SESION'
  | 'PUNTAJE_WELLNESS_INVALIDO'
  | 'ENCUESTA_WELLNESS_INVALIDA';

export class ErrorDominioSesion extends Error {
  public readonly codigo: CodigoErrorSesion;

  constructor(codigo: CodigoErrorSesion, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominioSesion';
    this.codigo = codigo;
  }
}
