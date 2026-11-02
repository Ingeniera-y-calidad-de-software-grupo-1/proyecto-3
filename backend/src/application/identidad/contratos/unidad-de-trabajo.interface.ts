import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { RepositorioEjercicio } from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RepositorioMedicion } from '../../../domain/mediciones/repositorio-medicion.interface';
import { RepositorioPlan } from '../../../domain/planes/repositorio-plan.interface';
import { RepositorioSesionEntrenamiento } from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { RepositorioSesionAutenticacion } from './repositorio-sesion-autenticacion.interface';

export const UNIDAD_DE_TRABAJO = Symbol('UNIDAD_DE_TRABAJO');

export interface ContextoTransaccional {
  readonly repositorioCuenta: RepositorioCuenta;
  readonly repositorioAlumno: RepositorioAlumno;
  readonly repositorioSesion: RepositorioSesionAutenticacion;
  readonly repositorioEjercicio: RepositorioEjercicio;
  readonly repositorioPlan: RepositorioPlan;
  readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento;
  readonly repositorioMedicion: RepositorioMedicion;
  /**
   * Adquiere bloqueo pesimista de escritura (`SELECT ... FOR UPDATE`) sobre las cuentas
   * indicadas en orden lexicográfico estable de ID para serializar creación/asignación de alumnos,
   * reasignaciones y desactivación de profesores (MR-17, MR-18, DOC-03-DOM §9).
   */
  bloquearCuentasEnOrden(cuentaIds: string[]): Promise<void>;
  /**
   * Adquiere bloqueo pesimista de escritura (`SELECT ... FOR UPDATE`) sobre el registro del alumno.
   */
  bloquearAlumno(alumnoId: string): Promise<void>;
  /**
   * Adquiere bloqueo pesimista de escritura (`SELECT ... FOR UPDATE`) sobre los ejercicios
   * indicados en orden lexicográfico estable de ID para coordinar edición/desactivación del catálogo
   * con la publicación de planes (MR-05, MR-17, DOC-03-DOM §9).
   */
  bloquearEjerciciosEnOrden(ejercicioIds: string[]): Promise<void>;
  /**
   * Adquiere bloqueo pesimista de escritura (`SELECT ... FOR UPDATE`) sobre el registro de un plan.
   */
  bloquearPlan(planId: string): Promise<void>;
  /**
   * Adquiere bloqueo pesimista de escritura (`SELECT ... FOR UPDATE`) sobre el registro de una sesión de entrenamiento.
   */
  bloquearSesionEntrenamiento(sesionId: string): Promise<void>;
}

/**
 * Contrato de Unidad de Trabajo para ejecutar operaciones compuestas en una única transacción atómica (DOC-03-DOM §9.1).
 */
export interface UnidadDeTrabajo {
  ejecutarEnTransaccion<T>(operacion: (ctx: ContextoTransaccional) => Promise<T>): Promise<T>;
}
