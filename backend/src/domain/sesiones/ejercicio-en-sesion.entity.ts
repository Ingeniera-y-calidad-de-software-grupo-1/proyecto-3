import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { BloqueEstructura } from '../planes/bloque-estructura.enum';
import { CargaKg } from '../planes/carga-kg.vo';
import { ConfiguracionEstructura } from '../planes/configuracion-estructura.vo';
import { FichaEjercicio } from '../planes/ficha-ejercicio.vo';
import { OcurrenciaPlan } from '../planes/ocurrencia-plan.entity';
import { PrescripcionSemanaEstructura } from '../planes/prescripcion-semana-estructura.vo';
import { Prescripcion } from '../planes/prescripcion.vo';
import { ErrorDominioSesion } from './errores-sesion';
import { EstadoSerie } from './estado-serie.enum';
import { Motivo } from './motivo.vo';
import { PercepcionEsfuerzo, esPercepcionEsfuerzoValida } from './percepcion-esfuerzo.enum';
import { SerieRegistrada } from './serie-registrada.entity';

export interface PropiedadesEjercicioEnSesion {
  id: string;
  ocurrenciaPlanId: string;
  ejercicioId: string;
  orden: number;
  bloque?: BloqueEstructura | null;
  rirObjetivo?: number | null;
  micropausaSegundos?: number | null;
  macropausaSegundos?: number | null;
  fichaEjercicio: FichaEjercicio;
  prescripcion: Prescripcion;
  series: SerieRegistrada[];
  percepcion: PercepcionEsfuerzo | null;
}

/**
 * Entidad interna EjercicioEnSesion dentro de SesionEntrenamiento (DOC-03-DOM §1.4 / §4.2 / §6).
 *
 * Representa la copia histórica de una OcurrenciaPlan del día seleccionado, manteniendo su identidad
 * propia (`id` y `ocurrenciaPlanId`), su FichaEjercicio, su Prescripcion, sus N SerieRegistrada
 * en orden 1..N y la PercepcionEsfuerzo subjetiva de la ocurrencia.
 */
export class EjercicioEnSesion {
  private readonly _id: string;
  private readonly _ocurrenciaPlanId: string;
  private readonly _ejercicioId: string;
  private readonly _orden: number;
  private readonly _bloque: BloqueEstructura | null;
  private readonly _rirObjetivo: number | null;
  private readonly _micropausaSegundos: number | null;
  private readonly _macropausaSegundos: number | null;
  private readonly _fichaEjercicio: FichaEjercicio;
  private readonly _prescripcion: Prescripcion;
  private readonly _series: SerieRegistrada[];
  private _percepcion: PercepcionEsfuerzo | null;

  private constructor(props: PropiedadesEjercicioEnSesion) {
    this._id = props.id;
    this._ocurrenciaPlanId = props.ocurrenciaPlanId;
    this._ejercicioId = props.ejercicioId;
    this._orden = props.orden;
    this._bloque = props.bloque ?? null;
    this._rirObjetivo = props.rirObjetivo ?? null;
    this._micropausaSegundos = props.micropausaSegundos ?? null;
    this._macropausaSegundos = props.macropausaSegundos ?? null;
    this._fichaEjercicio = props.fichaEjercicio;
    this._prescripcion = props.prescripcion;
    this._series = props.series;
    this._percepcion = props.percepcion;
  }

  public static crearDesdeOcurrenciaPublicada(params: {
    id: string;
    ocurrencia: OcurrenciaPlan;
    ordenSesion?: number;
    prescripcionSemana?: PrescripcionSemanaEstructura | null;
    configuracionEstructura?: ConfiguracionEstructura | null;
  }): EjercicioEnSesion {
    const idLimpio = (params.id ?? '').trim();
    if (!idLimpio) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'Cada ejercicio en sesión requiere un identificador propio.',
      );
    }

    const ficha = params.ocurrencia.fichaPublicada;
    if (!ficha) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'No se puede iniciar una sesión desde una ocurrencia sin ficha publicada.',
      );
    }

    let prescripcion: Prescripcion;
    let rirObjetivo: number | null = null;
    let micropausaSegundos: number | null = null;
    let macropausaSegundos: number | null = null;

    if (params.prescripcionSemana && params.configuracionEstructura) {
      const sem = params.prescripcionSemana;
      const conf = params.configuracionEstructura;
      const vueltas = sem.vueltas ?? 1;

      prescripcion = Prescripcion.crear({
        modalidad: ficha.modalidad,
        admiteCarga: ficha.admiteCarga,
        convencionCarga: ficha.convencionCarga,
        cantidadSeries: vueltas,
        repeticionesPrescritas:
          ficha.modalidad === ModalidadEjercicio.REPETICIONES ? sem.repeticiones : null,
        segundosPrescritos: ficha.modalidad === ModalidadEjercicio.TIEMPO ? sem.segundos : null,
        descansoSegundos: conf.micropausaSegundos ?? 0,
        cargaKg:
          params.ocurrencia.prescripcionPublicada?.cargaKg ??
          params.ocurrencia.datosBorrador.cargaKg,
      });

      rirObjetivo = ficha.modalidad === ModalidadEjercicio.REPETICIONES ? sem.rirObjetivo : null;
      micropausaSegundos = conf.micropausaSegundos;
      macropausaSegundos = conf.macropausaSegundos;
    } else {
      if (!params.ocurrencia.prescripcionPublicada) {
        throw new ErrorDominioSesion(
          'DATOS_SESION_INVALIDOS',
          'No se puede iniciar una sesión desde una ocurrencia sin prescripción publicada.',
        );
      }
      prescripcion = params.ocurrencia.prescripcionPublicada;
    }

    const series: SerieRegistrada[] = [];
    for (let ordinal = 1; ordinal <= prescripcion.cantidadSeries; ordinal += 1) {
      series.push(SerieRegistrada.crearPendiente(ordinal));
    }

    return new EjercicioEnSesion({
      id: idLimpio,
      ocurrenciaPlanId: params.ocurrencia.id,
      ejercicioId: params.ocurrencia.ejercicioId,
      orden: params.ordenSesion ?? params.ocurrencia.orden,
      bloque: params.ocurrencia.bloque ?? null,
      rirObjetivo,
      micropausaSegundos,
      macropausaSegundos,
      fichaEjercicio: ficha,
      prescripcion,
      series,
      percepcion: null,
    });
  }

  public static reconstruir(props: PropiedadesEjercicioEnSesion): EjercicioEnSesion {
    const idLimpio = (props.id ?? '').trim();
    const ocurrenciaPlanIdLimpio = (props.ocurrenciaPlanId ?? '').trim();
    const ejercicioIdLimpio = (props.ejercicioId ?? '').trim();

    if (
      !idLimpio ||
      !ocurrenciaPlanIdLimpio ||
      !ejercicioIdLimpio ||
      !Number.isInteger(props.orden) ||
      props.orden < 1
    ) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'Datos persistidos de ejercicio en sesión inválidos.',
      );
    }

    if (props.series.length !== props.prescripcion.cantidadSeries) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        `El ejercicio en sesión "${props.fichaEjercicio.nombre}" tiene ${props.series.length} series pero la prescripción exige ${props.prescripcion.cantidadSeries}.`,
      );
    }

    const seriesOrdenadas = [...props.series].sort((a, b) => a.ordinal - b.ordinal);
    for (let i = 0; i < seriesOrdenadas.length; i += 1) {
      if (seriesOrdenadas[i].ordinal !== i + 1) {
        throw new ErrorDominioSesion(
          'DATOS_SESION_INVALIDOS',
          'Los ordinales de las series del ejercicio en sesión deben ser correlativos 1..N.',
        );
      }
    }

    if (props.percepcion !== null && !esPercepcionEsfuerzoValida(props.percepcion)) {
      throw new ErrorDominioSesion(
        'PERCEPCION_INVALIDA',
        'La percepción de esfuerzo persistida no es válida.',
      );
    }

    const percepcionFinal = props.percepcion;

    return new EjercicioEnSesion({
      id: idLimpio,
      ocurrenciaPlanId: ocurrenciaPlanIdLimpio,
      ejercicioId: ejercicioIdLimpio,
      orden: props.orden,
      bloque: props.bloque ?? null,
      rirObjetivo: props.rirObjetivo ?? null,
      micropausaSegundos: props.micropausaSegundos ?? null,
      macropausaSegundos: props.macropausaSegundos ?? null,
      fichaEjercicio: props.fichaEjercicio,
      prescripcion: props.prescripcion,
      series: seriesOrdenadas,
      percepcion: percepcionFinal,
    });
  }

  public registrarSerieRealizada(params: {
    ordinal: number;
    cumplioObjetivo: boolean;
    cargaUtilizada?: CargaKg | null;
  }): void {
    const serie = this.obtenerSeriePorOrdinal(params.ordinal);
    serie.registrarRealizacion({
      cumplioObjetivo: params.cumplioObjetivo,
      cargaUtilizada: params.cargaUtilizada,
      admiteCarga: this._prescripcion.admiteCarga,
    });
  }

  public registrarSerieRealizadaParcial(params: {
    ordinal: number;
    cumplioObjetivo: boolean | null;
    cargaUtilizada?: CargaKg | null;
  }): void {
    const serie = this.obtenerSeriePorOrdinal(params.ordinal);
    serie.registrarRealizacionParcial({
      cumplioObjetivo: params.cumplioObjetivo,
      cargaUtilizada: params.cargaUtilizada,
      admiteCarga: this._prescripcion.admiteCarga,
    });
  }

  public desmarcarSerie(ordinal: number): void {
    const serie = this.obtenerSeriePorOrdinal(ordinal);
    serie.marcarPendiente();
    if (!this.tieneAlMenosUnaSerieRealizada()) {
      this._percepcion = null;
    }
  }

  public omitirSerie(params: { ordinal: number; motivo: Motivo }): void {
    const serie = this.obtenerSeriePorOrdinal(params.ordinal);
    serie.omitir(params.motivo);
    if (!this.tieneAlMenosUnaSerieRealizada()) {
      this._percepcion = null;
    }
  }

  public informarPercepcion(percepcion: PercepcionEsfuerzo | null): void {
    if (percepcion === null) {
      this._percepcion = null;
      return;
    }

    if (!esPercepcionEsfuerzoValida(percepcion)) {
      throw new ErrorDominioSesion(
        'PERCEPCION_INVALIDA',
        'La autovaloración del ejercicio debe ser FACIL, ADECUADA, DIFICIL o NO_COMPLETADO.',
      );
    }

    this._percepcion = percepcion;
  }

  public tieneSeriesPendientes(): boolean {
    return this._series.some((s) => s.estado === EstadoSerie.PENDIENTE);
  }

  public tieneAlMenosUnaSerieRealizada(): boolean {
    return this._series.some((s) => s.estado === EstadoSerie.REALIZADA);
  }

  public todasLasSeriesOmitidas(): boolean {
    return this._series.length > 0 && this._series.every((s) => s.estado === EstadoSerie.OMITIDA);
  }

  private obtenerSeriePorOrdinal(ordinal: number): SerieRegistrada {
    const serie = this._series.find((s) => s.ordinal === ordinal);
    if (!serie) {
      throw new ErrorDominioSesion(
        'DATOS_SERIE_INVALIDOS',
        `No existe la serie #${ordinal} en el ejercicio "${this._fichaEjercicio.nombre}" (orden #${this._orden}).`,
      );
    }
    return serie;
  }

  public get id(): string {
    return this._id;
  }

  public get ocurrenciaPlanId(): string {
    return this._ocurrenciaPlanId;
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

  public get rirObjetivo(): number | null {
    return this._rirObjetivo;
  }

  public get micropausaSegundos(): number | null {
    return this._micropausaSegundos;
  }

  public get macropausaSegundos(): number | null {
    return this._macropausaSegundos;
  }

  public get fichaEjercicio(): FichaEjercicio {
    return this._fichaEjercicio;
  }

  public get prescripcion(): Prescripcion {
    return this._prescripcion;
  }

  public get series(): readonly SerieRegistrada[] {
    return this._series;
  }

  public get percepcion(): PercepcionEsfuerzo | null {
    return this._percepcion;
  }
}
