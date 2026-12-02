import { Ejercicio } from '../catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { BloqueEstructura, BLOQUES_ESTRUCTURA_VALIDOS } from './bloque-estructura.enum';
import { CondicionVigenciaPlan } from './condicion-vigencia.enum';
import {
  ConfiguracionEstructura,
  EntradaConfiguracionEstructura,
} from './configuracion-estructura.vo';
import {
  DatosPrescripcionBorrador,
  EntradaDatosPrescripcionBorrador,
} from './datos-prescripcion-borrador.vo';
import { DiaPlan } from './dia-plan.entity';
import { ErrorDominioPlan } from './errores-plan';
import { EstadoPlan } from './estado-plan.enum';
import { esFechaCalendarioValida } from './fecha-argentina.util';
import { FichaEjercicio } from './ficha-ejercicio.vo';
import { ModalidadPlan } from './modalidad-plan.enum';
import { OcurrenciaPlan } from './ocurrencia-plan.entity';
import { Prescripcion } from './prescripcion.vo';
import { SeccionDiaPlan } from './seccion-dia-plan.enum';
import { VigenciaPlan } from './vigencia-plan.vo';

export interface PropiedadesPlanEntrenamiento {
  id: string;
  seriePlanId?: string;
  versionNumero?: number;
  planBaseId?: string | null;
  reemplazadoPorPlanId?: string | null;
  reemplazadoEn?: Date | null;
  motivoActualizacion?: string | null;
  alumnoId: string;
  autorId: string;
  estado: EstadoPlan;
  modalidad?: ModalidadPlan;
  nombre: string | null;
  objetivoEntrenamiento: string | null;
  preparacionFisica: string | null;
  fechaInicioPropuesta: string | null;
  semanas: number | null;
  vigenciaPublicada: VigenciaPlan | null;
  revision: number;
  dias: DiaPlan[];
  configuracionEstructuras?: ConfiguracionEstructura[];
  publicadoEn: Date | null;
}

export interface DatosCrearBorradorActualizacion {
  id: string;
  planBase: PlanEntrenamiento;
  autorId: string;
  fechaActualArgentina: string;
  generarIdDia: () => string;
  generarIdOcurrencia: () => string;
}

export interface DatosCrearBorradorPlan {
  id: string;
  alumnoId: string;
  autorId: string;
  modalidad?: ModalidadPlan;
  nombre?: string | null;
  objetivoEntrenamiento?: string | null;
  preparacionFisica?: string | null;
  fechaInicioPropuesta?: string | null;
  semanas?: number | null;
  dias?: DiaPlan[];
  configuracionEstructuras?: EntradaConfiguracionEstructura[];
}

export interface EntradaCalentamientoBorrador {
  id: string;
  ejercicio: Ejercicio;
  notaCalentamiento?: string | null;
  datosPrescripcion: Pick<
    EntradaDatosPrescripcionBorrador,
    'cantidadSeries' | 'repeticionesPrescritas' | 'segundosPrescritos'
  >;
}

export interface EntradaDiaBorrador {
  id: string;
  ocurrencias: Array<{
    id: string;
    ejercicio: Ejercicio;
    bloque?: BloqueEstructura | null;
    datosPrescripcion: Omit<
      EntradaDatosPrescripcionBorrador,
      'modalidadReferencia' | 'admiteCargaReferencia' | 'convencionCargaReferencia'
    >;
  }>;
  calentamiento?: EntradaCalentamientoBorrador[];
}

export interface DatosActualizarBorradorPlan {
  revisionEsperada: number;
  modalidad?: ModalidadPlan;
  nombre?: string | null;
  objetivoEntrenamiento?: string | null;
  preparacionFisica?: string | null;
  fechaInicioPropuesta?: string | null;
  semanas?: number | null;
  dias?: EntradaDiaBorrador[];
  configuracionEstructuras?: EntradaConfiguracionEstructura[];
}

export interface DatosPublicarPlan {
  revisionEsperada?: number;
  fechaInicio?: string | null;
  semanas?: number | null;
  fechaActualArgentina: string;
  instantePublicacion: Date;
  ejerciciosPorId: ReadonlyMap<string, Ejercicio>;
  planesPublicadosExistentes: readonly PlanEntrenamiento[];
  planBase?: PlanEntrenamiento | null;
  motivoActualizacion?: string | null;
}

/**
 * Agregado raíz PlanEntrenamiento según HU-04, HU-05, HU-06 (consulta), MR-07 a MR-11, MR-17 y DOC-03-DOM §4.1.
 *
 * Garantías:
 * - Solo se modifica mientras está en estado BORRADOR; una vez PUBLICADO es inmutable (MR-09, MR-10).
 * - Conserva `autorId` (profesor que creó el plan) separado del profesor responsable actual del alumno (MR-18).
 * - Control de revisión (`revision` / `revisionEsperada`) para impedir sobrescritura silenciosa desde dos pantallas (MCA-04.5).
 * - Un borrador admite campos ausentes sin convertir ausencias en cero, validando cada valor informado (MCA-04.4, MR-07).
 * - Publicar exige estructura completa (nombre, objetivo, 1 a 4 semanas, 1 a 5 días con >= 1 ocurrencia cada uno,
 *   prescripciones completas según MR-08, ejercicios activos y compatibles, inicio hoy o futuro en Argentina,
 *   y ausencia de solapamiento con otros planes publicados del alumno) y copia una FichaEjercicio inmutable por ocurrencia.
 */
export class PlanEntrenamiento {
  private readonly _id: string;
  private readonly _seriePlanId: string;
  private readonly _versionNumero: number;
  private readonly _planBaseId: string | null;
  private _reemplazadoPorPlanId: string | null;
  private _reemplazadoEn: Date | null;
  private _motivoActualizacion: string | null;
  private readonly _alumnoId: string;
  private readonly _autorId: string;
  private _modalidad: ModalidadPlan;
  private _estado: EstadoPlan;
  private _nombre: string | null;
  private _objetivoEntrenamiento: string | null;
  private _preparacionFisica: string | null;
  private _fechaInicioPropuesta: string | null;
  private _semanas: number | null;
  private _vigenciaPublicada: VigenciaPlan | null;
  private _revision: number;
  private _dias: DiaPlan[];
  private _configuracionEstructuras: Map<BloqueEstructura, ConfiguracionEstructura>;
  private _publicadoEn: Date | null;

  private constructor(props: PropiedadesPlanEntrenamiento) {
    this._id = props.id;
    this._seriePlanId = (props.seriePlanId ?? props.id).trim() || props.id;
    this._versionNumero =
      typeof props.versionNumero === 'number' &&
      Number.isInteger(props.versionNumero) &&
      props.versionNumero >= 1
        ? props.versionNumero
        : 1;
    this._planBaseId = props.planBaseId ?? null;
    this._reemplazadoPorPlanId = props.reemplazadoPorPlanId ?? null;
    this._reemplazadoEn = props.reemplazadoEn ?? null;
    this._motivoActualizacion = props.motivoActualizacion ?? null;
    this._alumnoId = props.alumnoId;
    this._autorId = props.autorId;
    this._modalidad = props.modalidad ?? ModalidadPlan.INDIVIDUAL;
    this._estado = props.estado;
    this._nombre = props.nombre;
    this._objetivoEntrenamiento = props.objetivoEntrenamiento;
    this._preparacionFisica = props.preparacionFisica;
    this._fechaInicioPropuesta = props.fechaInicioPropuesta;
    this._semanas = props.semanas;
    this._vigenciaPublicada = props.vigenciaPublicada;
    this._revision = props.revision;
    this._dias = props.dias;
    this._configuracionEstructuras = new Map<BloqueEstructura, ConfiguracionEstructura>();
    if (props.configuracionEstructuras) {
      for (const conf of props.configuracionEstructuras) {
        this._configuracionEstructuras.set(conf.estructura, conf);
      }
    }
    this._publicadoEn = props.publicadoEn;
  }

  public static crearBorrador(datos: DatosCrearBorradorPlan): PlanEntrenamiento {
    const idLimpio = (datos.id ?? '').trim();
    const alumnoIdLimpio = (datos.alumnoId ?? '').trim();
    const autorIdLimpio = (datos.autorId ?? '').trim();

    if (!idLimpio || !alumnoIdLimpio || !autorIdLimpio) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'El plan requiere identificador propio, alumno titular y profesor autor.',
      );
    }

    const tieneOcurrenciasIndividuales = (datos.dias ?? []).some((d) =>
      d.ocurrencias.some((oc) => oc.bloque === null && oc.datosBorrador?.cantidadSeries != null),
    );
    const modalidad =
      datos.modalidad ??
      (tieneOcurrenciasIndividuales ? ModalidadPlan.INDIVIDUAL : ModalidadPlan.CIRCUITO_SEMANAL);
    const nombre = PlanEntrenamiento.validarNombreOpcional(datos.nombre);
    const objetivo = PlanEntrenamiento.validarObjetivoOpcional(datos.objetivoEntrenamiento);
    const preparacion = PlanEntrenamiento.validarPreparacionOpcional(datos.preparacionFisica);
    const fechaInicioPropuesta = PlanEntrenamiento.validarFechaInicioOpcional(
      datos.fechaInicioPropuesta,
    );
    const semanas = PlanEntrenamiento.validarSemanasOpcional(datos.semanas);
    const duracionSemanas = semanas ?? 4;

    const diasIniciales = datos.dias ? [...datos.dias] : [];
    if (diasIniciales.length > 5) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'El plan no puede tener más de 5 días de entrenamiento.',
      );
    }
    diasIniciales.forEach((d, idx) => d.actualizarOrdenInterno(idx + 1));

    const configsEstructuras: ConfiguracionEstructura[] = [];
    if (modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      if (datos.configuracionEstructuras && datos.configuracionEstructuras.length > 0) {
        for (const c of datos.configuracionEstructuras) {
          configsEstructuras.push(ConfiguracionEstructura.crear(c, duracionSemanas));
        }
      } else {
        for (const bloque of BLOQUES_ESTRUCTURA_VALIDOS) {
          configsEstructuras.push(
            ConfiguracionEstructura.crear({ estructura: bloque }, duracionSemanas),
          );
        }
      }
    }

    return new PlanEntrenamiento({
      id: idLimpio,
      seriePlanId: idLimpio,
      versionNumero: 1,
      planBaseId: null,
      reemplazadoPorPlanId: null,
      reemplazadoEn: null,
      motivoActualizacion: null,
      alumnoId: alumnoIdLimpio,
      autorId: autorIdLimpio,
      modalidad,
      estado: EstadoPlan.BORRADOR,
      nombre,
      objetivoEntrenamiento: objetivo,
      preparacionFisica: preparacion,
      fechaInicioPropuesta,
      semanas,
      vigenciaPublicada: null,
      revision: 1,
      dias: diasIniciales,
      configuracionEstructuras: configsEstructuras,
      publicadoEn: null,
    });
  }

  /**
   * Crea un borrador de actualización (nueva versión) a partir de una versión publicada vigente o futura,
   * copiando íntegramente días, ejercicios, estructuras, prescripciones semanales, pausas y calentamiento.
   * No reactiva planes vencidos ni permite bifurcar desde una versión ya reemplazada.
   */
  public static crearBorradorActualizacion(
    datos: DatosCrearBorradorActualizacion,
  ): PlanEntrenamiento {
    const idLimpio = (datos.id ?? '').trim();
    const autorIdLimpio = (datos.autorId ?? '').trim();
    const base = datos.planBase;

    if (!idLimpio || !autorIdLimpio) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'El borrador de actualización requiere identificador y profesor autor.',
      );
    }

    if (base.estado !== EstadoPlan.PUBLICADO || !base.vigenciaPublicada) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'Solo se puede crear una actualización a partir de un plan publicado.',
      );
    }

    if (base.estaReemplazado) {
      throw new ErrorDominioPlan(
        'PLAN_VERSION_DESACTUALIZADA',
        'Esta versión del plan ya fue reemplazada por una versión más reciente. Actualizá la vista y modificá la versión vigente.',
      );
    }

    const condicion = base.vigenciaPublicada.condicionVigencia(datos.fechaActualArgentina);
    if (condicion === CondicionVigenciaPlan.VENCIDO) {
      throw new ErrorDominioPlan(
        'PLAN_VENCIDO_NO_MODIFICABLE',
        'No se puede modificar un plan vencido. Para un nuevo período creá un plan nuevo.',
      );
    }

    const duracionSemanas = base.vigenciaPublicada.semanas;
    const esCircuito = base.modalidad === ModalidadPlan.CIRCUITO_SEMANAL;

    const diasCopiados = base.dias.map((diaBase, idxDia) => {
      const nuevoDiaId = datos.generarIdDia();

      const ocurrenciasCopiadas = diaBase.ocurrencias.map((ocBase, idxOc) => {
        const ficha = ocBase.fichaPublicada;
        const presc = ocBase.prescripcionPublicada;
        const datosBorrador = DatosPrescripcionBorrador.crear({
          modalidadReferencia: ficha?.modalidad ?? ocBase.datosBorrador.modalidadReferencia,
          admiteCargaReferencia: ficha?.admiteCarga ?? ocBase.datosBorrador.admiteCargaReferencia,
          convencionCargaReferencia:
            ficha?.convencionCarga ?? ocBase.datosBorrador.convencionCargaReferencia,
          cantidadSeries: esCircuito
            ? null
            : (presc?.cantidadSeries ?? ocBase.datosBorrador.cantidadSeries),
          repeticionesPrescritas: esCircuito
            ? null
            : (presc?.repeticionesPrescritas ?? ocBase.datosBorrador.repeticionesPrescritas),
          segundosPrescritos: esCircuito
            ? null
            : (presc?.segundosPrescritos ?? ocBase.datosBorrador.segundosPrescritos),
          descansoSegundos: esCircuito
            ? null
            : (presc?.descansoSegundos ?? ocBase.datosBorrador.descansoSegundos),
          cargaKg: presc?.cargaKg?.valor ?? ocBase.datosBorrador.cargaKg?.valor ?? null,
        });

        return OcurrenciaPlan.crearEnBorrador({
          id: datos.generarIdOcurrencia(),
          ejercicioId: ocBase.ejercicioId,
          orden: idxOc + 1,
          seccion: SeccionDiaPlan.PRINCIPAL,
          bloque: ocBase.bloque,
          datosBorrador,
        });
      });

      const calentamientoCopiado = diaBase.calentamiento.map((calBase, idxCal) => {
        const ficha = calBase.fichaPublicada;
        const presc = calBase.prescripcionPublicada;
        const modalidadRef = ficha?.modalidad ?? calBase.datosBorrador.modalidadReferencia;
        const datosBorrador = DatosPrescripcionBorrador.crear({
          modalidadReferencia: modalidadRef,
          admiteCargaReferencia:
            ficha?.admiteCarga ?? calBase.datosBorrador.admiteCargaReferencia,
          convencionCargaReferencia:
            ficha?.convencionCarga ?? calBase.datosBorrador.convencionCargaReferencia,
          cantidadSeries: presc?.cantidadSeries ?? calBase.datosBorrador.cantidadSeries,
          repeticionesPrescritas:
            modalidadRef === ModalidadEjercicio.REPETICIONES
              ? (presc?.repeticionesPrescritas ?? calBase.datosBorrador.repeticionesPrescritas)
              : null,
          segundosPrescritos:
            modalidadRef === ModalidadEjercicio.TIEMPO
              ? (presc?.segundosPrescritos ?? calBase.datosBorrador.segundosPrescritos)
              : null,
          descansoSegundos: null,
          cargaKg: null,
        });

        return OcurrenciaPlan.crearEnBorrador({
          id: datos.generarIdOcurrencia(),
          ejercicioId: calBase.ejercicioId,
          orden: idxCal + 1,
          seccion: SeccionDiaPlan.CALENTAMIENTO,
          bloque: null,
          notaCalentamiento: calBase.notaCalentamiento,
          datosBorrador,
        });
      });

      return DiaPlan.crear(nuevoDiaId, idxDia + 1, ocurrenciasCopiadas, calentamientoCopiado);
    });

    const configsCopiadas: ConfiguracionEstructura[] = [];
    if (esCircuito) {
      for (const confBase of base.configuracionEstructuras) {
        configsCopiadas.push(
          ConfiguracionEstructura.crear(
            {
              estructura: confBase.estructura,
              micropausaSegundos: confBase.micropausaSegundos,
              macropausaSegundos: confBase.macropausaSegundos,
              semanas: confBase.semanas.map((s) => ({
                semana: s.semana,
                vueltas: s.vueltas,
                repeticiones: s.repeticiones,
                segundos: s.segundos,
                rirObjetivo: s.rirObjetivo,
              })),
            },
            duracionSemanas,
          ),
        );
      }
      if (configsCopiadas.length === 0) {
        for (const bloque of BLOQUES_ESTRUCTURA_VALIDOS) {
          configsCopiadas.push(
            ConfiguracionEstructura.crear({ estructura: bloque }, duracionSemanas),
          );
        }
      }
    }

    return new PlanEntrenamiento({
      id: idLimpio,
      seriePlanId: base.seriePlanId,
      versionNumero: base.versionNumero + 1,
      planBaseId: base.id,
      reemplazadoPorPlanId: null,
      reemplazadoEn: null,
      motivoActualizacion: null,
      alumnoId: base.alumnoId,
      autorId: autorIdLimpio,
      modalidad: base.modalidad,
      estado: EstadoPlan.BORRADOR,
      nombre: base.nombre,
      objetivoEntrenamiento: base.objetivoEntrenamiento,
      preparacionFisica: base.preparacionFisica,
      fechaInicioPropuesta: base.vigenciaPublicada.fechaInicio,
      semanas: duracionSemanas,
      vigenciaPublicada: null,
      revision: 1,
      dias: diasCopiados,
      configuracionEstructuras: configsCopiadas,
      publicadoEn: null,
    });
  }

  public static reconstruir(props: PropiedadesPlanEntrenamiento): PlanEntrenamiento {
    const idLimpio = (props.id ?? '').trim();
    const alumnoIdLimpio = (props.alumnoId ?? '').trim();
    const autorIdLimpio = (props.autorId ?? '').trim();

    if (!idLimpio || !alumnoIdLimpio || !autorIdLimpio) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'Identificadores persistidos de PlanEntrenamiento inválidos.',
      );
    }

    const modalidad = props.modalidad ?? ModalidadPlan.INDIVIDUAL;
    const duracionSemanas = props.semanas ?? 4;
    const configuracionEstructuras = props.configuracionEstructuras
      ? [...props.configuracionEstructuras]
      : [];

    if (modalidad === ModalidadPlan.CIRCUITO_SEMANAL && configuracionEstructuras.length === 0) {
      for (const bloque of BLOQUES_ESTRUCTURA_VALIDOS) {
        configuracionEstructuras.push(
          ConfiguracionEstructura.crear({ estructura: bloque }, duracionSemanas),
        );
      }
    }

    return new PlanEntrenamiento({
      ...props,
      id: idLimpio,
      alumnoId: alumnoIdLimpio,
      autorId: autorIdLimpio,
      modalidad,
      configuracionEstructuras,
      dias: [...props.dias].sort((a, b) => a.orden - b.orden),
    });
  }

  /**
   * Define o actualiza los textos y parámetros generales del borrador (DOC-03-DOM §4.1).
   */
  public definirObjetivo(datos: {
    nombre?: string | null;
    objetivoEntrenamiento?: string | null;
    preparacionFisica?: string | null;
    fechaInicioPropuesta?: string | null;
    semanas?: number | null;
  }): void {
    this.asegurarEnBorrador();

    if (datos.nombre !== undefined) {
      this._nombre = PlanEntrenamiento.validarNombreOpcional(datos.nombre);
    }
    if (datos.objetivoEntrenamiento !== undefined) {
      this._objetivoEntrenamiento = PlanEntrenamiento.validarObjetivoOpcional(
        datos.objetivoEntrenamiento,
      );
    }
    if (datos.preparacionFisica !== undefined) {
      this._preparacionFisica = PlanEntrenamiento.validarPreparacionOpcional(
        datos.preparacionFisica,
      );
    }
    if (datos.fechaInicioPropuesta !== undefined) {
      this._fechaInicioPropuesta = PlanEntrenamiento.validarFechaInicioOpcional(
        datos.fechaInicioPropuesta,
      );
    }
    if (datos.semanas !== undefined) {
      this._semanas = PlanEntrenamiento.validarSemanasOpcional(datos.semanas);
    }
  }

  public agregarDia(idDia: string): DiaPlan {
    this.asegurarEnBorrador();

    if (this._dias.length >= 5) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'El plan admite como máximo 5 días de entrenamiento (MR-08).',
      );
    }

    if (this._dias.some((d) => d.id === idDia)) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `Ya existe un día con el identificador "${idDia}" en el plan.`,
      );
    }

    const nuevoDia = DiaPlan.crear(idDia, this._dias.length + 1, []);
    this._dias.push(nuevoDia);
    return nuevoDia;
  }

  public quitarDia(idDia: string): void {
    this.asegurarEnBorrador();

    const idx = this._dias.findIndex((d) => d.id === idDia);
    if (idx === -1) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `El día "${idDia}" no pertenece a este plan.`,
      );
    }

    this._dias.splice(idx, 1);
    this._dias.forEach((d, i) => d.actualizarOrdenInterno(i + 1));
  }

  public ordenarDias(idsDiasEnOrden: string[]): void {
    this.asegurarEnBorrador();

    if (idsDiasEnOrden.length !== this._dias.length) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'El reordenamiento de días debe incluir exactamente todos los días del plan.',
      );
    }

    const mapa = new Map<string, DiaPlan>();
    for (const d of this._dias) {
      mapa.set(d.id, d);
    }

    const reordenados: DiaPlan[] = [];
    const vistos = new Set<string>();

    for (const id of idsDiasEnOrden) {
      const dia = mapa.get(id);
      if (!dia || vistos.has(id)) {
        throw new ErrorDominioPlan(
          'ESTRUCTURA_PLAN_INVALIDA',
          'Identificadores de días inválidos o duplicados al reordenar el plan.',
        );
      }
      vistos.add(id);
      reordenados.push(dia);
    }

    reordenados.forEach((d, idx) => d.actualizarOrdenInterno(idx + 1));
    this._dias = reordenados;
  }

  public agregarOcurrencia(
    idDia: string,
    params: {
      idOcurrencia: string;
      ejercicio: Ejercicio;
      datosPrescripcion?: Omit<
        EntradaDatosPrescripcionBorrador,
        'modalidadReferencia' | 'admiteCargaReferencia' | 'convencionCargaReferencia'
      >;
    },
  ): OcurrenciaPlan {
    this.asegurarEnBorrador();

    if (!params.ejercicio.activo) {
      throw new ErrorDominioPlan(
        'EJERCICIO_INACTIVO_EN_PLAN',
        `El ejercicio "${params.ejercicio.nombre}" se encuentra desactivado y no puede incorporarse a un plan.`,
      );
    }

    const dia = this.obtenerDiaInterno(idDia);
    const datosBorrador = DatosPrescripcionBorrador.crear({
      modalidadReferencia: params.ejercicio.modalidad,
      admiteCargaReferencia: params.ejercicio.admiteCarga,
      convencionCargaReferencia: params.ejercicio.convencionCarga,
      cantidadSeries: params.datosPrescripcion?.cantidadSeries ?? null,
      repeticionesPrescritas: params.datosPrescripcion?.repeticionesPrescritas ?? null,
      segundosPrescritos: params.datosPrescripcion?.segundosPrescritos ?? null,
      descansoSegundos: params.datosPrescripcion?.descansoSegundos ?? null,
      cargaKg: params.datosPrescripcion?.cargaKg ?? null,
    });

    return dia.agregarOcurrenciaInterno({
      idOcurrencia: params.idOcurrencia,
      ejercicioId: params.ejercicio.id,
      datosBorrador,
    });
  }

  public quitarOcurrencia(idDia: string, idOcurrencia: string): void {
    this.asegurarEnBorrador();
    const dia = this.obtenerDiaInterno(idDia);
    dia.quitarOcurrenciaInterno(idOcurrencia);
  }

  public ordenarOcurrencias(idDia: string, idsOcurrenciasEnOrden: string[]): void {
    this.asegurarEnBorrador();
    const dia = this.obtenerDiaInterno(idDia);
    dia.ordenarOcurrenciasInterno(idsOcurrenciasEnOrden);
  }

  public definirPrescripcion(
    idDia: string,
    idOcurrencia: string,
    datosPrescripcion: DatosPrescripcionBorrador,
  ): void {
    this.asegurarEnBorrador();
    const dia = this.obtenerDiaInterno(idDia);
    dia.definirPrescripcionInterno(idOcurrencia, datosPrescripcion);
  }

  /**
   * Actualiza de forma atómica el borrador verificando la revisión esperada (MCA-04.5, MR-17)
   * e incrementando la revisión del agregado.
   */
  public actualizarBorrador(datos: DatosActualizarBorradorPlan): void {
    this.asegurarEnBorrador();

    if (
      typeof datos.revisionEsperada !== 'number' ||
      !Number.isInteger(datos.revisionEsperada) ||
      datos.revisionEsperada !== this._revision
    ) {
      throw new ErrorDominioPlan(
        'CONFLICTO_REVISION_PLAN',
        'El borrador fue modificado desde otra pantalla o sesión. Recargá el plan para ver los últimos cambios antes de volver a guardar.',
      );
    }

    let nuevaModalidad = this._modalidad;
    if (datos.modalidad !== undefined) {
      if (
        datos.modalidad !== ModalidadPlan.INDIVIDUAL &&
        datos.modalidad !== ModalidadPlan.CIRCUITO_SEMANAL
      ) {
        throw new ErrorDominioPlan('MODALIDAD_PLAN_INVALIDA', 'Modalidad de plan inválida.');
      }
      if (
        this._modalidad === ModalidadPlan.CIRCUITO_SEMANAL &&
        datos.modalidad === ModalidadPlan.INDIVIDUAL
      ) {
        throw new ErrorDominioPlan(
          'MODALIDAD_PLAN_INVALIDA',
          'No se permite revertir un plan en circuito a la modalidad individual legada.',
        );
      }
      nuevaModalidad = datos.modalidad;
    }

    const nuevoNombre =
      datos.nombre !== undefined
        ? PlanEntrenamiento.validarNombreOpcional(datos.nombre)
        : this._nombre;
    const nuevoObjetivo =
      datos.objetivoEntrenamiento !== undefined
        ? PlanEntrenamiento.validarObjetivoOpcional(datos.objetivoEntrenamiento)
        : this._objetivoEntrenamiento;
    const nuevaPreparacion =
      datos.preparacionFisica !== undefined
        ? PlanEntrenamiento.validarPreparacionOpcional(datos.preparacionFisica)
        : this._preparacionFisica;
    const nuevaFechaInicio =
      datos.fechaInicioPropuesta !== undefined
        ? PlanEntrenamiento.validarFechaInicioOpcional(datos.fechaInicioPropuesta)
        : this._fechaInicioPropuesta;
    const nuevasSemanas =
      datos.semanas !== undefined
        ? PlanEntrenamiento.validarSemanasOpcional(datos.semanas)
        : this._semanas;

    if (this._planBaseId !== null) {
      if (nuevaFechaInicio !== this._fechaInicioPropuesta || nuevasSemanas !== this._semanas) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          'En un borrador de actualización se conservan la fecha de inicio y la duración en semanas de la versión publicada.',
        );
      }
    }

    const duracionSemanas = nuevasSemanas ?? this._semanas ?? 4;

    let nuevosDias: DiaPlan[] = this._dias;

    const esCircuito = nuevaModalidad === ModalidadPlan.CIRCUITO_SEMANAL;

    if (datos.dias !== undefined) {
      if (!Array.isArray(datos.dias) || datos.dias.length > 5) {
        throw new ErrorDominioPlan(
          'ESTRUCTURA_PLAN_INVALIDA',
          'Un plan en borrador puede contener entre 0 y 5 días de entrenamiento.',
        );
      }

      const idsDiasVistos = new Set<string>();
      const idsOcurrenciasVistos = new Set<string>();
      const ocurrenciasPreviasPorId = new Map<string, OcurrenciaPlan>();
      const calentamientoPrevioPorId = new Map<string, OcurrenciaPlan>();
      for (const diaPrevio of this._dias) {
        for (const ocPrevia of diaPrevio.ocurrencias) {
          ocurrenciasPreviasPorId.set(ocPrevia.id, ocPrevia);
        }
        for (const calPrevia of diaPrevio.calentamiento) {
          calentamientoPrevioPorId.set(calPrevia.id, calPrevia);
        }
      }

      nuevosDias = datos.dias.map((diaInput, idxDia) => {
        const idDiaLimpio = (diaInput.id ?? '').trim();
        if (!idDiaLimpio || idsDiasVistos.has(idDiaLimpio)) {
          throw new ErrorDominioPlan(
            'ESTRUCTURA_PLAN_INVALIDA',
            'Cada día del plan debe tener un identificador único.',
          );
        }
        idsDiasVistos.add(idDiaLimpio);

        if (!Array.isArray(diaInput.ocurrencias)) {
          throw new ErrorDominioPlan(
            'ESTRUCTURA_PLAN_INVALIDA',
            `Las ocurrencias del Día ${idxDia + 1} no tienen un formato válido.`,
          );
        }

        const ocurrenciasDia = diaInput.ocurrencias.map((ocInput, idxOc) => {
          const idOcLimpio = (ocInput.id ?? '').trim();
          if (!idOcLimpio || idsOcurrenciasVistos.has(idOcLimpio)) {
            throw new ErrorDominioPlan(
              'ESTRUCTURA_PLAN_INVALIDA',
              'Cada ocurrencia del plan debe tener un identificador único.',
            );
          }
          idsOcurrenciasVistos.add(idOcLimpio);

          const ocPrevia = ocurrenciasPreviasPorId.get(idOcLimpio);
          const esNuevaIncorporacion = !ocPrevia || ocPrevia.ejercicioId !== ocInput.ejercicio.id;

          if (esNuevaIncorporacion && !ocInput.ejercicio.activo) {
            throw new ErrorDominioPlan(
              'EJERCICIO_INACTIVO_EN_PLAN',
              `El ejercicio "${ocInput.ejercicio.nombre}" se encuentra desactivado y no puede agregarse al borrador.`,
            );
          }

          const modalidadRef = ocPrevia
            ? ocPrevia.datosBorrador.modalidadReferencia
            : ocInput.ejercicio.modalidad;
          const admiteCargaRef = ocPrevia
            ? ocPrevia.datosBorrador.admiteCargaReferencia
            : ocInput.ejercicio.admiteCarga;
          const convencionRef = ocPrevia
            ? ocPrevia.datosBorrador.convencionCargaReferencia
            : ocInput.ejercicio.convencionCarga;

          const datosBorrador = DatosPrescripcionBorrador.crear({
            modalidadReferencia: modalidadRef,
            admiteCargaReferencia: admiteCargaRef,
            convencionCargaReferencia: convencionRef,
            cantidadSeries: esCircuito ? null : (ocInput.datosPrescripcion?.cantidadSeries ?? null),
            repeticionesPrescritas: esCircuito
              ? null
              : (ocInput.datosPrescripcion?.repeticionesPrescritas ?? null),
            segundosPrescritos: esCircuito
              ? null
              : (ocInput.datosPrescripcion?.segundosPrescritos ?? null),
            descansoSegundos: esCircuito
              ? null
              : (ocInput.datosPrescripcion?.descansoSegundos ?? null),
            cargaKg: ocInput.datosPrescripcion?.cargaKg ?? null,
          });

          let bloque = ocInput.bloque ?? ocPrevia?.bloque ?? null;
          if (esCircuito && !bloque) {
            bloque = BloqueEstructura.E1;
          }

          return OcurrenciaPlan.crearEnBorrador({
            id: idOcLimpio,
            ejercicioId: ocInput.ejercicio.id,
            orden: idxOc + 1,
            seccion: SeccionDiaPlan.PRINCIPAL,
            bloque,
            datosBorrador,
          });
        });

        const calentamientoInput = diaInput.calentamiento ?? [];
        if (!Array.isArray(calentamientoInput)) {
          throw new ErrorDominioPlan(
            'ESTRUCTURA_PLAN_INVALIDA',
            `La sección de calentamiento del Día ${idxDia + 1} no tiene un formato válido.`,
          );
        }

        const calentamientoDia = calentamientoInput.map((calInput, idxCal) => {
          const idCalLimpio = (calInput.id ?? '').trim();
          if (!idCalLimpio || idsOcurrenciasVistos.has(idCalLimpio)) {
            throw new ErrorDominioPlan(
              'ESTRUCTURA_PLAN_INVALIDA',
              'Cada ocurrencia de calentamiento del plan debe tener un identificador único.',
            );
          }
          idsOcurrenciasVistos.add(idCalLimpio);

          const calPrevia = calentamientoPrevioPorId.get(idCalLimpio);
          const esNuevaIncorporacion =
            !calPrevia || calPrevia.ejercicioId !== calInput.ejercicio.id;

          if (esNuevaIncorporacion && !calInput.ejercicio.activo) {
            throw new ErrorDominioPlan(
              'EJERCICIO_INACTIVO_EN_PLAN',
              `El ejercicio "${calInput.ejercicio.nombre}" se encuentra desactivado y no puede agregarse al calentamiento del borrador.`,
            );
          }

          const modalidadRef = calPrevia
            ? calPrevia.datosBorrador.modalidadReferencia
            : calInput.ejercicio.modalidad;
          const admiteCargaRef = calPrevia
            ? calPrevia.datosBorrador.admiteCargaReferencia
            : calInput.ejercicio.admiteCarga;
          const convencionRef = calPrevia
            ? calPrevia.datosBorrador.convencionCargaReferencia
            : calInput.ejercicio.convencionCarga;

          const datosBorrador = DatosPrescripcionBorrador.crear({
            modalidadReferencia: modalidadRef,
            admiteCargaReferencia: admiteCargaRef,
            convencionCargaReferencia: convencionRef,
            cantidadSeries: calInput.datosPrescripcion?.cantidadSeries ?? null,
            repeticionesPrescritas:
              modalidadRef === ModalidadEjercicio.REPETICIONES
                ? (calInput.datosPrescripcion?.repeticionesPrescritas ?? null)
                : null,
            segundosPrescritos:
              modalidadRef === ModalidadEjercicio.TIEMPO
                ? (calInput.datosPrescripcion?.segundosPrescritos ?? null)
                : null,
            descansoSegundos: null,
            cargaKg: null,
          });

          return OcurrenciaPlan.crearEnBorrador({
            id: idCalLimpio,
            ejercicioId: calInput.ejercicio.id,
            orden: idxCal + 1,
            seccion: SeccionDiaPlan.CALENTAMIENTO,
            bloque: null,
            notaCalentamiento: calInput.notaCalentamiento ?? null,
            datosBorrador,
          });
        });

        return DiaPlan.crear(idDiaLimpio, idxDia + 1, ocurrenciasDia, calentamientoDia);
      });
    } else if (
      this._modalidad === ModalidadPlan.INDIVIDUAL &&
      nuevaModalidad === ModalidadPlan.CIRCUITO_SEMANAL
    ) {
      nuevosDias = this._dias.map((dia) => {
        const ocurrenciasDia = dia.ocurrencias.map((oc) => {
          const datosBorrador = DatosPrescripcionBorrador.crear({
            modalidadReferencia: oc.datosBorrador.modalidadReferencia,
            admiteCargaReferencia: oc.datosBorrador.admiteCargaReferencia,
            convencionCargaReferencia: oc.datosBorrador.convencionCargaReferencia,
            cantidadSeries: null,
            repeticionesPrescritas: null,
            segundosPrescritos: null,
            descansoSegundos: null,
            cargaKg: oc.datosBorrador.cargaKg?.valor ?? null,
          });
          return OcurrenciaPlan.crearEnBorrador({
            id: oc.id,
            ejercicioId: oc.ejercicioId,
            orden: oc.orden,
            seccion: SeccionDiaPlan.PRINCIPAL,
            bloque: oc.bloque ?? BloqueEstructura.E1,
            datosBorrador,
          });
        });
        return DiaPlan.crear(dia.id, dia.orden, ocurrenciasDia, [...dia.calentamiento]);
      });
    }

    if (nuevaModalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      if (datos.configuracionEstructuras !== undefined) {
        for (const confInput of datos.configuracionEstructuras) {
          const conf = ConfiguracionEstructura.crear(confInput, duracionSemanas);
          this._configuracionEstructuras.set(conf.estructura, conf);
        }
        for (const b of BLOQUES_ESTRUCTURA_VALIDOS) {
          if (!this._configuracionEstructuras.has(b)) {
            this._configuracionEstructuras.set(
              b,
              ConfiguracionEstructura.crear({ estructura: b }, duracionSemanas),
            );
          }
        }
      } else if (this._configuracionEstructuras.size === 0) {
        for (const b of BLOQUES_ESTRUCTURA_VALIDOS) {
          this._configuracionEstructuras.set(
            b,
            ConfiguracionEstructura.crear({ estructura: b }, duracionSemanas),
          );
        }
      } else if (nuevasSemanas !== undefined && nuevasSemanas !== this._semanas) {
        for (const [bloque, conf] of this._configuracionEstructuras.entries()) {
          const semEntradas = conf.semanas.map((s) => ({
            semana: s.semana,
            vueltas: s.vueltas,
            repeticiones: s.repeticiones,
            segundos: s.segundos,
            rirObjetivo: s.rirObjetivo,
          }));
          this._configuracionEstructuras.set(
            bloque,
            ConfiguracionEstructura.crear(
              {
                estructura: bloque,
                micropausaSegundos: conf.micropausaSegundos,
                macropausaSegundos: conf.macropausaSegundos,
                semanas: semEntradas,
              },
              duracionSemanas,
            ),
          );
        }
      }
    }

    this._modalidad = nuevaModalidad;
    this._nombre = nuevoNombre;
    this._objetivoEntrenamiento = nuevoObjetivo;
    this._preparacionFisica = nuevaPreparacion;
    this._fechaInicioPropuesta = nuevaFechaInicio;
    this._semanas = nuevasSemanas;
    this._dias = nuevosDias;
    this._revision += 1;
  }

  /**
   * Publica el plan validando toda su estructura, fechas de vigencia en Argentina, no superposición
   * con otros planes publicados del alumno y compatibilidad/actividad de todos los ejercicios del catálogo,
   * copiando una FichaEjercicio y Prescripcion inmutable en cada ocurrencia (HU-05: MCA-05.1 a MCA-05.5, MR-08 a MR-10).
   */
  public publicar(datos: DatosPublicarPlan): void {
    if (this._estado === EstadoPlan.PUBLICADO) {
      const inicioSolicitado =
        datos.fechaInicio !== undefined && datos.fechaInicio !== null && datos.fechaInicio !== ''
          ? datos.fechaInicio.trim()
          : this._vigenciaPublicada?.fechaInicio;
      const semanasSolicitadas =
        datos.semanas !== undefined && datos.semanas !== null
          ? datos.semanas
          : this._vigenciaPublicada?.semanas;

      if (
        inicioSolicitado !== this._vigenciaPublicada?.fechaInicio ||
        semanasSolicitadas !== this._vigenciaPublicada?.semanas
      ) {
        throw new ErrorDominioPlan(
          'PLAN_PUBLICADO_INMUTABLE',
          'El plan ya se encuentra publicado y es inmutable: no se pueden modificar sus fechas ni contenido (MCA-05.4, MR-10).',
        );
      }

      // Idempotencia de publicación repetida del mismo plan ya publicado (MCA-05.5, MR-09)
      return;
    }

    if (
      datos.revisionEsperada !== undefined &&
      datos.revisionEsperada !== null &&
      datos.revisionEsperada !== this._revision
    ) {
      throw new ErrorDominioPlan(
        'CONFLICTO_REVISION_PLAN',
        'El borrador fue modificado antes de publicar. Recargá el plan y revisá su contenido antes de confirmar la publicación.',
      );
    }

    if (!this._nombre || this._nombre.trim().length < 1 || this._nombre.trim().length > 100) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'Para publicar el plan es obligatorio definir su nombre (entre 1 y 100 caracteres).',
      );
    }

    if (
      !this._objetivoEntrenamiento ||
      this._objetivoEntrenamiento.trim().length < 1 ||
      this._objetivoEntrenamiento.trim().length > 500
    ) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'Para publicar el plan es obligatorio definir su objetivo de entrenamiento (entre 1 y 500 caracteres).',
      );
    }

    const esActualizacion = this._planBaseId !== null;
    let vigencia: VigenciaPlan;
    let motivoValidado: string | null = null;
    let planBaseValidado: PlanEntrenamiento | null = null;

    if (esActualizacion) {
      const base = datos.planBase ?? null;
      if (!base || base.id !== this._planBaseId || base.estado !== EstadoPlan.PUBLICADO) {
        throw new ErrorDominioPlan(
          'PLAN_VERSION_DESACTUALIZADA',
          'No se encontró la versión publicada base para esta actualización. Actualizá la vista y volvé a intentarlo.',
        );
      }
      if (base.estaReemplazado) {
        throw new ErrorDominioPlan(
          'PLAN_VERSION_DESACTUALIZADA',
          'Este borrador se creó sobre una versión anterior que ya fue reemplazada. Actualizá la vista y creá una modificación desde la versión vigente.',
        );
      }
      if (
        !base.vigenciaPublicada ||
        base.vigenciaPublicada.condicionVigencia(datos.fechaActualArgentina) ===
          CondicionVigenciaPlan.VENCIDO
      ) {
        throw new ErrorDominioPlan(
          'PLAN_VENCIDO_NO_MODIFICABLE',
          'No se puede publicar una actualización porque el plan base ya venció.',
        );
      }

      const motivoLimpio =
        typeof datos.motivoActualizacion === 'string' ? datos.motivoActualizacion.trim() : '';
      if (motivoLimpio.length < 3 || motivoLimpio.length > 300) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          'Para publicar una actualización debés indicar un motivo breve (entre 3 y 300 caracteres).',
        );
      }

      vigencia = VigenciaPlan.reconstruir(
        base.vigenciaPublicada.fechaInicio,
        base.vigenciaPublicada.semanas,
        base.vigenciaPublicada.fechaFin,
      );
      motivoValidado = motivoLimpio;
      planBaseValidado = base;
    } else {
      const fechaInicioFinal =
        datos.fechaInicio !== undefined && datos.fechaInicio !== null && datos.fechaInicio !== ''
          ? datos.fechaInicio
          : this._fechaInicioPropuesta;
      const semanasFinales =
        datos.semanas !== undefined && datos.semanas !== null ? datos.semanas : this._semanas;

      vigencia = VigenciaPlan.crearParaPublicacion(
        fechaInicioFinal,
        semanasFinales,
        datos.fechaActualArgentina,
      );
    }

    if (this._dias.length < 1 || this._dias.length > 5) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'Para publicar el plan debe contener entre 1 y 5 días de entrenamiento (MR-08, MCA-05.1).',
      );
    }

    for (const dia of this._dias) {
      if (dia.ocurrencias.length < 1) {
        throw new ErrorDominioPlan(
          'ESTRUCTURA_PLAN_INVALIDA',
          `El ${dia.etiqueta} debe contener al menos un ejercicio prescrito antes de publicar (MR-08, MCA-05.1).`,
        );
      }
    }

    // Validar solapamiento de vigencia con otros planes publicados diferentes del mismo alumno (MCA-05.3, MR-09)
    // Las versiones anteriores de la misma serie de plan no generan superposición con su actualización.
    for (const otroPlan of datos.planesPublicadosExistentes) {
      if (
        otroPlan.id === this._id ||
        otroPlan.seriePlanId === this._seriePlanId ||
        otroPlan.estado !== EstadoPlan.PUBLICADO ||
        otroPlan.estaReemplazado
      ) {
        continue;
      }
      const otraVigencia = otroPlan.vigenciaPublicada;
      if (otraVigencia && vigencia.seSuperponeCon(otraVigencia)) {
        throw new ErrorDominioPlan(
          'VIGENCIA_SUPERPUESTA',
          `El período solicitado (${vigencia.fechaInicio} al ${vigencia.fechaFin}) se superpone con el plan publicado "${otroPlan.nombre}" (${otraVigencia.fechaInicio} al ${otraVigencia.fechaFin}). Para otro período, elegí una fecha de inicio posterior al ${otraVigencia.fechaFin}.`,
        );
      }
    }

    if (this._modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      const bloquesUtilizadosPlan = new Set<BloqueEstructura>();

      for (const dia of this._dias) {
        const bloquesDia = dia.bloquesUtilizados();
        if (bloquesDia.length < 1 || bloquesDia.length > 3) {
          throw new ErrorDominioPlan(
            'ESTRUCTURA_PLAN_INVALIDA',
            `El ${dia.etiqueta} debe tener entre 1 y 3 estructuras (E1, E2, E3) para publicar.`,
          );
        }

        for (const oc of dia.ocurrencias) {
          if (!oc.bloque) {
            throw new ErrorDominioPlan(
              'ESTRUCTURA_PLAN_INVALIDA',
              `El ejercicio #${oc.orden} del ${dia.etiqueta} no tiene una estructura asignada.`,
            );
          }
        }

        for (const b of bloquesDia) {
          const ocsEnBloque = dia.ocurrenciasPorBloque(b);
          if (ocsEnBloque.length < 1) {
            throw new ErrorDominioPlan(
              'ESTRUCTURA_PLAN_INVALIDA',
              `La estructura ${b} en ${dia.etiqueta} debe contener al menos un ejercicio para publicar.`,
            );
          }
          bloquesUtilizadosPlan.add(b);
        }
      }

      // Validar configuraciones de todas las estructuras utilizadas en el plan
      for (const b of bloquesUtilizadosPlan) {
        const config = this._configuracionEstructuras.get(b);
        if (!config) {
          throw new ErrorDominioPlan(
            'PRESCRIPCION_INCOMPLETA',
            `Falta la configuración de la estructura ${b} en el plan.`,
          );
        }

        let tieneRepeticiones = false;
        let tieneTiempo = false;

        for (const dia of this._dias) {
          for (const oc of dia.ocurrenciasPorBloque(b)) {
            const ej = datos.ejerciciosPorId.get(oc.ejercicioId);
            if (ej) {
              if (ej.modalidad === ModalidadEjercicio.REPETICIONES) {
                tieneRepeticiones = true;
              } else if (ej.modalidad === ModalidadEjercicio.TIEMPO) {
                tieneTiempo = true;
              }
            }
          }
        }

        config.validarParaPublicar({
          cantidadSemanasPlan: vigencia.semanas,
          tieneRepeticiones,
          tieneTiempo,
        });
      }
    }

    // Validar todas las ocurrencias y construir copias inmutables antes de mutar el estado
    const consolidacionesPendientes: Array<{
      ocurrencia: OcurrenciaPlan;
      ficha: FichaEjercicio;
      prescripcion: Prescripcion;
    }> = [];

    for (const dia of this._dias) {
      for (const ocurrencia of dia.ocurrencias) {
        const ejercicio = datos.ejerciciosPorId.get(ocurrencia.ejercicioId);
        const etiquetaContexto = `${dia.etiqueta}, ejercicio #${ocurrencia.orden}`;

        if (!ejercicio) {
          throw new ErrorDominioPlan(
            'EJERCICIO_INACTIVO_EN_PLAN',
            `El ejercicio en ${etiquetaContexto} no existe en el catálogo.`,
          );
        }

        if (!ejercicio.activo) {
          throw new ErrorDominioPlan(
            'EJERCICIO_INACTIVO_EN_PLAN',
            `No se puede publicar el plan porque el ejercicio "${ejercicio.nombre}" (${etiquetaContexto}) fue desactivado en el catálogo. Reemplazalo o quitalo del borrador antes de publicar (MCA-03.5).`,
          );
        }

        const ficha = FichaEjercicio.desdeEjercicio(ejercicio);
        let prescripcion: Prescripcion;

        if (this._modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
          const bloque = ocurrencia.bloque!;
          const config = this._configuracionEstructuras.get(bloque);
          if (!config) {
            throw new ErrorDominioPlan(
              'PRESCRIPCION_INCOMPLETA',
              `Falta la configuración de la estructura ${bloque} en ${etiquetaContexto}.`,
            );
          }
          const sem1 = config.obtenerSemana(1);
          if (!sem1 || sem1.vueltas === null) {
            throw new ErrorDominioPlan(
              'PRESCRIPCION_INCOMPLETA',
              `Falta la prescripción de la Semana 1 para la estructura ${bloque} en ${etiquetaContexto}.`,
            );
          }

          prescripcion = Prescripcion.crear({
            modalidad: ficha.modalidad,
            admiteCarga: ficha.admiteCarga,
            convencionCarga: ficha.convencionCarga,
            cantidadSeries: sem1.vueltas,
            repeticionesPrescritas:
              ficha.modalidad === ModalidadEjercicio.REPETICIONES ? sem1.repeticiones : null,
            segundosPrescritos:
              ficha.modalidad === ModalidadEjercicio.TIEMPO ? sem1.segundos : null,
            descansoSegundos: config.micropausaSegundos ?? 0,
            cargaKg: ocurrencia.datosBorrador.cargaKg,
          });
        } else {
          prescripcion = ocurrencia.datosBorrador.construirPrescripcionCompletaParaPublicar(
            ficha,
            etiquetaContexto,
          );
        }

        consolidacionesPendientes.push({ ocurrencia, ficha, prescripcion });
      }

      // Validar y consolidar ejercicios opcionales de calentamiento del día (prescripción fija, sin carga ni RIR)
      for (const calentamiento of dia.calentamiento) {
        const ejercicio = datos.ejerciciosPorId.get(calentamiento.ejercicioId);
        const etiquetaContexto = `${dia.etiqueta}, calentamiento #${calentamiento.orden}`;

        if (!ejercicio) {
          throw new ErrorDominioPlan(
            'EJERCICIO_INACTIVO_EN_PLAN',
            `El ejercicio en ${etiquetaContexto} no existe en el catálogo.`,
          );
        }

        if (!ejercicio.activo) {
          throw new ErrorDominioPlan(
            'EJERCICIO_INACTIVO_EN_PLAN',
            `No se puede publicar el plan porque el ejercicio "${ejercicio.nombre}" (${etiquetaContexto}) fue desactivado en el catálogo. Reemplazalo o quitalo del borrador antes de publicar (MCA-03.5).`,
          );
        }

        const ficha = FichaEjercicio.desdeEjercicio(ejercicio);
        const borrador = calentamiento.datosBorrador;

        if (borrador.cantidadSeries === null || borrador.cantidadSeries < 1) {
          throw new ErrorDominioPlan(
            'PRESCRIPCION_INCOMPLETA',
            `Para publicar el plan es obligatorio definir las series de calentamiento en ${etiquetaContexto} ("${ficha.nombre}").`,
          );
        }

        if (
          ficha.modalidad === ModalidadEjercicio.REPETICIONES &&
          (borrador.repeticionesPrescritas === null || borrador.repeticionesPrescritas < 1)
        ) {
          throw new ErrorDominioPlan(
            'PRESCRIPCION_INCOMPLETA',
            `Para publicar el plan es obligatorio definir las repeticiones de calentamiento en ${etiquetaContexto} ("${ficha.nombre}").`,
          );
        }

        if (
          ficha.modalidad === ModalidadEjercicio.TIEMPO &&
          (borrador.segundosPrescritos === null || borrador.segundosPrescritos < 1)
        ) {
          throw new ErrorDominioPlan(
            'PRESCRIPCION_INCOMPLETA',
            `Para publicar el plan es obligatorio definir los segundos de calentamiento en ${etiquetaContexto} ("${ficha.nombre}").`,
          );
        }

        const prescripcion = Prescripcion.crear({
          modalidad: ficha.modalidad,
          admiteCarga: ficha.admiteCarga,
          convencionCarga: ficha.convencionCarga,
          cantidadSeries: borrador.cantidadSeries,
          repeticionesPrescritas:
            ficha.modalidad === ModalidadEjercicio.REPETICIONES
              ? borrador.repeticionesPrescritas
              : null,
          segundosPrescritos:
            ficha.modalidad === ModalidadEjercicio.TIEMPO ? borrador.segundosPrescritos : null,
          descansoSegundos: 0,
          cargaKg: null,
        });

        consolidacionesPendientes.push({ ocurrencia: calentamiento, ficha, prescripcion });
      }
    }

    for (const item of consolidacionesPendientes) {
      item.ocurrencia.consolidarPublicacionInterno(item.ficha, item.prescripcion);
    }

    if (planBaseValidado) {
      planBaseValidado.marcarReemplazado(this._id, datos.instantePublicacion);
      this._motivoActualizacion = motivoValidado;
    }

    this._fechaInicioPropuesta = vigencia.fechaInicio;
    this._semanas = vigencia.semanas;
    this._vigenciaPublicada = vigencia;
    this._estado = EstadoPlan.PUBLICADO;
    this._publicadoEn = datos.instantePublicacion;
    this._revision += 1;
  }

  public marcarReemplazado(nuevoPlanId: string, instante: Date): void {
    if (this._estado !== EstadoPlan.PUBLICADO) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'Solo una versión publicada del plan puede marcarse como reemplazada.',
      );
    }
    if (this._reemplazadoPorPlanId !== null) {
      throw new ErrorDominioPlan(
        'PLAN_VERSION_DESACTUALIZADA',
        'Esta versión del plan ya fue reemplazada anteriormente.',
      );
    }
    this._reemplazadoPorPlanId = nuevoPlanId;
    this._reemplazadoEn = instante;
  }

  private asegurarEnBorrador(): void {
    if (this._estado !== EstadoPlan.BORRADOR) {
      throw new ErrorDominioPlan(
        'PLAN_PUBLICADO_INMUTABLE',
        'El plan ya se encuentra publicado y es inmutable: no se puede editar su contenido ni sus fechas (MCA-05.4, MR-10).',
      );
    }
  }

  private obtenerDiaInterno(idDia: string): DiaPlan {
    const dia = this._dias.find((d) => d.id === idDia);
    if (!dia) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        `El día "${idDia}" no pertenece a este plan.`,
      );
    }
    return dia;
  }

  private static validarNombreOpcional(nombre: unknown): string | null {
    if (nombre === undefined || nombre === null) {
      return null;
    }
    if (typeof nombre !== 'string') {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'El nombre del plan debe ser texto válido de hasta 100 caracteres.',
      );
    }
    const limpio = nombre.trim();
    if (limpio.length === 0) {
      return null;
    }
    if (limpio.length > 100) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'El nombre del plan debe tener entre 1 y 100 caracteres tras recortar espacios (MR-07).',
      );
    }
    return limpio;
  }

  private static validarObjetivoOpcional(objetivo: unknown): string | null {
    if (objetivo === undefined || objetivo === null) {
      return null;
    }
    if (typeof objetivo !== 'string') {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'El objetivo de entrenamiento debe ser texto válido de hasta 500 caracteres.',
      );
    }
    const limpio = objetivo.trim();
    if (limpio.length === 0) {
      return null;
    }
    if (limpio.length > 500) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'El objetivo de entrenamiento debe tener entre 1 y 500 caracteres tras recortar espacios (MR-07).',
      );
    }
    return limpio;
  }

  private static validarPreparacionOpcional(preparacion: unknown): string | null {
    if (preparacion === undefined || preparacion === null) {
      return null;
    }
    if (typeof preparacion !== 'string') {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'La preparación física opcional debe ser texto válido de hasta 1000 caracteres.',
      );
    }
    const limpia = preparacion.trim();
    if (limpia.length === 0) {
      return null;
    }
    if (limpia.length > 1000) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'La preparación física opcional no puede superar los 1000 caracteres (MR-07).',
      );
    }
    return limpia;
  }

  private static validarFechaInicioOpcional(fecha: unknown): string | null {
    if (fecha === undefined || fecha === null || fecha === '') {
      return null;
    }
    if (!esFechaCalendarioValida(fecha)) {
      throw new ErrorDominioPlan(
        'FECHA_VIGENCIA_INVALIDA',
        'La fecha de inicio informada debe tener formato válido YYYY-MM-DD.',
      );
    }
    return fecha.trim();
  }

  private static validarSemanasOpcional(semanas: unknown): number | null {
    if (semanas === undefined || semanas === null || semanas === '') {
      return null;
    }
    if (typeof semanas !== 'number' || !Number.isInteger(semanas) || semanas < 1 || semanas > 4) {
      throw new ErrorDominioPlan(
        'ESTRUCTURA_PLAN_INVALIDA',
        'La duración del plan informada debe ser un número entero de 1 a 4 semanas (MR-08).',
      );
    }
    return semanas;
  }

  public obtenerIdsEjerciciosImplicados(): string[] {
    const ids = new Set<string>();
    for (const dia of this._dias) {
      for (const oc of dia.ocurrencias) {
        ids.add(oc.ejercicioId);
      }
      for (const cal of dia.calentamiento) {
        ids.add(cal.ejercicioId);
      }
    }
    return Array.from(ids).sort((a, b) => a.localeCompare(b));
  }

  public get id(): string {
    return this._id;
  }

  public get seriePlanId(): string {
    return this._seriePlanId;
  }

  public get versionNumero(): number {
    return this._versionNumero;
  }

  public get planBaseId(): string | null {
    return this._planBaseId;
  }

  public get reemplazadoPorPlanId(): string | null {
    return this._reemplazadoPorPlanId;
  }

  public get reemplazadoEn(): Date | null {
    return this._reemplazadoEn;
  }

  public get motivoActualizacion(): string | null {
    return this._motivoActualizacion;
  }

  public get esBorradorActualizacion(): boolean {
    return this._estado === EstadoPlan.BORRADOR && this._planBaseId !== null;
  }

  public get estaReemplazado(): boolean {
    return this._reemplazadoPorPlanId !== null;
  }

  public get alumnoId(): string {
    return this._alumnoId;
  }

  public get autorId(): string {
    return this._autorId;
  }

  public get estado(): EstadoPlan {
    return this._estado;
  }

  public get nombre(): string | null {
    return this._nombre;
  }

  public get objetivoEntrenamiento(): string | null {
    return this._objetivoEntrenamiento;
  }

  public get preparacionFisica(): string | null {
    return this._preparacionFisica;
  }

  public get fechaInicioPropuesta(): string | null {
    return this._fechaInicioPropuesta;
  }

  public get semanas(): number | null {
    return this._semanas;
  }

  public get vigenciaPublicada(): VigenciaPlan | null {
    return this._vigenciaPublicada;
  }

  public get revision(): number {
    return this._revision;
  }

  public get dias(): readonly DiaPlan[] {
    return [...this._dias];
  }

  public get modalidad(): ModalidadPlan {
    return this._modalidad;
  }

  public get configuracionEstructuras(): readonly ConfiguracionEstructura[] {
    return BLOQUES_ESTRUCTURA_VALIDOS.map((b) => this._configuracionEstructuras.get(b)).filter(
      (c): c is ConfiguracionEstructura => Boolean(c),
    );
  }

  public obtenerConfiguracionEstructura(bloque: BloqueEstructura): ConfiguracionEstructura | null {
    return this._configuracionEstructuras.get(bloque) ?? null;
  }

  public get publicadoEn(): Date | null {
    return this._publicadoEn;
  }
}
