import { EstadoCuenta } from '../identidad/estado-cuenta.enum';
import { Alumno } from './alumno.entity';
import { RegistroReasignacion } from './registro-reasignacion.entity';

export const REPOSITORIO_ALUMNO = Symbol('REPOSITORIO_ALUMNO');

export interface VistaAlumnoProfesor {
  id: string;
  cuentaId: string;
  nombre: string;
  correo: string;
  estado: EstadoCuenta;
  profesorResponsableId: string;
}

export interface VistaAlumnoAdministrativa {
  id: string;
  cuentaId: string;
  nombre: string;
  correo: string;
  estado: EstadoCuenta;
  profesorResponsable: {
    id: string;
    nombre: string;
    correo: string;
    estado: EstadoCuenta;
  };
}

export interface VistaRegistroReasignacion {
  id: string;
  alumnoId: string;
  alumnoNombre: string;
  profesorOrigenId: string;
  profesorOrigenNombre: string;
  profesorDestinoId: string;
  profesorDestinoNombre: string;
  administradorId: string;
  administradorNombre: string;
  instante: string;
}

/**
 * Contrato de persistencia del agregado Alumno y sus consultas (DOC-03-DOM §9.1 / §10).
 * No filtra QueryBuilder ni entidades ORM hacia el dominio.
 */
export interface RepositorioAlumno {
  buscarPorId(alumnoId: string): Promise<Alumno | null>;
  buscarPorCuentaId(cuentaId: string): Promise<Alumno | null>;
  obtenerVistaProfesorPorId(alumnoId: string): Promise<VistaAlumnoProfesor | null>;
  listarPorProfesorResponsable(profesorId: string): Promise<VistaAlumnoProfesor[]>;
  listarParaAdministracion(): Promise<VistaAlumnoAdministrativa[]>;
  contarPorProfesorResponsable(profesorId: string): Promise<number>;
  guardarNuevo(alumno: Alumno): Promise<void>;
  guardarReasignacion(alumno: Alumno, registro: RegistroReasignacion): Promise<void>;
  listarHistorialReasignaciones(filtro?: {
    alumnoId?: string;
    limite?: number;
  }): Promise<VistaRegistroReasignacion[]>;
}
