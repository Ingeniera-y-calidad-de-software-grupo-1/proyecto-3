import { ErrorDominioAlumno } from './errores-alumno';
import { RegistroReasignacion } from './registro-reasignacion.entity';

export interface ReconstruirAlumnoProps {
  id: string;
  cuentaId: string;
  profesorResponsableId: string;
}

/**
 * Agregado raíz Alumno según MR-03, MR-18 y DOC-03-DOM §1.3 / §4 / §4.3.
 *
 * Responsabilidades:
 * - Referencia su identidad digital (`cuentaId`) sin duplicar nombre, correo, rol ni estado de Cuenta.
 * - Mantiene exactamente un `profesorResponsableId` en todo momento (incluso si la cuenta del alumno está inactiva).
 * - Valida que una reasignación (`reasignar()`) cambie a un profesor destino diferente y produce
 *   un `RegistroReasignacion` inmutable sin cargar el historial completo en memoria.
 */
export class Alumno {
  private readonly idInterno: string;
  private readonly cuentaIdInterno: string;
  private profesorResponsableIdInterno: string;

  private constructor(props: ReconstruirAlumnoProps) {
    this.idInterno = props.id;
    this.cuentaIdInterno = props.cuentaId;
    this.profesorResponsableIdInterno = props.profesorResponsableId;
  }

  private static validarIdentificadores(props: ReconstruirAlumnoProps): void {
    if (!props.id || typeof props.id !== 'string' || props.id.trim().length === 0) {
      throw new ErrorDominioAlumno(
        'ALUMNO_NO_ENCONTRADO',
        'El identificador del alumno es obligatorio.',
      );
    }
    if (
      !props.cuentaId ||
      typeof props.cuentaId !== 'string' ||
      props.cuentaId.trim().length === 0
    ) {
      throw new ErrorDominioAlumno(
        'ALUMNO_NO_ENCONTRADO',
        'La referencia a la cuenta del alumno es obligatoria.',
      );
    }
    if (
      !props.profesorResponsableId ||
      typeof props.profesorResponsableId !== 'string' ||
      props.profesorResponsableId.trim().length === 0
    ) {
      throw new ErrorDominioAlumno(
        'PROFESOR_RESPONSABLE_INVALIDO',
        'Todo alumno debe tener un único profesor responsable asignado.',
      );
    }
  }

  /**
   * Crea un nuevo Alumno asignado inicialmente al profesor autenticado (MR-03, MCA-02.1).
   */
  public static crear(props: ReconstruirAlumnoProps): Alumno {
    Alumno.validarIdentificadores(props);
    return new Alumno({
      id: props.id.trim(),
      cuentaId: props.cuentaId.trim(),
      profesorResponsableId: props.profesorResponsableId.trim(),
    });
  }

  /**
   * Reconstruye el agregado Alumno desde persistencia (DOC-03-DOM §9.1).
   */
  public static reconstruir(props: ReconstruirAlumnoProps): Alumno {
    return Alumno.crear(props);
  }

  /**
   * Comprueba si el profesor indicado es el responsable actual del alumno (MR-01, MR-03, MCA-02.3).
   */
  public esResponsableActual(profesorId: string): boolean {
    return Boolean(profesorId) && this.profesorResponsableIdInterno === profesorId;
  }

  /**
   * Reasigna el alumno a un nuevo profesor responsable (MR-03, MR-18, MCA-13.2, MCA-13.4).
   * Valida que el destino sea informado y diferente al responsable actual, actualiza el responsable
   * y devuelve el `RegistroReasignacion` inmutable para persistir en la misma transacción.
   */
  public reasignar(params: {
    registroId: string;
    nuevoProfesorId: string;
    administradorId: string;
    instante: Date;
  }): RegistroReasignacion {
    const destinoLimpio =
      typeof params.nuevoProfesorId === 'string' ? params.nuevoProfesorId.trim() : '';

    if (!destinoLimpio) {
      throw new ErrorDominioAlumno(
        'DESTINO_REASIGNACION_INVALIDO',
        'Debe indicar un profesor responsable de destino válido.',
      );
    }

    if (destinoLimpio === this.profesorResponsableIdInterno) {
      throw new ErrorDominioAlumno(
        'REASIGNACION_MISMO_PROFESOR',
        'El profesor de destino debe ser distinto al profesor responsable actual.',
      );
    }

    const origenAnterior = this.profesorResponsableIdInterno;
    const registro = RegistroReasignacion.crear({
      id: params.registroId,
      alumnoId: this.idInterno,
      origenId: origenAnterior,
      destinoId: destinoLimpio,
      administradorId: params.administradorId,
      instante: params.instante,
    });

    this.profesorResponsableIdInterno = destinoLimpio;
    return registro;
  }

  public get id(): string {
    return this.idInterno;
  }

  public get cuentaId(): string {
    return this.cuentaIdInterno;
  }

  public get profesorResponsableId(): string {
    return this.profesorResponsableIdInterno;
  }
}
