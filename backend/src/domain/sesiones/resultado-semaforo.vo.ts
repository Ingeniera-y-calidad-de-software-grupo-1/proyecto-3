export type ColorSemaforo = 'VERDE' | 'AMARILLO' | 'ROJO';

export type TextoResultadoSemaforo = 'Verde' | 'Amarillo' | 'Rojo' | 'Pendiente' | 'Cancelada';

export interface PropiedadesResultadoSemaforo {
  color: ColorSemaforo | null;
  texto: TextoResultadoSemaforo;
  explicacion: string;
  motivosPorSerie: readonly string[];
}

/**
 * Objeto de valor ResultadoSemaforo según MR-14, MCA-07.5 y DOC-03-DOM §1.6 / §5 / §7.
 * Representa el resultado calculado por ocurrencia de ejercicio en una sesión,
 * incluyendo color (o null si está en curso o cancelada), etiqueta textual legible
 * y explicación/motivos de incumplimiento sin depender únicamente del color.
 */
export class ResultadoSemaforo {
  public readonly color: ColorSemaforo | null;
  public readonly texto: TextoResultadoSemaforo;
  public readonly explicacion: string;
  public readonly motivosPorSerie: readonly string[];

  private constructor(props: PropiedadesResultadoSemaforo) {
    this.color = props.color;
    this.texto = props.texto;
    this.explicacion = props.explicacion;
    this.motivosPorSerie = Object.freeze([...props.motivosPorSerie]);
  }

  public static pendiente(): ResultadoSemaforo {
    return new ResultadoSemaforo({
      color: null,
      texto: 'Pendiente',
      explicacion: 'Sesión en curso: el semáforo de rendimiento se calcula al finalizar.',
      motivosPorSerie: [],
    });
  }

  public static cancelada(): ResultadoSemaforo {
    return new ResultadoSemaforo({
      color: null,
      texto: 'Cancelada',
      explicacion: 'Sesión cancelada: sin color de rendimiento.',
      motivosPorSerie: [],
    });
  }

  public static verde(
    explicacion = 'Completó lo indicado sin dificultad informada.',
  ): ResultadoSemaforo {
    return new ResultadoSemaforo({
      color: 'VERDE',
      texto: 'Verde',
      explicacion,
      motivosPorSerie: [],
    });
  }

  public static amarillo(explicacion = 'Completó lo indicado con dificultad.'): ResultadoSemaforo {
    return new ResultadoSemaforo({
      color: 'AMARILLO',
      texto: 'Amarillo',
      explicacion,
      motivosPorSerie: [],
    });
  }

  public static rojo(explicacion: string, motivosPorSerie: string[]): ResultadoSemaforo {
    return new ResultadoSemaforo({
      color: 'ROJO',
      texto: 'Rojo',
      explicacion,
      motivosPorSerie,
    });
  }
}
