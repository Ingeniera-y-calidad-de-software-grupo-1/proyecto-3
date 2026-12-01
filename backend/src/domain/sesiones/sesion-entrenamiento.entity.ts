import { BLOQUES_ESTRUCTURA_VALIDOS } from '../planes/bloque-estructura.enum';
import { CargaKg } from '../planes/carga-kg.vo';
import { EstadoPlan } from '../planes/estado-plan.enum';
import { ModalidadPlan } from '../planes/modalidad-plan.enum';
import { PlanEntrenamiento } from '../planes/plan-entrenamiento.entity';
import { CalentamientoEnSesion } from './calentamiento-en-sesion.entity';
import { ClasificadorEjecucion } from './clasificador-ejecucion.service';
import { EjercicioEnSesion } from './ejercicio-en-sesion.entity';
import { EncuestaWellness } from './encuesta-wellness.vo';
import { ErrorDominioSesion } from './errores-sesion';
import { EstadoSerie, esEstadoSerieValido } from './estado-serie.enum';
import { EstadoSesion, esEstadoSesionValido } from './estado-sesion.enum';
import { Motivo } from './motivo.vo';
import { PercepcionEsfuerzo } from './percepcion-esfuerzo.enum';
import { ResultadoSemaforo } from './resultado-semaforo.vo';

export interface EntradaSerieAvance {
  ordinal: number;
  estado: EstadoSerie;
  cumplioObjetivo?: boolean | null;
  cargaKg?: number | string | null;
  motivoOmision?: string | null;
}

export interface EntradaEjercicioAvance {
  ejercicioEnSesionId: string;
  series: EntradaSerieAvance[];
  percepcion?: PercepcionEsfuerzo | null;
}

export interface PropiedadesSesionEntrenamiento {
  id: string;
  alumnoId: string;
  planId: string;
  versionPlan: number;
  nombrePlan: string;
  diaPlanId: string;
  ordenDia: number;
  nombreDia: string;
  modalidad?: ModalidadPlan;
  semanaSeleccionada?: number | null;
  estado: EstadoSesion;
  revision: number;
  ejercicios: EjercicioEnSesion[];
  calentamiento?: CalentamientoEnSesion[];
  motivoCancelacion: Motivo | null;
  wellness?: EncuestaWellness | null;
  iniciadaEn: Date;
  actualizadaEn: Date;
  cerradaEn: Date | null;
}

/**
 * Raíz de agregado SesionEntrenamiento según HU-06, HU-07, MR-11..14, MR-17 y DOC-03-DOM §1.4 / §4.2 / §6.
 */
export class SesionEntrenamiento {
  private readonly _id: string;
  private readonly _alumnoId: string;
  private readonly _planId: string;
  private readonly _versionPlan: number;
  private readonly _nombrePlan: string;
  private readonly _diaPlanId: string;
  private readonly _ordenDia: number;
  private readonly _nombreDia: string;
  private readonly _modalidad: ModalidadPlan;
  private readonly _semanaSeleccionada: number | null;
  private _estado: EstadoSesion;
  private _revision: number;
  private readonly _ejercicios: EjercicioEnSesion[];
  private readonly _calentamiento: CalentamientoEnSesion[];
  private _motivoCancelacion: Motivo | null;
  private _wellness: EncuestaWellness | null;
  private readonly _iniciadaEn: Date;
  private _actualizadaEn: Date;
  private _cerradaEn: Date | null;

  private constructor(props: PropiedadesSesionEntrenamiento) {
    this._id = props.id;
    this._alumnoId = props.alumnoId;
    this._planId = props.planId;
    this._versionPlan = props.versionPlan;
    this._nombrePlan = props.nombrePlan;
    this._diaPlanId = props.diaPlanId;
    this._ordenDia = props.ordenDia;
    this._nombreDia = props.nombreDia;
    this._modalidad = props.modalidad ?? ModalidadPlan.INDIVIDUAL;
    this._semanaSeleccionada = props.semanaSeleccionada ?? null;
    this._estado = props.estado;
    this._revision = props.revision;
    this._ejercicios = props.ejercicios;
    this._calentamiento = props.calentamiento ?? [];
    this._motivoCancelacion = props.motivoCancelacion;
    this._wellness = props.wellness ?? null;
    this._iniciadaEn = props.iniciadaEn;
    this._actualizadaEn = props.actualizadaEn;
    this._cerradaEn = props.cerradaEn;
  }

  public static iniciarDesdeDiaPlan(params: {
    id: string;
    alumnoId: string;
    plan: PlanEntrenamiento;
    diaPlanId: string;
    semana?: number;
    wellness?: EncuestaWellness | null;
    fechaActualArgentina: string;
    generarIdEjercicioEnSesion: () => string;
    fechaInicio?: Date;
  }): SesionEntrenamiento {
    const idLimpio = (params.id ?? '').trim();
    const alumnoIdLimpio = (params.alumnoId ?? '').trim();
    const diaPlanIdLimpio = (params.diaPlanId ?? '').trim();

    if (!idLimpio || !alumnoIdLimpio || !diaPlanIdLimpio) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'Faltan identificadores obligatorios para iniciar la sesión de entrenamiento.',
      );
    }

    if (params.plan.alumnoId !== alumnoIdLimpio) {
      throw new ErrorDominioSesion(
        'PLAN_NO_VIGENTE_PARA_INICIAR',
        'El plan indicado no pertenece al alumno autenticado.',
      );
    }

    if (
      params.plan.estado !== EstadoPlan.PUBLICADO ||
      !params.plan.vigenciaPublicada ||
      !params.plan.vigenciaPublicada.estaVigente(params.fechaActualArgentina)
    ) {
      throw new ErrorDominioSesion(
        'PLAN_NO_VIGENTE_PARA_INICIAR',
        'Solo se puede iniciar un entrenamiento desde un plan publicado y vigente en la fecha actual.',
      );
    }

    const diaSeleccionado = params.plan.dias.find((d) => d.id === diaPlanIdLimpio);
    if (!diaSeleccionado) {
      throw new ErrorDominioSesion(
        'DIA_PLAN_NO_ENCONTRADO',
        'El día seleccionado no pertenece al plan de entrenamiento indicado.',
      );
    }

    if (diaSeleccionado.ocurrencias.length === 0) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'El día seleccionado no contiene ejercicios prescritos.',
      );
    }

    const ahora = params.fechaInicio ?? new Date();
    const calentamientoEnSesion = [...diaSeleccionado.calentamiento]
      .sort((a, b) => a.orden - b.orden)
      .map((cal, idx) =>
        CalentamientoEnSesion.crearDesdeOcurrenciaPublicada({
          id: params.generarIdEjercicioEnSesion(),
          ocurrencia: cal,
          orden: idx + 1,
        }),
      );

    if (params.plan.modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      if (
        params.semana === undefined ||
        params.semana === null ||
        !Number.isInteger(params.semana)
      ) {
        throw new ErrorDominioSesion(
          'DATOS_SESION_INVALIDOS',
          'Es obligatorio seleccionar la semana del plan para iniciar el entrenamiento.',
        );
      }

      const duracionMaxima = params.plan.semanas ?? 4;
      if (params.semana < 1 || params.semana > duracionMaxima) {
        throw new ErrorDominioSesion(
          'DATOS_SESION_INVALIDOS',
          `La semana seleccionada (${params.semana}) no es válida para este plan (1 a ${duracionMaxima}).`,
        );
      }

      const ejerciciosEnSesion: EjercicioEnSesion[] = [];
      let ordenSesion = 1;

      for (const bloque of BLOQUES_ESTRUCTURA_VALIDOS) {
        const ocsEnBloque = diaSeleccionado.ocurrenciasPorBloque(bloque);
        if (ocsEnBloque.length === 0) {
          continue;
        }

        const configEstructura = params.plan.obtenerConfiguracionEstructura(bloque);
        const prescripcionSemana = configEstructura?.obtenerSemana(params.semana) ?? null;

        const ocsOrdenadas = [...ocsEnBloque].sort((a, b) => a.orden - b.orden);
        for (const ocurrencia of ocsOrdenadas) {
          ejerciciosEnSesion.push(
            EjercicioEnSesion.crearDesdeOcurrenciaPublicada({
              id: params.generarIdEjercicioEnSesion(),
              ocurrencia,
              ordenSesion: ordenSesion++,
              prescripcionSemana,
              configuracionEstructura: configEstructura,
            }),
          );
        }
      }

      return new SesionEntrenamiento({
        id: idLimpio,
        alumnoId: alumnoIdLimpio,
        planId: params.plan.id,
        versionPlan: params.plan.revision,
        nombrePlan: params.plan.nombre ?? 'Plan de entrenamiento',
        diaPlanId: diaSeleccionado.id,
        ordenDia: diaSeleccionado.orden,
        nombreDia: diaSeleccionado.etiqueta,
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        semanaSeleccionada: params.semana,
        estado: EstadoSesion.EN_CURSO,
        revision: 1,
        ejercicios: ejerciciosEnSesion,
        calentamiento: calentamientoEnSesion,
        motivoCancelacion: null,
        wellness: params.wellness ?? null,
        iniciadaEn: ahora,
        actualizadaEn: ahora,
        cerradaEn: null,
      });
    }

    const ocurrenciasOrdenadas = [...diaSeleccionado.ocurrencias].sort((a, b) => a.orden - b.orden);
    const ejerciciosEnSesion = ocurrenciasOrdenadas.map((ocurrencia) =>
      EjercicioEnSesion.crearDesdeOcurrenciaPublicada({
        id: params.generarIdEjercicioEnSesion(),
        ocurrencia,
      }),
    );

    return new SesionEntrenamiento({
      id: idLimpio,
      alumnoId: alumnoIdLimpio,
      planId: params.plan.id,
      versionPlan: params.plan.revision,
      nombrePlan: params.plan.nombre ?? 'Plan de entrenamiento',
      diaPlanId: diaSeleccionado.id,
      ordenDia: diaSeleccionado.orden,
      nombreDia: diaSeleccionado.etiqueta,
      modalidad: ModalidadPlan.INDIVIDUAL,
      semanaSeleccionada: null,
      estado: EstadoSesion.EN_CURSO,
      revision: 1,
      ejercicios: ejerciciosEnSesion,
      calentamiento: calentamientoEnSesion,
      motivoCancelacion: null,
      wellness: params.wellness ?? null,
      iniciadaEn: ahora,
      actualizadaEn: ahora,
      cerradaEn: null,
    });
  }

  public static reconstruir(props: PropiedadesSesionEntrenamiento): SesionEntrenamiento {
    const idLimpio = (props.id ?? '').trim();
    const alumnoIdLimpio = (props.alumnoId ?? '').trim();
    const planIdLimpio = (props.planId ?? '').trim();
    const diaPlanIdLimpio = (props.diaPlanId ?? '').trim();

    if (!idLimpio || !alumnoIdLimpio || !planIdLimpio || !diaPlanIdLimpio) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'Faltan identificadores persistidos en la sesión de entrenamiento.',
      );
    }

    if (!esEstadoSesionValido(props.estado)) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'El estado persistido de la sesión no es válido.',
      );
    }

    if (!Number.isInteger(props.revision) || props.revision < 1) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'La revisión persistida de la sesión no es válida.',
      );
    }

    if (props.ejercicios.length === 0) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'La sesión reconstruida debe contener al menos un ejercicio.',
      );
    }

    const ejerciciosOrdenados = [...props.ejercicios].sort((a, b) => a.orden - b.orden);
    const calentamientoOrdenado = [...(props.calentamiento ?? [])].sort(
      (a, b) => a.orden - b.orden,
    );

    return new SesionEntrenamiento({
      ...props,
      id: idLimpio,
      alumnoId: alumnoIdLimpio,
      planId: planIdLimpio,
      diaPlanId: diaPlanIdLimpio,
      ejercicios: ejerciciosOrdenados,
      calentamiento: calentamientoOrdenado,
    });
  }

  public registrarSerieRealizada(params: {
    ejercicioEnSesionId: string;
    ordinal: number;
    cumplioObjetivo: boolean;
    cargaUtilizada?: CargaKg | null;
    fechaActualizacion?: Date;
  }): void {
    this.asegurarEnCurso();
    const ejercicio = this.obtenerEjercicioPorId(params.ejercicioEnSesionId);
    ejercicio.registrarSerieRealizada({
      ordinal: params.ordinal,
      cumplioObjetivo: params.cumplioObjetivo,
      cargaUtilizada: params.cargaUtilizada,
    });
    this._actualizadaEn = params.fechaActualizacion ?? new Date();
  }

  public omitirSerie(params: {
    ejercicioEnSesionId: string;
    ordinal: number;
    motivo: Motivo;
    fechaActualizacion?: Date;
  }): void {
    this.asegurarEnCurso();
    const ejercicio = this.obtenerEjercicioPorId(params.ejercicioEnSesionId);
    ejercicio.omitirSerie({
      ordinal: params.ordinal,
      motivo: params.motivo,
    });
    this._actualizadaEn = params.fechaActualizacion ?? new Date();
  }

  public informarPercepcion(params: {
    ejercicioEnSesionId: string;
    percepcion: PercepcionEsfuerzo | null;
    fechaActualizacion?: Date;
  }): void {
    this.asegurarEnCurso();
    const ejercicio = this.obtenerEjercicioPorId(params.ejercicioEnSesionId);
    ejercicio.informarPercepcion(params.percepcion);
    this._actualizadaEn = params.fechaActualizacion ?? new Date();
  }

  public guardarAvance(params: {
    revisionEsperada: number;
    ejercicios: EntradaEjercicioAvance[];
    fechaActualizacion?: Date;
  }): void {
    this.asegurarEnCurso();
    this.verificarRevisionEsperada(params.revisionEsperada);
    this.aplicarEntradasAvanceInterno(params.ejercicios);
    this._revision += 1;
    this._actualizadaEn = params.fechaActualizacion ?? new Date();
  }

  /**
   * Finaliza la sesión verificando las reglas de MR-13 y MCA-07.3:
   * - Cero series en estado PENDIENTE.
   * - Al menos una serie REALIZADA en toda la sesión.
   * - PercepcionEsfuerzo informada en cada EjercicioEnSesion que tenga al menos una serie REALIZADA.
   *
   * Es idempotente si la sesión ya se encuentra FINALIZADA (retorna false).
   */
  public finalizar(params?: {
    revisionEsperada?: number;
    ejercicios?: EntradaEjercicioAvance[];
    fechaCierre?: Date;
  }): boolean {
    if (this._estado === EstadoSesion.FINALIZADA) {
      return false;
    }

    if (this._estado === EstadoSesion.CANCELADA) {
      throw new ErrorDominioSesion(
        'SESION_CERRADA_INMUTABLE',
        'No se puede finalizar una sesión que ya fue cancelada.',
      );
    }

    if (params?.revisionEsperada !== undefined) {
      this.verificarRevisionEsperada(params.revisionEsperada);
    }

    if (params?.ejercicios !== undefined) {
      this.aplicarEntradasAvanceInterno(params.ejercicios);
    }

    const faltantes = this.obtenerFaltantesParaFinalizar();
    if (faltantes.length > 0) {
      throw new ErrorDominioSesion(
        'FINALIZACION_SESION_INVALIDA',
        `No se puede finalizar la sesión porque faltan datos obligatorios: ${faltantes.join(' ')}`,
      );
    }

    const ahora = params?.fechaCierre ?? new Date();
    this._estado = EstadoSesion.FINALIZADA;
    this._cerradaEn = ahora;
    this._actualizadaEn = ahora;
    this._revision += 1;
    return true;
  }

  /**
   * Cancela la sesión con un motivo obligatorio (MR-13, MCA-07.4),
   * conservando el avance parcial registrado y liberando la restricción de sesión abierta.
   *
   * Es idempotente si la sesión ya se encuentra CANCELADA (retorna false).
   */
  public cancelar(params: {
    motivo: Motivo;
    revisionEsperada?: number;
    fechaCierre?: Date;
  }): boolean {
    if (this._estado === EstadoSesion.CANCELADA) {
      return false;
    }

    if (this._estado === EstadoSesion.FINALIZADA) {
      throw new ErrorDominioSesion(
        'SESION_CERRADA_INMUTABLE',
        'No se puede cancelar una sesión que ya fue finalizada.',
      );
    }

    if (params.revisionEsperada !== undefined) {
      this.verificarRevisionEsperada(params.revisionEsperada);
    }

    if (!params.motivo) {
      throw new ErrorDominioSesion('MOTIVO_INVALIDO', 'El motivo de cancelación es obligatorio.');
    }

    const ahora = params.fechaCierre ?? new Date();
    this._estado = EstadoSesion.CANCELADA;
    this._motivoCancelacion = params.motivo;
    this._cerradaEn = ahora;
    this._actualizadaEn = ahora;
    this._revision += 1;
    return true;
  }

  public obtenerFaltantesParaFinalizar(): string[] {
    const faltantes: string[] = [];

    for (const ejercicio of this._ejercicios) {
      const ordinalesPendientes = ejercicio.series
        .filter((s) => s.estado === EstadoSerie.PENDIENTE)
        .map((s) => `#${s.ordinal}`);

      if (ordinalesPendientes.length > 0) {
        faltantes.push(
          `En "${ejercicio.fichaEjercicio.nombre}" (orden #${ejercicio.orden}) quedan series pendientes (${ordinalesPendientes.join(', ')}).`,
        );
      }
    }

    const hayAlgunaRealizada = this._ejercicios.some((ej) => ej.tieneAlMenosUnaSerieRealizada());
    if (!hayAlgunaRealizada) {
      faltantes.push(
        'Debe registrar al menos una serie realizada en la sesión (si no realizó ninguna serie, cancele el entrenamiento indicando el motivo).',
      );
    }

    for (const ejercicio of this._ejercicios) {
      if (ejercicio.tieneAlMenosUnaSerieRealizada() && ejercicio.percepcion === null) {
        faltantes.push(
          `Falta informar la percepción de esfuerzo en "${ejercicio.fichaEjercicio.nombre}" (orden #${ejercicio.orden}).`,
        );
      }
    }

    if (this._wellness === null) {
      faltantes.push(
        'Falta completar la encuesta de bienestar (Wellness) previa al entrenamiento.',
      );
    }

    return faltantes;
  }

  public clasificarEjercicio(ejercicioEnSesionId: string): ResultadoSemaforo {
    const ejercicio = this.obtenerEjercicioPorId(ejercicioEnSesionId);
    return ClasificadorEjecucion.clasificar(ejercicio, this._estado);
  }

  private aplicarEntradasAvanceInterno(entradas: EntradaEjercicioAvance[]): void {
    if (!Array.isArray(entradas)) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'El listado de ejercicios para actualizar el avance no es válido.',
      );
    }

    for (const entradaEjercicio of entradas) {
      const ejercicio = this.obtenerEjercicioPorId(entradaEjercicio.ejercicioEnSesionId);

      if (!Array.isArray(entradaEjercicio.series)) {
        throw new ErrorDominioSesion(
          'DATOS_SERIE_INVALIDOS',
          `Las series informadas para "${ejercicio.fichaEjercicio.nombre}" no son válidas.`,
        );
      }

      for (const entradaSerie of entradaEjercicio.series) {
        if (!esEstadoSerieValido(entradaSerie.estado)) {
          throw new ErrorDominioSesion(
            'DATOS_SERIE_INVALIDOS',
            `El estado "${String(entradaSerie.estado)}" de la serie #${entradaSerie.ordinal} no es válido.`,
          );
        }

        const serieActual = ejercicio.series.find((s) => s.ordinal === entradaSerie.ordinal);
        if (!serieActual) {
          throw new ErrorDominioSesion(
            'DATOS_SERIE_INVALIDOS',
            `No existe la serie #${entradaSerie.ordinal} en "${ejercicio.fichaEjercicio.nombre}".`,
          );
        }

        if (entradaSerie.estado === EstadoSerie.PENDIENTE) {
          if (serieActual.estado !== EstadoSerie.PENDIENTE) {
            throw new ErrorDominioSesion(
              'DATOS_SERIE_INVALIDOS',
              `La serie #${entradaSerie.ordinal} de "${ejercicio.fichaEjercicio.nombre}" ya fue registrada y no puede volver a estado PENDIENTE.`,
            );
          }
          continue;
        }

        if (entradaSerie.estado === EstadoSerie.REALIZADA) {
          if (typeof entradaSerie.cumplioObjetivo !== 'boolean') {
            throw new ErrorDominioSesion(
              'DATOS_SERIE_INVALIDOS',
              `Debe indicar si cumplió el objetivo en la serie #${entradaSerie.ordinal} de "${ejercicio.fichaEjercicio.nombre}".`,
            );
          }

          let cargaVo: CargaKg | null = null;
          if (
            entradaSerie.cargaKg !== undefined &&
            entradaSerie.cargaKg !== null &&
            String(entradaSerie.cargaKg).trim() !== ''
          ) {
            try {
              const valorCarga =
                typeof entradaSerie.cargaKg === 'string'
                  ? Number(entradaSerie.cargaKg.trim())
                  : entradaSerie.cargaKg;
              cargaVo = CargaKg.crear(valorCarga);
            } catch (error) {
              throw new ErrorDominioSesion(
                'DATOS_SERIE_INVALIDOS',
                error instanceof Error
                  ? error.message
                  : `La carga informada en la serie #${entradaSerie.ordinal} no es válida.`,
              );
            }
          }

          ejercicio.registrarSerieRealizada({
            ordinal: entradaSerie.ordinal,
            cumplioObjetivo: entradaSerie.cumplioObjetivo,
            cargaUtilizada: cargaVo,
          });
        } else {
          const motivoVo = Motivo.crear(
            entradaSerie.motivoOmision ?? '',
            `el motivo de omisión de la serie #${entradaSerie.ordinal} de "${ejercicio.fichaEjercicio.nombre}"`,
          );
          ejercicio.omitirSerie({
            ordinal: entradaSerie.ordinal,
            motivo: motivoVo,
          });
        }
      }

      if (entradaEjercicio.percepcion !== undefined) {
        if (
          entradaEjercicio.percepcion !== null &&
          !ejercicio.tieneAlMenosUnaSerieRealizada() &&
          ejercicio.todasLasSeriesOmitidas()
        ) {
          ejercicio.informarPercepcion(null);
        } else {
          ejercicio.informarPercepcion(entradaEjercicio.percepcion);
        }
      }
    }
  }

  public verificarRevisionEsperada(revisionEsperada: number): void {
    if (!Number.isInteger(revisionEsperada) || revisionEsperada !== this._revision) {
      throw new ErrorDominioSesion(
        'CONFLICTO_REVISION_SESION',
        'La sesión fue modificada por otra operación. Recargue la sesión para continuar sin perder cambios.',
      );
    }
  }

  private asegurarEnCurso(): void {
    if (this._estado !== EstadoSesion.EN_CURSO) {
      throw new ErrorDominioSesion(
        'SESION_CERRADA_INMUTABLE',
        'La sesión ya fue cerrada y no admite modificaciones.',
      );
    }
  }

  private obtenerEjercicioPorId(ejercicioEnSesionId: string): EjercicioEnSesion {
    const idLimpio = (ejercicioEnSesionId ?? '').trim();
    const ejercicio = this._ejercicios.find((e) => e.id === idLimpio);
    if (!ejercicio) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'El ejercicio indicado no pertenece a esta sesión de entrenamiento.',
      );
    }
    return ejercicio;
  }

  public get id(): string {
    return this._id;
  }

  public get alumnoId(): string {
    return this._alumnoId;
  }

  public get planId(): string {
    return this._planId;
  }

  public get versionPlan(): number {
    return this._versionPlan;
  }

  public get nombrePlan(): string {
    return this._nombrePlan;
  }

  public get diaPlanId(): string {
    return this._diaPlanId;
  }

  public get ordenDia(): number {
    return this._ordenDia;
  }

  public get nombreDia(): string {
    return this._nombreDia;
  }

  public get modalidad(): ModalidadPlan {
    return this._modalidad;
  }

  public get semanaSeleccionada(): number | null {
    return this._semanaSeleccionada;
  }

  public get estado(): EstadoSesion {
    return this._estado;
  }

  public get revision(): number {
    return this._revision;
  }

  public get ejercicios(): readonly EjercicioEnSesion[] {
    return this._ejercicios;
  }

  public get calentamiento(): readonly CalentamientoEnSesion[] {
    return this._calentamiento;
  }

  public get motivoCancelacion(): Motivo | null {
    return this._motivoCancelacion;
  }

  public get wellness(): EncuestaWellness | null {
    return this._wellness;
  }

  public registrarWellness(wellness: EncuestaWellness): void {
    if (this._estado !== EstadoSesion.EN_CURSO) {
      throw new ErrorDominioSesion(
        'SESION_CERRADA_INMUTABLE',
        'Solo se puede registrar la encuesta Wellness en una sesión en curso.',
      );
    }
    this._wellness = wellness;
    this._actualizadaEn = new Date();
  }

  public get iniciadaEn(): Date {
    return this._iniciadaEn;
  }

  public get actualizadaEn(): Date {
    return this._actualizadaEn;
  }

  public get cerradaEn(): Date | null {
    return this._cerradaEn;
  }
}
