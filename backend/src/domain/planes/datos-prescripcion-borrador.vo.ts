import { ConvencionCarga, esConvencionCargaValida } from '../catalogo/convencion-carga.enum';
import {
  ModalidadEjercicio,
  esModalidadEjercicioValida,
} from '../catalogo/modalidad-ejercicio.enum';
import { CargaKg } from './carga-kg.vo';
import { ErrorDominioPlan } from './errores-plan';
import { FichaEjercicio } from './ficha-ejercicio.vo';
import { Prescripcion } from './prescripcion.vo';

export interface EntradaDatosPrescripcionBorrador {
  modalidadReferencia: ModalidadEjercicio;
  admiteCargaReferencia: boolean;
  convencionCargaReferencia?: ConvencionCarga | null;
  cantidadSeries?: number | null;
  repeticionesPrescritas?: number | null;
  segundosPrescritos?: number | null;
  descansoSegundos?: number | null;
  cargaKg?: number | CargaKg | null;
}

/**
 * Objeto de valor DatosPrescripcionBorrador según MR-07, MR-08, MCA-04.3, MCA-04.4 y DOC-03-DOM §4.1.
 *
 * Permite guardar un borrador con campos de prescripción aún no informados (`null`) sin convertir
 * ausencias en cero, pero valida estrictamente todo valor que sí haya sido informado.
 */
export class DatosPrescripcionBorrador {
  public readonly modalidadReferencia: ModalidadEjercicio;
  public readonly admiteCargaReferencia: boolean;
  public readonly convencionCargaReferencia: ConvencionCarga | null;
  public readonly cantidadSeries: number | null;
  public readonly repeticionesPrescritas: number | null;
  public readonly segundosPrescritos: number | null;
  public readonly descansoSegundos: number | null;
  public readonly cargaKg: CargaKg | null;

  private constructor(props: {
    modalidadReferencia: ModalidadEjercicio;
    admiteCargaReferencia: boolean;
    convencionCargaReferencia: ConvencionCarga | null;
    cantidadSeries: number | null;
    repeticionesPrescritas: number | null;
    segundosPrescritos: number | null;
    descansoSegundos: number | null;
    cargaKg: CargaKg | null;
  }) {
    this.modalidadReferencia = props.modalidadReferencia;
    this.admiteCargaReferencia = props.admiteCargaReferencia;
    this.convencionCargaReferencia = props.convencionCargaReferencia;
    this.cantidadSeries = props.cantidadSeries;
    this.repeticionesPrescritas = props.repeticionesPrescritas;
    this.segundosPrescritos = props.segundosPrescritos;
    this.descansoSegundos = props.descansoSegundos;
    this.cargaKg = props.cargaKg;
  }

  public static crear(entrada: EntradaDatosPrescripcionBorrador): DatosPrescripcionBorrador {
    if (!esModalidadEjercicioValida(entrada.modalidadReferencia)) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La modalidad de referencia de la ocurrencia no es válida.',
      );
    }

    if (typeof entrada.admiteCargaReferencia !== 'boolean') {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'Debe indicarse si la ocurrencia admite carga externa.',
      );
    }

    const convencionNorm =
      entrada.convencionCargaReferencia === undefined || entrada.convencionCargaReferencia === null
        ? null
        : entrada.convencionCargaReferencia;

    if (entrada.admiteCargaReferencia && !esConvencionCargaValida(convencionNorm)) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'La convención de carga de referencia es obligatoria cuando el ejercicio admite carga.',
      );
    }

    if (!entrada.admiteCargaReferencia && convencionNorm !== null) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'Un ejercicio sin carga externa no puede tener convención de carga de referencia.',
      );
    }

    const cantidadSeries = DatosPrescripcionBorrador.validarEnteroOpcional(
      entrada.cantidadSeries,
      1,
      'La cantidad de series informada debe ser un número entero positivo.',
    );

    const repeticionesPrescritas = DatosPrescripcionBorrador.validarEnteroOpcional(
      entrada.repeticionesPrescritas,
      1,
      'Las repeticiones informadas deben ser un número entero positivo.',
    );

    const segundosPrescritos = DatosPrescripcionBorrador.validarEnteroOpcional(
      entrada.segundosPrescritos,
      1,
      'Los segundos informados deben ser un número entero positivo.',
    );

    if (repeticionesPrescritas !== null && segundosPrescritos !== null) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'No se pueden mezclar repeticiones y segundos en una misma ocurrencia.',
      );
    }

    if (
      entrada.modalidadReferencia === ModalidadEjercicio.REPETICIONES &&
      segundosPrescritos !== null
    ) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'Un ejercicio de modalidad REPETICIONES no admite prescripción en segundos.',
      );
    }

    if (
      entrada.modalidadReferencia === ModalidadEjercicio.TIEMPO &&
      repeticionesPrescritas !== null
    ) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'Un ejercicio de modalidad TIEMPO no admite prescripción en repeticiones.',
      );
    }

    const descansoSegundos = DatosPrescripcionBorrador.validarEnteroOpcional(
      entrada.descansoSegundos,
      0,
      'El descanso informado debe ser un número entero mayor o igual a cero.',
    );

    const cargaKg =
      entrada.cargaKg instanceof CargaKg
        ? entrada.cargaKg
        : CargaKg.desdeEntradaOpcional(entrada.cargaKg);

    if (!entrada.admiteCargaReferencia && cargaKg !== null && cargaKg.esPositiva()) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        'Un ejercicio que no admite carga externa no puede recibir una carga objetivo positiva.',
      );
    }

    return new DatosPrescripcionBorrador({
      modalidadReferencia: entrada.modalidadReferencia,
      admiteCargaReferencia: entrada.admiteCargaReferencia,
      convencionCargaReferencia: convencionNorm,
      cantidadSeries,
      repeticionesPrescritas,
      segundosPrescritos,
      descansoSegundos,
      cargaKg,
    });
  }

  /**
   * Verifica que el ejercicio del catálogo siga siendo compatible con lo prescrito en el borrador
   * y que todos los campos obligatorios para publicar estén completos (MCA-05.1, MR-08, DOC-03-DOM §4.1).
   */
  public construirPrescripcionCompletaParaPublicar(
    fichaVigente: FichaEjercicio,
    etiquetaContexto: string,
  ): Prescripcion {
    const cambioModalidad = fichaVigente.modalidad !== this.modalidadReferencia;
    const cambioAdmiteCarga = fichaVigente.admiteCarga !== this.admiteCargaReferencia;
    const cambioConvencion = fichaVigente.convencionCarga !== this.convencionCargaReferencia;

    if (cambioModalidad || cambioAdmiteCarga || cambioConvencion) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INCOMPATIBLE_CON_CATALOGO',
        `El ejercicio "${fichaVigente.nombre}" (${etiquetaContexto}) cambió su modalidad o convención de carga en el catálogo. Revisá y actualizá esa ocurrencia antes de publicar.`,
      );
    }

    if (!fichaVigente.admiteCarga && this.cargaKg !== null && this.cargaKg.esPositiva()) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INCOMPATIBLE_CON_CATALOGO',
        `El ejercicio "${fichaVigente.nombre}" (${etiquetaContexto}) no admite carga externa pero tiene una carga positiva asignada. Corregilo antes de publicar.`,
      );
    }

    if (this.cantidadSeries === null) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        `Falta indicar la cantidad de series en "${fichaVigente.nombre}" (${etiquetaContexto}).`,
      );
    }

    if (this.descansoSegundos === null) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        `Falta indicar el descanso en segundos en "${fichaVigente.nombre}" (${etiquetaContexto}).`,
      );
    }

    if (
      fichaVigente.modalidad === ModalidadEjercicio.REPETICIONES &&
      this.repeticionesPrescritas === null
    ) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        `Falta indicar las repeticiones prescritas en "${fichaVigente.nombre}" (${etiquetaContexto}).`,
      );
    }

    if (fichaVigente.modalidad === ModalidadEjercicio.TIEMPO && this.segundosPrescritos === null) {
      throw new ErrorDominioPlan(
        'PRESCRIPCION_INVALIDA',
        `Falta indicar los segundos prescritos en "${fichaVigente.nombre}" (${etiquetaContexto}).`,
      );
    }

    return Prescripcion.crear({
      modalidad: fichaVigente.modalidad,
      admiteCarga: fichaVigente.admiteCarga,
      convencionCarga: fichaVigente.convencionCarga,
      cantidadSeries: this.cantidadSeries,
      repeticionesPrescritas: this.repeticionesPrescritas,
      segundosPrescritos: this.segundosPrescritos,
      descansoSegundos: this.descansoSegundos,
      cargaKg: this.cargaKg,
    });
  }

  private static validarEnteroOpcional(
    valor: unknown,
    minimo: number,
    mensajeError: string,
  ): number | null {
    if (valor === undefined || valor === null || valor === '') {
      return null;
    }
    if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < minimo) {
      throw new ErrorDominioPlan('PRESCRIPCION_INVALIDA', mensajeError);
    }
    return valor;
  }
}
