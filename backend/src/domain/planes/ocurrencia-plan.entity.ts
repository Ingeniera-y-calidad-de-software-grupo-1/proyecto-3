import { BloqueEstructura, esBloqueEstructuraValido } from './bloque-estructura.enum';
import { DatosPrescripcionBorrador } from './datos-prescripcion-borrador.vo';
import { ErrorDominioPlan } from './errores-plan';
import { FichaEjercicio } from './ficha-ejercicio.vo';
import { Prescripcion } from './prescripcion.vo';
import { SeccionDiaPlan, esSeccionDiaPlanValida } from './seccion-dia-plan.enum';

export interface PropiedadesOcurrenciaPlan {
  id: string;
  ejercicioId: string;
  orden: number;
  seccion?: SeccionDiaPlan;
  bloque?: BloqueEstructura | null;
  notaCalentamiento?: string | null;
  datosBorrador: DatosPrescripcionBorrador;
  fichaPublicada: FichaEjercicio | null;
  prescripcionPublicada: Prescripcion | null;
}

/**
 * Entidad interna OcurrenciaPlan dentro de DiaPlan (DOC-03-DOM §1.4 / §4.1).
 *
 * Cada ocurrencia posee identidad propia (`id` / `ocurrenciaPlanId`), lo que permite repetir
 * el mismo ejercicio dentro del día o entre días con prescripciones independientes sin sobrescribirse.
 * Pertenece a una sección del día (`PRINCIPAL` o `CALENTAMIENTO`).
 * En planes organizados por circuitos, las ocurrencias principales se asocian a un `bloque` ('E1' | 'E2' | 'E3');
 * las ocurrencias de calentamiento nunca pertenecen a un bloque.
 */
export class OcurrenciaPlan {
  private readonly _id: string;
  private readonly _ejercicioId: string;
  private _orden: number;
  private readonly _seccion: SeccionDiaPlan;
  private _bloque: BloqueEstructura | null;
  private _notaCalentamiento: string | null;
  private _datosBorrador: DatosPrescripcionBorrador;
  private _fichaPublicada: FichaEjercicio | null;
  private _prescripcionPublicada: Prescripcion | null;

  private constructor(props: PropiedadesOcurrenciaPlan) {
    this._id = props.id;
    this._ejercicioId = props.ejercicioId;
    this._orden = props.orden;
    this._seccion = props.seccion ?? SeccionDiaPlan.PRINCIPAL;
    this._bloque = props.bloque ?? null;
    this._notaCalentamiento = props.notaCalentamiento ?? null;
    this._datosBorrador = props.datosBorrador;
    this._fichaPublicada = props.fichaPublicada;
    this._prescripcionPublicada = props.prescripcionPublicada;
  }

  private static normalizarNotaCalentamiento(nota: unknown): string | null {
    if (nota === undefined || nota === null) {
      return null;
    }
    if (typeof nota !== 'string') {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'La indicación opcional de calentamiento debe ser texto válido de hasta 500 caracteres.',
      );
    }
    const limpia = nota.trim();
    if (limpia.length === 0) {
      return null;
    }
    if (limpia.length > 500) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'La indicación opcional de calentamiento no puede superar los 500 caracteres.',
      );
    }
    return limpia;
  }

  public static crearEnBorrador(params: {
    id: string;
    ejercicioId: string;
    orden: number;
    seccion?: SeccionDiaPlan;
    bloque?: BloqueEstructura | null;
    notaCalentamiento?: string | null;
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

    const seccion = params.seccion ?? SeccionDiaPlan.PRINCIPAL;
    if (!esSeccionDiaPlanValida(seccion)) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `Sección de día inválida "${String(seccion)}". Se admiten PRINCIPAL y CALENTAMIENTO.`,
      );
    }

    let bloque: BloqueEstructura | null = null;
    if (params.bloque !== undefined && params.bloque !== null) {
      if (seccion === SeccionDiaPlan.CALENTAMIENTO) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          'Los ejercicios de calentamiento no pertenecen a las estructuras E1, E2 o E3.',
        );
      }
      if (!esBloqueEstructuraValido(params.bloque)) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          `Bloque inválido "${params.bloque}". Se admiten E1, E2 y E3.`,
        );
      }
      bloque = params.bloque;
    }

    const notaCalentamiento =
      seccion === SeccionDiaPlan.CALENTAMIENTO
        ? OcurrenciaPlan.normalizarNotaCalentamiento(params.notaCalentamiento)
        : null;

    return new OcurrenciaPlan({
      id: idLimpio,
      ejercicioId: ejercicioIdLimpio,
      orden: params.orden,
      seccion,
      bloque,
      notaCalentamiento,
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

    const seccion = props.seccion ?? SeccionDiaPlan.PRINCIPAL;
    return new OcurrenciaPlan({
      id: idLimpio,
      ejercicioId: ejercicioIdLimpio,
      orden: props.orden,
      seccion,
      bloque: seccion === SeccionDiaPlan.CALENTAMIENTO ? null : (props.bloque ?? null),
      notaCalentamiento:
        seccion === SeccionDiaPlan.CALENTAMIENTO ? (props.notaCalentamiento ?? null) : null,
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

  public get seccion(): SeccionDiaPlan {
    return this._seccion;
  }

  public get esCalentamiento(): boolean {
    return this._seccion === SeccionDiaPlan.CALENTAMIENTO;
  }

  public get notaCalentamiento(): string | null {
    return this._notaCalentamiento;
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
