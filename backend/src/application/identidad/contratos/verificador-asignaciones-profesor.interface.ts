export const VERIFICADOR_ASIGNACIONES_PROFESOR = Symbol('VERIFICADOR_ASIGNACIONES_PROFESOR');

export type ResultadoVerificacionAsignaciones =
  | { estado: 'INTEGRACION_ALUMNOS_PENDIENTE' }
  | { estado: 'DISPONIBLE'; cantidadAlumnosAsignados: number };

/**
 * Contrato de política para comprobar si un profesor tiene alumnos asignados (activos o inactivos)
 * antes de desactivarlo (RN-03, CA-12.3, CA-12.4, DOC-03-DOM §4.3).
 *
 * Mientras el módulo de alumnos (HU-02 / HU-13) no esté integrado, la implementación
 * devuelve explícitamente 'INTEGRACION_ALUMNOS_PENDIENTE' para no inventar una consulta
 * que retorne siempre cero.
 */
export interface VerificadorAsignacionesProfesor {
  verificarAsignacionesDeProfesor(profesorId: string): Promise<ResultadoVerificacionAsignaciones>;
}
