import { esFechaCalendarioValida } from '../planes/fecha-argentina.util';
import { ErrorDominioMedicion } from './errores-medicion';
import { PesoCorporalKg } from './peso-corporal-kg.vo';

export interface PropiedadesCrearMedicionCorporal {
  id: string;
  alumnoId: string;
  fecha: string;
  peso: PesoCorporalKg;
  fechaHoyArgentina: string;
  creadaEn?: Date;
}

export interface PropiedadesReconstruirMedicionCorporal {
  id: string;
  alumnoId: string;
  fecha: string;
  peso: PesoCorporalKg;
  creadaEn: Date;
  actualizadaEn: Date;
}

export interface PropiedadesCorregirMedicionCorporal {
  fecha: string;
  peso: PesoCorporalKg;
  fechaHoyArgentina: string;
  instanteActual?: Date;
}

/**
 * Raíz de agregado MedicionCorporal según MR-15, DOC-02-HU §CA-08.1 a §CA-08.4 y DOC-03-DOM §4.3 / §8.
 *
 * Invariantes:
 * - Identidad única e inmutable (id).
 * - Referencia al alumno titular (alumnoId).
 * - Fecha en formato local YYYY-MM-DD, no futura respecto a la fecha actual del servidor en Buenos Aires.
 * - Peso corporal positivo finito con hasta dos decimales (PesoCorporalKg).
 * - Una sola medición por alumno y fecha (coordinado por índice de persistencia y validación de aplicación).
 */
export class MedicionCorporal {
  private readonly _id: string;
  private readonly _alumnoId: string;
  private _fecha: string;
  private _peso: PesoCorporalKg;
  private readonly _creadaEn: Date;
  private _actualizadaEn: Date;

  private constructor(
    id: string,
    alumnoId: string,
    fecha: string,
    peso: PesoCorporalKg,
    creadaEn: Date,
    actualizadaEn: Date,
  ) {
    this._id = id;
    this._alumnoId = alumnoId;
    this._fecha = fecha;
    this._peso = peso;
    this._creadaEn = creadaEn;
    this._actualizadaEn = actualizadaEn;
  }

  public static crear(props: PropiedadesCrearMedicionCorporal): MedicionCorporal {
    if (!props.id || typeof props.id !== 'string' || props.id.trim().length === 0) {
      throw new ErrorDominioMedicion(
        'DATOS_MEDICION_INVALIDOS',
        'El ID de la medición es obligatorio.',
      );
    }
    if (
      !props.alumnoId ||
      typeof props.alumnoId !== 'string' ||
      props.alumnoId.trim().length === 0
    ) {
      throw new ErrorDominioMedicion(
        'DATOS_MEDICION_INVALIDOS',
        'El ID del alumno es obligatorio para registrar la medición.',
      );
    }

    const fechaLimpia = (props.fecha ?? '').trim();
    if (!esFechaCalendarioValida(fechaLimpia)) {
      throw new ErrorDominioMedicion(
        'FECHA_INVALIDA',
        'La fecha de la medición debe ser una fecha calendario válida en formato AAAA-MM-DD.',
      );
    }

    if (fechaLimpia > props.fechaHoyArgentina) {
      throw new ErrorDominioMedicion(
        'FECHA_INVALIDA',
        'La fecha de la medición no puede ser posterior a la fecha actual.',
      );
    }

    if (!(props.peso instanceof PesoCorporalKg)) {
      throw new ErrorDominioMedicion(
        'PESO_INVALIDO',
        'El peso corporal informado no es un objeto válido.',
      );
    }

    const ahora = props.creadaEn ?? new Date();
    return new MedicionCorporal(
      props.id.trim(),
      props.alumnoId.trim(),
      fechaLimpia,
      props.peso,
      ahora,
      ahora,
    );
  }

  public static reconstruir(props: PropiedadesReconstruirMedicionCorporal): MedicionCorporal {
    return new MedicionCorporal(
      props.id,
      props.alumnoId,
      props.fecha,
      props.peso,
      props.creadaEn,
      props.actualizadaEn,
    );
  }

  public corregir(props: PropiedadesCorregirMedicionCorporal): void {
    const fechaLimpia = (props.fecha ?? '').trim();
    if (!esFechaCalendarioValida(fechaLimpia)) {
      throw new ErrorDominioMedicion(
        'FECHA_INVALIDA',
        'La fecha de la medición debe ser una fecha calendario válida en formato AAAA-MM-DD.',
      );
    }

    if (fechaLimpia > props.fechaHoyArgentina) {
      throw new ErrorDominioMedicion(
        'FECHA_INVALIDA',
        'La fecha de la medición no puede ser posterior a la fecha actual.',
      );
    }

    if (!(props.peso instanceof PesoCorporalKg)) {
      throw new ErrorDominioMedicion(
        'PESO_INVALIDO',
        'El peso corporal informado no es un objeto válido.',
      );
    }

    this._fecha = fechaLimpia;
    this._peso = props.peso;
    this._actualizadaEn = props.instanteActual ?? new Date();
  }

  public get id(): string {
    return this._id;
  }

  public get alumnoId(): string {
    return this._alumnoId;
  }

  public get fecha(): string {
    return this._fecha;
  }

  public get peso(): PesoCorporalKg {
    return this._peso;
  }

  public get creadaEn(): Date {
    return this._creadaEn;
  }

  public get actualizadaEn(): Date {
    return this._actualizadaEn;
  }
}
