import { ErrorDominioAlumno } from './errores-alumno';

export interface CrearRegistroReasignacionProps {
  id: string;
  alumnoId: string;
  origenId: string;
  destinoId: string;
  administradorId: string;
  instante: Date;
}

/**
 * Entidad / registro inmutable de auditoría administrativa por cada cambio de responsable (MR-18, DOC-03-DOM §1.3 / §4.3).
 * Registra quién realizó la transferencia, el profesor de origen, el profesor de destino y el instante exacto.
 * Se persiste en la misma transacción que el cambio de responsable y se consulta de forma separada
 * sin cargarse como una lista creciente dentro del agregado Alumno.
 */
export class RegistroReasignacion {
  private readonly idInterno: string;
  private readonly alumnoIdInterno: string;
  private readonly origenIdInterno: string;
  private readonly destinoIdInterno: string;
  private readonly administradorIdInterno: string;
  private readonly instanteInterno: Date;

  private constructor(props: CrearRegistroReasignacionProps) {
    this.idInterno = props.id;
    this.alumnoIdInterno = props.alumnoId;
    this.origenIdInterno = props.origenId;
    this.destinoIdInterno = props.destinoId;
    this.administradorIdInterno = props.administradorId;
    this.instanteInterno = new Date(props.instante.getTime());
  }

  public static crear(props: CrearRegistroReasignacionProps): RegistroReasignacion {
    if (!props.id || props.id.trim().length === 0) {
      throw new ErrorDominioAlumno(
        'PROFESOR_RESPONSABLE_INVALIDO',
        'El identificador del registro de reasignación es obligatorio.',
      );
    }
    if (!props.alumnoId || props.alumnoId.trim().length === 0) {
      throw new ErrorDominioAlumno(
        'ALUMNO_NO_ENCONTRADO',
        'El identificador del alumno es obligatorio en el registro de reasignación.',
      );
    }
    if (!props.origenId || props.origenId.trim().length === 0) {
      throw new ErrorDominioAlumno(
        'PROFESOR_RESPONSABLE_INVALIDO',
        'El profesor de origen es obligatorio en el registro de reasignación.',
      );
    }
    if (!props.destinoId || props.destinoId.trim().length === 0) {
      throw new ErrorDominioAlumno(
        'DESTINO_REASIGNACION_INVALIDO',
        'El profesor de destino es obligatorio en el registro de reasignación.',
      );
    }
    if (props.origenId === props.destinoId) {
      throw new ErrorDominioAlumno(
        'REASIGNACION_MISMO_PROFESOR',
        'El profesor de destino debe ser distinto al profesor responsable actual.',
      );
    }
    if (!props.administradorId || props.administradorId.trim().length === 0) {
      throw new ErrorDominioAlumno(
        'PROFESOR_RESPONSABLE_INVALIDO',
        'El administrador que realiza la reasignación es obligatorio.',
      );
    }
    if (!(props.instante instanceof Date) || Number.isNaN(props.instante.getTime())) {
      throw new ErrorDominioAlumno(
        'PROFESOR_RESPONSABLE_INVALIDO',
        'El instante de la reasignación debe ser una fecha válida.',
      );
    }

    return new RegistroReasignacion(props);
  }

  public static reconstruir(props: CrearRegistroReasignacionProps): RegistroReasignacion {
    return RegistroReasignacion.crear(props);
  }

  public get id(): string {
    return this.idInterno;
  }

  public get alumnoId(): string {
    return this.alumnoIdInterno;
  }

  public get origenId(): string {
    return this.origenIdInterno;
  }

  public get destinoId(): string {
    return this.destinoIdInterno;
  }

  public get administradorId(): string {
    return this.administradorIdInterno;
  }

  public get instante(): Date {
    return new Date(this.instanteInterno.getTime());
  }
}
