import { CargaKg } from '../planes/carga-kg.vo';
import { ErrorDominioSesion } from './errores-sesion';
import { EstadoSerie, esEstadoSerieValido } from './estado-serie.enum';
import { Motivo } from './motivo.vo';

export interface PropiedadesSerieRegistrada {
  ordinal: number;
  estado: EstadoSerie;
  cumplioObjetivo: boolean | null;
  cargaUtilizada: CargaKg | null;
  motivoOmision: Motivo | null;
}

/**
 * Entidad interna SerieRegistrada dentro de EjercicioEnSesion (MR-12, DOC-03-DOM §1.4 / §4.2 / §6).
 *
 * Invariantes:
 * - Ordinal entero positivo 1..N (N = series prescritas de la ocurrencia).
 * - Estado inicial PENDIENTE; una vez modificada, alterna entre REALIZADA y OMITIDA sin volver a PENDIENTE.
 * - REALIZADA: exige cumplioObjetivo booleano, limpia motivoOmision y exige cargaUtilizada (CargaKg >= 0)
 *   si el ejercicio admite carga externa, o registra automáticamente 0 kg (rechazando carga positiva) si no admite carga.
 * - OMITIDA: exige Motivo (1..500 caracteres) y limpia cumplioObjetivo y cargaUtilizada.
 */
export class SerieRegistrada {
  private readonly _ordinal: number;
  private _estado: EstadoSerie;
  private _cumplioObjetivo: boolean | null;
  private _cargaUtilizada: CargaKg | null;
  private _motivoOmision: Motivo | null;

  private constructor(props: PropiedadesSerieRegistrada) {
    this._ordinal = props.ordinal;
    this._estado = props.estado;
    this._cumplioObjetivo = props.cumplioObjetivo;
    this._cargaUtilizada = props.cargaUtilizada;
    this._motivoOmision = props.motivoOmision;
  }

  public static crearPendiente(ordinal: number): SerieRegistrada {
    if (!Number.isInteger(ordinal) || ordinal < 1) {
      throw new ErrorDominioSesion(
        'DATOS_SERIE_INVALIDOS',
        'El ordinal de la serie debe ser un número entero positivo.',
      );
    }

    return new SerieRegistrada({
      ordinal,
      estado: EstadoSerie.PENDIENTE,
      cumplioObjetivo: null,
      cargaUtilizada: null,
      motivoOmision: null,
    });
  }

  public static reconstruir(
    props: PropiedadesSerieRegistrada,
    admiteCarga: boolean,
  ): SerieRegistrada {
    if (!Number.isInteger(props.ordinal) || props.ordinal < 1) {
      throw new ErrorDominioSesion(
        'DATOS_SERIE_INVALIDOS',
        'El ordinal persistido de la serie no es válido.',
      );
    }

    if (!esEstadoSerieValido(props.estado)) {
      throw new ErrorDominioSesion(
        'DATOS_SERIE_INVALIDOS',
        'El estado persistido de la serie no es válido.',
      );
    }

    const serie = new SerieRegistrada({
      ordinal: props.ordinal,
      estado: EstadoSerie.PENDIENTE,
      cumplioObjetivo: null,
      cargaUtilizada: null,
      motivoOmision: null,
    });

    if (props.estado === EstadoSerie.REALIZADA) {
      serie.registrarRealizacionParcial({
        cumplioObjetivo: props.cumplioObjetivo,
        cargaUtilizada: props.cargaUtilizada,
        admiteCarga,
      });
    } else if (props.estado === EstadoSerie.OMITIDA) {
      if (!props.motivoOmision) {
        throw new ErrorDominioSesion(
          'MOTIVO_INVALIDO',
          `La serie #${props.ordinal} omitida requiere motivo de omisión.`,
        );
      }
      serie.omitir(props.motivoOmision);
    }

    return serie;
  }

  public registrarRealizacion(params: {
    cumplioObjetivo: boolean;
    cargaUtilizada?: CargaKg | null;
    admiteCarga: boolean;
  }): void {
    if (typeof params.cumplioObjetivo !== 'boolean') {
      throw new ErrorDominioSesion(
        'DATOS_SERIE_INVALIDOS',
        `Debe indicar si cumplió el objetivo prescrito en la serie #${this._ordinal}.`,
      );
    }

    let cargaFinal: CargaKg;
    if (params.admiteCarga) {
      if (params.cargaUtilizada === undefined || params.cargaUtilizada === null) {
        throw new ErrorDominioSesion(
          'DATOS_SERIE_INVALIDOS',
          `La serie #${this._ordinal} requiere informar la carga utilizada en kg (0 o mayor).`,
        );
      }
      cargaFinal = params.cargaUtilizada;
    } else {
      if (
        params.cargaUtilizada !== undefined &&
        params.cargaUtilizada !== null &&
        params.cargaUtilizada.esPositiva()
      ) {
        throw new ErrorDominioSesion(
          'DATOS_SERIE_INVALIDOS',
          `El ejercicio no admite carga externa; la serie #${this._ordinal} no puede registrar carga positiva.`,
        );
      }
      cargaFinal = CargaKg.cero();
    }

    this._estado = EstadoSerie.REALIZADA;
    this._cumplioObjetivo = params.cumplioObjetivo;
    this._cargaUtilizada = cargaFinal;
    this._motivoOmision = null;
  }

  public registrarRealizacionParcial(params: {
    cumplioObjetivo: boolean | null;
    cargaUtilizada?: CargaKg | null;
    admiteCarga: boolean;
  }): void {
    if (params.cumplioObjetivo !== null && typeof params.cumplioObjetivo !== 'boolean') {
      throw new ErrorDominioSesion(
        'DATOS_SERIE_INVALIDOS',
        `El cumplimiento del objetivo en la serie #${this._ordinal} debe ser booleano o pendiente.`,
      );
    }

    let cargaFinal: CargaKg | null;
    if (params.admiteCarga) {
      cargaFinal = params.cargaUtilizada ?? null;
    } else {
      if (
        params.cargaUtilizada !== undefined &&
        params.cargaUtilizada !== null &&
        params.cargaUtilizada.esPositiva()
      ) {
        throw new ErrorDominioSesion(
          'DATOS_SERIE_INVALIDOS',
          `El ejercicio no admite carga externa; la serie #${this._ordinal} no puede registrar carga positiva.`,
        );
      }
      cargaFinal = CargaKg.cero();
    }

    this._estado = EstadoSerie.REALIZADA;
    this._cumplioObjetivo = params.cumplioObjetivo;
    this._cargaUtilizada = cargaFinal;
    this._motivoOmision = null;
  }

  public marcarPendiente(): void {
    this._estado = EstadoSerie.PENDIENTE;
    this._cumplioObjetivo = null;
    this._cargaUtilizada = null;
    this._motivoOmision = null;
  }

  public omitir(motivo: Motivo): void {
    if (!motivo) {
      throw new ErrorDominioSesion(
        'MOTIVO_INVALIDO',
        `Debe informar un motivo válido para omitir la serie #${this._ordinal}.`,
      );
    }

    this._estado = EstadoSerie.OMITIDA;
    this._motivoOmision = motivo;
    this._cumplioObjetivo = null;
    this._cargaUtilizada = null;
  }

  public get ordinal(): number {
    return this._ordinal;
  }

  public get estado(): EstadoSerie {
    return this._estado;
  }

  public get cumplioObjetivo(): boolean | null {
    return this._cumplioObjetivo;
  }

  public get cargaUtilizada(): CargaKg | null {
    return this._cargaUtilizada;
  }

  public get motivoOmision(): Motivo | null {
    return this._motivoOmision;
  }
}
