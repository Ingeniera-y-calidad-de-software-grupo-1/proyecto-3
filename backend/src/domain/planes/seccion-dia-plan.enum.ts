export enum SeccionDiaPlan {
  PRINCIPAL = 'PRINCIPAL',
  CALENTAMIENTO = 'CALENTAMIENTO',
}

export function esSeccionDiaPlanValida(valor: unknown): valor is SeccionDiaPlan {
  return valor === SeccionDiaPlan.PRINCIPAL || valor === SeccionDiaPlan.CALENTAMIENTO;
}
