import { ConvencionCarga, esConvencionCargaValida } from '../catalogo/convencion-carga.enum';
import { Ejercicio } from '../catalogo/ejercicio.entity';
import {
  ModalidadEjercicio,
  esModalidadEjercicioValida,
} from '../catalogo/modalidad-ejercicio.enum';
import { ReferenciaVideo } from '../catalogo/referencia-video.vo';
import { ErrorDominioPlan } from './errores-plan';

export interface PropiedadesFichaEjercicio {
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  indicaciones: string | null;
  video: ReferenciaVideo | null;
}

/**
 * Objeto de valor FichaEjercicio según MR-09, MR-10 y DOC-03-DOM §1.7 / §4.1 / §5.
 * Representa la copia inmutable de las características, indicaciones y referencia de video
 * del ejercicio en el instante de publicación del plan.
 */
export class FichaEjercicio {
  public readonly nombre: string;
  public readonly grupoMuscular: string;
  public readonly modalidad: ModalidadEjercicio;
  public readonly admiteCarga: boolean;
  public readonly convencionCarga: ConvencionCarga | null;
  public readonly indicaciones: string | null;
  public readonly video: ReferenciaVideo | null;

  private constructor(props: PropiedadesFichaEjercicio) {
    this.nombre = props.nombre;
    this.grupoMuscular = props.grupoMuscular;
    this.modalidad = props.modalidad;
    this.admiteCarga = props.admiteCarga;
    this.convencionCarga = props.convencionCarga;
    this.indicaciones = props.indicaciones;
    this.video = props.video;
  }

  public static desdeEjercicio(ejercicio: Ejercicio): FichaEjercicio {
    return new FichaEjercicio({
      nombre: ejercicio.nombre,
      grupoMuscular: ejercicio.grupoMuscular,
      modalidad: ejercicio.modalidad,
      admiteCarga: ejercicio.admiteCarga,
      convencionCarga: ejercicio.convencionCarga,
      indicaciones: ejercicio.indicaciones,
      video: ejercicio.video ? ReferenciaVideo.desdeIdPersistido(ejercicio.video.videoId) : null,
    });
  }

  public static reconstruir(props: PropiedadesFichaEjercicio): FichaEjercicio {
    const nombreLimpio = (props.nombre ?? '').trim();
    const grupoLimpio = (props.grupoMuscular ?? '').trim();
    if (!nombreLimpio || !grupoLimpio || !esModalidadEjercicioValida(props.modalidad)) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'La ficha publicada del ejercicio contiene datos inválidos.',
      );
    }

    if (props.admiteCarga && !esConvencionCargaValida(props.convencionCarga)) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'La ficha publicada de un ejercicio con carga requiere convención válida.',
      );
    }

    if (!props.admiteCarga && props.convencionCarga !== null) {
      throw new ErrorDominioPlan(
        'DATOS_PLAN_INVALIDOS',
        'La ficha publicada de un ejercicio sin carga no puede tener convención.',
      );
    }

    return new FichaEjercicio({
      nombre: nombreLimpio,
      grupoMuscular: grupoLimpio,
      modalidad: props.modalidad,
      admiteCarga: Boolean(props.admiteCarga),
      convencionCarga: props.admiteCarga ? props.convencionCarga : null,
      indicaciones: props.indicaciones ? props.indicaciones.trim() : null,
      video: props.video,
    });
  }
}
