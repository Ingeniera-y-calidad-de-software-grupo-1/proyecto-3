import { BloqueEstructura, BLOQUES_ESTRUCTURA_VALIDOS } from './bloque-estructura.enum';
import { DatosPrescripcionBorrador } from './datos-prescripcion-borrador.vo';
import { ErrorDominioPlan } from './errores-plan';
import { OcurrenciaPlan } from './ocurrencia-plan.entity';

/**
 * Entidad interna DiaPlan dentro del agregado PlanEntrenamiento (DOC-03-DOM §1.4 / §4.1).
 *
 * Conserva su identificador (`id`) aunque cambie su posición (`orden` 1..5) dentro del plan.
 */
export class DiaPlan {
  private readonly _id: string;
  private _orden: number;
  private _ocurrencias: OcurrenciaPlan[];

  private constructor(
    id: string,
    orden: number,
    ocurrencias: OcurrenciaPlan[],
  ) {
    this._id = id;
    this._orden = orden;
    this._ocurrencias = ocurrencias;
  }

  public static crear(
    id: string,
    orden: number,
    ocurrencias: OcurrenciaPlan[] = [],
  ): DiaPlan {
    const idLimpio = (id ?? '').trim();
    if (!idLimpio) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'El identificador del día del plan es obligatorio.',
      );
    }
    if (!Number.isInteger(orden) || orden < 1 || orden > 5) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'El orden del día del plan debe estar entre 1 y 5.',
      );
    }

    const copiaOrdenada = [...ocurrencias].sort((a, b) => a.orden - b.orden);
    copiaOrdenada.forEach((oc, idx) => oc.actualizarOrdenInterno(idx + 1));

    return new DiaPlan(idLimpio, orden, copiaOrdenada);
  }

  public actualizarOrdenInterno(nuevoOrden: number): void {
    this._orden = nuevoOrden;
  }

  public agregarOcurrenciaInterno(params: {
    idOcurrencia: string;
    ejercicioId: string;
    bloque?: BloqueEstructura | null;
    datosBorrador: DatosPrescripcionBorrador;
  }): OcurrenciaPlan {
    if (this._ocurrencias.some((o) => o.id === params.idOcurrencia)) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `Ya existe una ocurrencia con el identificador "${params.idOcurrencia}" en el Día ${this._orden}.`,
      );
    }

    const nueva = OcurrenciaPlan.crearEnBorrador({
      id: params.idOcurrencia,
      ejercicioId: params.ejercicioId,
      orden: this._ocurrencias.length + 1,
      bloque: params.bloque,
      datosBorrador: params.datosBorrador,
    });

    this._ocurrencias.push(nueva);
    return nueva;
  }

  public bloquesUtilizados(): BloqueEstructura[] {
    const bloquesSet = new Set<BloqueEstructura>();
    for (const oc of this._ocurrencias) {
      if (oc.bloque) {
        bloquesSet.add(oc.bloque);
      }
    }
    return BLOQUES_ESTRUCTURA_VALIDOS.filter((b) => bloquesSet.has(b));
  }

  public ocurrenciasPorBloque(bloque: BloqueEstructura): OcurrenciaPlan[] {
    return this._ocurrencias.filter((o) => o.bloque === bloque);
  }

  public quitarOcurrenciaInterno(idOcurrencia: string): void {
    const idx = this._ocurrencias.findIndex((o) => o.id === idOcurrencia);
    if (idx === -1) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `La ocurrencia "${idOcurrencia}" no existe en el Día ${this._orden}.`,
      );
    }
    this._ocurrencias.splice(idx, 1);
    this._ocurrencias.forEach((oc, i) => oc.actualizarOrdenInterno(i + 1));
  }

  public ordenarOcurrenciasInterno(idsOcurrenciasEnOrden: string[]): void {
    if (idsOcurrenciasEnOrden.length !== this._ocurrencias.length) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'El reordenamiento de ocurrencias debe incluir exactamente todas las ocurrencias del día.',
      );
    }

    const mapa = new Map<string, OcurrenciaPlan>();
    for (const oc of this._ocurrencias) {
      mapa.set(oc.id, oc);
    }

    const reordenadas: OcurrenciaPlan[] = [];
    const vistos = new Set<string>();

    for (const id of idsOcurrenciasEnOrden) {
      const oc = mapa.get(id);
      if (!oc || vistos.has(id)) {
        throw new ErrorDominioPlan(
          'ESTRUCTURA_PLAN_INVALIDA',
          'Identificadores de ocurrencias inválidos o duplicados al reordenar el día.',
        );
      }
      vistos.add(id);
      reordenadas.push(oc);
    }

    reordenadas.forEach((oc, idx) => oc.actualizarOrdenInterno(idx + 1));
    this._ocurrencias = reordenadas;
  }

  public definirPrescripcionInterno(
    idOcurrencia: string,
    datosBorrador: DatosPrescripcionBorrador,
  ): void {
    const oc = this._ocurrencias.find((o) => o.id === idOcurrencia);
    if (!oc) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `La ocurrencia "${idOcurrencia}" no existe en el Día ${this._orden}.`,
      );
    }
    oc.actualizarDatosBorradorInterno(datosBorrador);
  }

  public reemplazarOcurrenciasInterno(ocurrencias: OcurrenciaPlan[]): void {
    ocurrencias.forEach((oc, idx) => oc.actualizarOrdenInterno(idx + 1));
    this._ocurrencias = [...ocurrencias];
  }

  public get id(): string {
    return this._id;
  }

  public get orden(): number {
    return this._orden;
  }

  public get etiqueta(): string {
    return `Día ${this._orden}`;
  }

  public get ocurrencias(): readonly OcurrenciaPlan[] {
    return [...this._ocurrencias];
  }
}
