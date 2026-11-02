export const RELOJ_SISTEMA = Symbol('RELOJ_SISTEMA');

/**
 * Contrato para obtener el instante actual del servidor de forma desacoplada (DOC-03-DOM §9.1).
 */
export interface RelojSistema {
  ahora(): Date;
}
