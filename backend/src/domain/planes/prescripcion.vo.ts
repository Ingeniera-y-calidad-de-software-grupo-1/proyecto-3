import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import {
  ModalidadEjercicio,
  esModalidadEjercicioValida,
} from '../catalogo/modalidad-ejercicio.enum';
import { CargaKg } from './carga-kg.vo';
import { ErrorDominioPlan } from './errores-plan';

export interface DatosCrearPrescripcion {
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  cantidadSeries: number;
  repeticionesPrescritas?: number | null;
  segundosPrescritos?: number | null;
  descansoSegundos: number;
  cargaKg?: CargaKg | null;
}

/**
 * Objeto de valor Prescripcion según MR-08 y DOC-03-DOM §1.5 / §4.1 / §5.
 *
 * Invariantes (MR-08):
 * - Series enteras positivas (>= 1).
 * - Objetivo entero positivo (>= 1) acorde a la modalidad (repeticiones para REPETICIONES, segundos para TIEMPO);
 *   nunca mezcla ambas modalidades.
 * - Descanso entero no negativo (>= 0).
 * - Carga objetivo opcional (CargaKg >= 0, hasta 2 decimales); si el ejercicio no admite carga externa,
 *   no se permite carga positiva (solo ausencia o 0 kg).
 */
export class Prescripcion {
  public readonly modalidad: ModalidadEjercicio;
  public readonly admiteCarga: boolean;
  public readonly convencionCarga: ConvencionCarga | null;
  public readonly cantidadSeries: number;
  public readonly repeticionesPrescritas: number | null;
  public readonly segundosPrescritos: number | null;
  public readonly descansoSegundos: number;
  public readonly cargaKg: CargaKg | null;

  private constructor(props: {
    modalidad: ModalidadEjercicio;
    admiteCarga: boolean;
    convencionCarga: ConvencionCarga | null;
    cantidadSeries: number;
    repeticionesPrescritas: number | null;
    segundosPrescritos: number | null;
    descansoSegundos: number;
    cargaKg: CargaKg | null;
  }) {
    this.modalidad = props.modalidad;
    this.admiteCarga = props.admiteCarga;
    this.convencionCarga = props.convencionCarga;
    this.cantidadSeries = props.cantidadSeries;
    this.repeticionesPrescritas = props.repeticionesPrescritas;
    this.segundosPrescritos = props.segundosPrescritos;
    this.descansoSegundos = props.descansoSegundos;
    this.cargaKg = props.cargaKg;
  }

  public static crear(datos: DatosCrearPrescripcion): Prescripcion {
    if (!esModalidadEjercicioValida(datos.modalidad)) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La modalidad de prescripción no es válida.',
      );
    }

    if (!Number.isInteger(datos.cantidadSeries) || datos.cantidadSeries < 1) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La cantidad de series prescritas es obligatoria y debe ser un número entero positivo.',
      );
    }

    if (!Number.isInteger(datos.descansoSegundos) || datos.descansoSegundos < 0) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'El descanso prescrito es obligatorio y debe ser un número entero mayor o igual a cero.',
      );
    }

    const tieneReps =
      datos.repeticionesPrescritas !== undefined && datos.repeticionesPrescritas !== null;
    const tieneSegs = datos.segundosPrescritos !== undefined && datos.segundosPrescritos !== null;

    if (tieneReps && tieneSegs) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'No se pueden mezclar repeticiones y segundos en una misma prescripción.',
      );
    }

    let repeticionesPrescritas: number | null = null;
    let segundosPrescritos: number | null = null;

    if (datos.modalidad === ModalidadEjercicio.REPETICIONES) {
      if (tieneSegs) {
        throw new ErrorDominioPlan(
          'PRESCRIPCION_INVALIDA',
          'Un ejercicio de modalidad REPETICIONES no admite prescripción por segundos.',
        );
      }
      if (
        !tieneReps ||
        !Number.isInteger(datos.repeticionesPrescritas) ||
        datos.repeticionesPrescritas! < 1
      ) {
        throw new ErrorDominioPlan(
          'PRESCRIPCION_INVALIDA',
          'Las repeticiones prescritas son obligatorias y deben ser un número entero positivo.',
        );
      }
      repeticionesPrescritas = datos.repeticionesPrescritas!;
    } else {
      if (tieneReps) {
        throw new ErrorDominioPlan(
          'PRESCRIPCION_INVALIDA',
          'Un ejercicio de modalidad TIEMPO no admite prescripción por repeticiones.',
        );
      }
      if (
        !tieneSegs ||
        !Number.isInteger(datos.segundosPrescritos) ||
        datos.segundosPrescritos! < 1
      ) {
        throw new ErrorDominioPlan(
          'PRESCRIPCION_INVALIDA',
          'Los segundos prescritos son obligatorios y deben ser un número entero positivo.',
        );
      }
      segundosPrescritos = datos.segundosPrescritos!;
    }

    const carga = datos.cargaKg ?? null;
    if (!datos.admiteCarga && carga && carga.esPositiva()) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'Un ejercicio que no admite carga externa no puede tener una carga objetivo positiva.',
      );
    }

    return new Prescripcion({
      modalidad: datos.modalidad,
      admiteCarga: datos.admiteCarga,
      convencionCarga: datos.admiteCarga ? datos.convencionCarga : null,
      cantidadSeries: datos.cantidadSeries,
      repeticionesPrescritas,
      segundosPrescritos,
      descansoSegundos: datos.descansoSegundos,
      cargaKg: carga,
    });
  }

  public get objetivo(): number {
    return this.modalidad === ModalidadEjercicio.REPETICIONES
      ? this.repeticionesPrescritas!
      : this.segundosPrescritos!;
  }
}
