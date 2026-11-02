export enum ModalidadPlan {
  INDIVIDUAL = 'INDIVIDUAL',
  CIRCUITO_SEMANAL = 'CIRCUITO_SEMANAL',
}

export function esModalidadPlanValida(valor: unknown): valor is ModalidadPlan {
  return valor === ModalidadPlan.INDIVIDUAL || valor === ModalidadPlan.CIRCUITO_SEMANAL;
}
