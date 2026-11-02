export const GENERADOR_IDENTIDAD = Symbol('GENERADOR_IDENTIDAD');

/**
 * Contrato para generar identificadores únicos y tokens criptográficos de sesión/CSRF.
 */
export interface GeneradorIdentidad {
  generarUuid(): string;
  generarTokenSeguro(bytes?: number): string;
}
