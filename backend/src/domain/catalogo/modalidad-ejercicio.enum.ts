/**
 * Modalidad de prescripción admitida por un ejercicio del catálogo (MR-04, DOC-03-DOM §1.4 / §5).
 */
export enum ModalidadEjercicio {
  REPETICIONES = 'REPETICIONES',
  TIEMPO = 'TIEMPO',
}

export function esModalidadEjercicioValida(valor: unknown): valor is ModalidadEjercicio {
  return valor === ModalidadEjercicio.REPETICIONES || valor === ModalidadEjercicio.TIEMPO;
}
