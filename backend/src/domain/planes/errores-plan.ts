export type CodigoErrorPlan =
  | 'DATOS_PLAN_INVALIDOS'
  | 'MODALIDAD_PLAN_INVALIDA'
  | 'PRESCRIPCION_INVALIDA'
  | 'PRESCRIPCION_INCOMPLETA'
  | 'ESTRUCTURA_PLAN_INVALIDA'
  | 'FECHA_VIGENCIA_INVALIDA'
  | 'PLAN_NO_ENCONTRADO'
  | 'CONFLICTO_REVISION_PLAN'
  | 'PLAN_PUBLICADO_INMUTABLE'
  | 'PLAN_VERSION_DESACTUALIZADA'
  | 'PLAN_VENCIDO_NO_MODIFICABLE'
  | 'BORRADOR_NO_DESCARTABLE'
  | 'VIGENCIA_SUPERPUESTA'
  | 'EJERCICIO_INACTIVO_EN_PLAN'
  | 'PRESCRIPCION_INCOMPATIBLE_CON_CATALOGO'
  | 'ALUMNO_NO_ACTIVO_PARA_PLAN';

export class ErrorDominioPlan extends Error {
  public readonly codigo: CodigoErrorPlan;

  constructor(codigo: CodigoErrorPlan, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorDominioPlan';
    this.codigo = codigo;
  }
}
