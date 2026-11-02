/**
 * Utilidades puras de normalización de texto para nombres y grupos musculares del catálogo (MR-04, MCA-03.2).
 */
export function recortarYColapsarEspacios(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ');
}

/**
 * Normaliza un texto a minúsculas sin acentos/diacríticos y con espacios internos colapsados,
 * para búsquedas parciales y filtros insensibles a mayúsculas y tildes (MCA-03.2).
 */
export function normalizarTextoParaBusqueda(texto: string): string {
  return recortarYColapsarEspacios(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
