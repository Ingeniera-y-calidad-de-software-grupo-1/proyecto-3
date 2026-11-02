import { BloqueEstructura, esBloqueEstructuraValido } from './bloque-estructura.enum';
import { DatosPrescripcionBorrador } from './datos-prescripcion-borrador.vo';
import { ErrorDominioPlan } from './errores-plan';
import { FichaEjercicio } from './ficha-ejercicio.vo';
import { Prescripcion } from './prescripcion.vo';

export interface PropiedadesOcurrenciaPlan {
  id: string;
  ejercicioId: string;
  orden: number;
  bloque?: BloqueEstructura | null;
  datosBorrador: DatosPrescripcionBorrador;
  fichaPublicada: FichaEjercicio | null;
  prescripcionPublicada: Prescripcion | null;
}

/**
 * Entidad interna OcurrenciaPlan dentro de DiaPlan (DOC-03-DOM §1.4 / §4.1).
 *
 * Cada ocurrencia posee identidad propia (`id` / `ocurrenciaPlanId`), lo que permite repetir
 * el mismo ejercicio dentro del día o entre días con prescripciones independientes sin sobrescribirse.
 * En planes organizados por circuitos, se asocia a un `bloque` ('E1' | 'E2' | 'E3').
 */
export class OcurrenciaPlan {
  private readonly _id: string;
  private readonly _ejercicioId: string;
  private _orden: number;
  private _bloque: BloqueEstructura | null;
  private _datosBorrador: DatosPrescripcionBorrador;
  private _fichaPublicada: FichaEjercicio | null;
  private _prescripcionPublicada: Prescripcion | null;

  private constructor(props: PropiedadesOcurrenciaPlan) {
    this._id = props.id;
    this._ejercicioId = props.ejercicioId;
    this._orden = props.orden;
    this._bloque = props.bloque ?? null;
    this._datosBorrador = props.datosBorrador;
    this._fichaPublicada = props.fichaPublicada;
    this._prescripcionPublicada = props.prescripcionPublicada;
  }

  public static crearEnBorrador(params: {
    id: string;
    ejercicioId: string;
    orden: number;
    bloque?: BloqueEstructura | null;
    datosBorrador: DatosPrescripcionBorrador;
  }): OcurrenciaPlan {
    const idLimpio = (params.id ?? '').trim();
    const ejercicioIdLimpio = (params.ejercicioId ?? '').trim();
    if (!idLimpio || !ejercicioIdLimpio) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'Toda ocurrencia del plan requiere identificador propio y ejercicio asociado.',
      );
    }
    if (!Number.isInteger(params.orden) || params.orden < 1) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'El orden de la ocurrencia dentro del día debe ser un entero positivo.',
      );
    }

    let bloque: BloqueEstructura | null = null;
    if (params.bloque !== undefined && params.bloque !== null) {
      if (!esBloqueEstructuraValido(params.bloque)) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `Bloque inválido "${params.bloque}". Se admiten E1, E2 y E3.`,
        );
      }
      bloque = params.bloque;
    }

    return new OcurrenciaPlan({
      id: idLimpio,
      ejercicioId: ejercicioIdLimpio,
      orden: params.orden,
      bloque,
      datosBorrador: params.datosBorrador,
      fichaPublicada: null,
      prescripcionPublicada: null,
    });
  }

  public static reconstruir(props: PropiedadesOcurrenciaPlan): OcurrenciaPlan {
    const idLimpio = (props.id ?? '').trim();
    const ejercicioIdLimpio = (props.ejercicioId ?? '').trim();
    if (!idLimpio || !ejercicioIdLimpio || !Number.isInteger(props.orden) || props.orden < 1) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'Datos persistidos de ocurrencia del plan inválidos.',
      );
    }

    return new OcurrenciaPlan({
      id: idLimpio,
      ejercicioId: ejercicioIdLimpio,
      orden: props.orden,
      bloque: props.bloque ?? null,
      datosBorrador: props.datosBorrador,
      fichaPublicada: props.fichaPublicada,
      prescripcionPublicada: props.prescripcionPublicada,
    });
  }

  public actualizarOrdenInterno(nuevoOrden: number): void {
    this._orden = nuevoOrden;
  }

  public cambiarBloqueInterno(nuevoBloque: BloqueEstructura | null): void {
    if (nuevoBloque !== null && !esBloqueEstructuraValido(nuevoBloque)) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `Bloque inválido "${nuevoBloque}". Se admiten E1, E2 y E3.`,
      );
    }
    this._bloque = nuevoBloque;
  }

  public actualizarDatosBorradorInterno(nuevosDatos: DatosPrescripcionBorrador): void {
    this._datosBorrador = nuevosDatos;
  }

  public consolidarPublicacionInterno(ficha: FichaEjercicio, prescripcion: Prescripcion): void {
    this._fichaPublicada = ficha;
    this._prescripcionPublicada = prescripcion;
  }

  public get id(): string {
    return this._id;
  }

  public get ejercicioId(): string {
    return this._ejercicioId;
  }

  public get orden(): number {
    return this._orden;
  }

  public get bloque(): BloqueEstructura | null {
    return this._bloque;
  }

  public get datosBorrador(): DatosPrescripcionBorrador {
    return this._datosBorrador;
  }

  public get fichaPublicada(): FichaEjercicio | null {
    return this._fichaPublicada;
  }

  public get prescripcionPublicada(): Prescripcion | null {
    return this._prescripcionPublicada;
  }
}
