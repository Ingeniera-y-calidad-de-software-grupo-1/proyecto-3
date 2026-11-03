import { PuntajeWellnessItem } from './puntaje-wellness-item.vo';

export type NivelAlertaWellness = 'VERDE' | 'AMARILLO' | 'ROJO';

export interface DescripcionesDimensionWellness {
  readonly 1: string;
  readonly 2: string;
  readonly 3: string;
  readonly 4: string;
  readonly 5: string;
}

export const DESCRIPCIONES_WELLNESS = {
  fatiga: {
    5: 'Muy baja',
    4: 'Baja',
    3: 'Normal',
    2: 'Más cansado que lo normal',
    1: 'Muy fatigado',
  },
  calidadSueno: {
    5: 'Muy descansado',
    4: 'Bien',
    3: 'Dificultad para dormir',
    2: 'Sueño sin descanso',
    1: 'Insomnio',
  },
  dolorMuscular: {
    5: 'Muy bajo',
    4: 'Bajo',
    3: 'Normal',
    2: 'Aumento dolor / tensión',
    1: 'Muy dolorido/a',
  },
  nivelEstres: {
    5: 'Muy relajado',
    4: 'Relajado',
    3: 'Normal',
    2: 'Me siento estresado',
    1: 'Muy estresado',
  },
  estadoAnimico: {
    5: 'Muy positivo',
    4: 'Bien en general',
    3: 'Menos interesado en distintas actividades',
    2: 'Irritable con compañeros de equipo, familia y trabajo',
    1: 'Muy molesto, irritable, decaído',
  },
} as const;

export interface PropiedadesEncuestaWellness {
  fatiga: PuntajeWellnessItem;
  calidadSueno: PuntajeWellnessItem;
  dolorMuscular: PuntajeWellnessItem;
  nivelEstres: PuntajeWellnessItem;
  estadoAnimico: PuntajeWellnessItem;
  registradaEn: Date;
}

export interface EntradaDatosWellness {
  fatiga: number;
  calidadSueno: number;
  dolorMuscular: number;
  nivelEstres: number;
  estadoAnimico: number;
  registradaEn?: Date;
}

export interface VistaWellnessPlano {
  fatiga: number;
  fatigaTexto: string;
  calidadSueno: number;
  calidadSuenoTexto: string;
  dolorMuscular: number;
  dolorMuscularTexto: string;
  nivelEstres: number;
  nivelEstresTexto: string;
  estadoAnimico: number;
  estadoAnimicoTexto: string;
  puntajeTotal: number;
  promedio: number;
  nivelAlerta: NivelAlertaWellness;
  registradaEn: Date;
}

export class EncuestaWellness {
  private readonly _fatiga: PuntajeWellnessItem;
  private readonly _calidadSueno: PuntajeWellnessItem;
  private readonly _dolorMuscular: PuntajeWellnessItem;
  private readonly _nivelEstres: PuntajeWellnessItem;
  private readonly _estadoAnimico: PuntajeWellnessItem;
  private readonly _registradaEn: Date;

  private constructor(props: PropiedadesEncuestaWellness) {
    this._fatiga = props.fatiga;
    this._calidadSueno = props.calidadSueno;
    this._dolorMuscular = props.dolorMuscular;
    this._nivelEstres = props.nivelEstres;
    this._estadoAnimico = props.estadoAnimico;
    this._registradaEn = props.registradaEn;
  }

  public static crear(datos: EntradaDatosWellness): EncuestaWellness {
    return new EncuestaWellness({
      fatiga: PuntajeWellnessItem.crear(datos.fatiga, 'Fatiga'),
      calidadSueno: PuntajeWellnessItem.crear(datos.calidadSueno, 'Calidad del sueño'),
      dolorMuscular: PuntajeWellnessItem.crear(datos.dolorMuscular, 'Dolor muscular'),
      nivelEstres: PuntajeWellnessItem.crear(datos.nivelEstres, 'Nivel de estrés'),
      estadoAnimico: PuntajeWellnessItem.crear(datos.estadoAnimico, 'Estado anímico'),
      registradaEn: datos.registradaEn ?? new Date(),
    });
  }

  public static reconstituir(props: {
    fatiga: number;
    calidadSueno: number;
    dolorMuscular: number;
    nivelEstres: number;
    estadoAnimico: number;
    registradaEn: Date;
  }): EncuestaWellness {
    return new EncuestaWellness({
      fatiga: PuntajeWellnessItem.crear(props.fatiga, 'Fatiga'),
      calidadSueno: PuntajeWellnessItem.crear(props.calidadSueno, 'Calidad del sueño'),
      dolorMuscular: PuntajeWellnessItem.crear(props.dolorMuscular, 'Dolor muscular'),
      nivelEstres: PuntajeWellnessItem.crear(props.nivelEstres, 'Nivel de estrés'),
      estadoAnimico: PuntajeWellnessItem.crear(props.estadoAnimico, 'Estado anímico'),
      registradaEn: props.registradaEn,
    });
  }

  public get fatiga(): PuntajeWellnessItem {
    return this._fatiga;
  }

  public get calidadSueno(): PuntajeWellnessItem {
    return this._calidadSueno;
  }

  public get dolorMuscular(): PuntajeWellnessItem {
    return this._dolorMuscular;
  }

  public get nivelEstres(): PuntajeWellnessItem {
    return this._nivelEstres;
  }

  public get estadoAnimico(): PuntajeWellnessItem {
    return this._estadoAnimico;
  }

  public get registradaEn(): Date {
    return this._registradaEn;
  }

  public calcularPuntajeTotal(): number {
    return (
      this._fatiga.valor +
      this._calidadSueno.valor +
      this._dolorMuscular.valor +
      this._nivelEstres.valor +
      this._estadoAnimico.valor
    );
  }

  public calcularPromedio(): number {
    const total = this.calcularPuntajeTotal();
    return Number((total / 5).toFixed(2));
  }

  public determinarNivelAlerta(): NivelAlertaWellness {
    const promedio = this.calcularPromedio();
    if (promedio >= 4.0) {
      return 'VERDE';
    }
    if (promedio >= 2.6) {
      return 'AMARILLO';
    }
    return 'ROJO';
  }

  public aObjetoPlano(): VistaWellnessPlano {
    const f = this._fatiga.valor as 1 | 2 | 3 | 4 | 5;
    const s = this._calidadSueno.valor as 1 | 2 | 3 | 4 | 5;
    const d = this._dolorMuscular.valor as 1 | 2 | 3 | 4 | 5;
    const e = this._nivelEstres.valor as 1 | 2 | 3 | 4 | 5;
    const a = this._estadoAnimico.valor as 1 | 2 | 3 | 4 | 5;

    return {
      fatiga: f,
      fatigaTexto: DESCRIPCIONES_WELLNESS.fatiga[f],
      calidadSueno: s,
      calidadSuenoTexto: DESCRIPCIONES_WELLNESS.calidadSueno[s],
      dolorMuscular: d,
      dolorMuscularTexto: DESCRIPCIONES_WELLNESS.dolorMuscular[d],
      nivelEstres: e,
      nivelEstresTexto: DESCRIPCIONES_WELLNESS.nivelEstres[e],
      estadoAnimico: a,
      estadoAnimicoTexto: DESCRIPCIONES_WELLNESS.estadoAnimico[a],
      puntajeTotal: this.calcularPuntajeTotal(),
      promedio: this.calcularPromedio(),
      nivelAlerta: this.determinarNivelAlerta(),
      registradaEn: this._registradaEn,
    };
  }
}

