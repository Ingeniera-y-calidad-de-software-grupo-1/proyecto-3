import { ConvencionCarga, esConvencionCargaValida } from './convencion-carga.enum';
import { ErrorDominioCatalogo } from './errores-catalogo';
import { ModalidadEjercicio, esModalidadEjercicioValida } from './modalidad-ejercicio.enum';
import { normalizarTextoParaBusqueda, recortarYColapsarEspacios } from './normalizador-texto.util';
import { ReferenciaVideo } from './referencia-video.vo';

export interface PropiedadesEjercicio {
  id: string;
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  indicaciones: string | null;
  video: ReferenciaVideo | null;
  activo: boolean;
  usadoEnPlanPublicado: boolean;
}

export interface DatosCrearEjercicio {
  id: string;
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga?: ConvencionCarga | null;
  indicaciones?: string | null;
  enlaceVideo?: string | null;
}

export interface DatosEditarEjercicio {
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga?: ConvencionCarga | null;
  indicaciones?: string | null;
  enlaceVideo?: string | null;
}

/**
 * Agregado raíz Ejercicio según MR-04, MR-05, MR-06 y DOC-03-DOM §1.4 / §4 / §4.3 / §6.
 *
 * Invariantes:
 * - Nombre obligatorio de 1 a 100 caracteres tras recortar espacios.
 * - Grupo muscular obligatorio de 1 a 100 caracteres tras recortar y normalizar espacios.
 * - Modalidad REPETICIONES o TIEMPO.
 * - Si admiteCarga es true, convencionCarga es obligatoria (TOTAL, POR_MANCUERNA o MAQUINA).
 * - Si admiteCarga es false, convencionCarga debe ser null/ausente.
 * - Indicaciones opcionales hasta 1000 caracteres.
 * - Video opcional (ReferenciaVideo con ID de 11 caracteres).
 * - Antes de usadoEnPlanPublicado = true permite modificar todas las características válidas.
 * - Después de usadoEnPlanPublicado = true congela nombre, grupoMuscular, modalidad, admiteCarga y convencionCarga;
 *   solo permite modificar indicaciones y video (MR-05, MCA-03.4).
 * - Admite transición activo -> inactivo mediante desactivar(), sin reactivación ni baja física (MR-05, MCA-03.5).
 */
export class Ejercicio {
  private readonly _id: string;
  private _nombre: string;
  private _grupoMuscular: string;
  private _modalidad: ModalidadEjercicio;
  private _admiteCarga: boolean;
  private _convencionCarga: ConvencionCarga | null;
  private _indicaciones: string | null;
  private _video: ReferenciaVideo | null;
  private _activo: boolean;
  private _usadoEnPlanPublicado: boolean;

  private constructor(props: PropiedadesEjercicio) {
    this._id = props.id;
    this._nombre = props.nombre;
    this._grupoMuscular = props.grupoMuscular;
    this._modalidad = props.modalidad;
    this._admiteCarga = props.admiteCarga;
    this._convencionCarga = props.convencionCarga;
    this._indicaciones = props.indicaciones;
    this._video = props.video;
    this._activo = props.activo;
    this._usadoEnPlanPublicado = props.usadoEnPlanPublicado;
  }

  public static crear(datos: DatosCrearEjercicio): Ejercicio {
    const idLimpio = (datos.id ?? '').trim();
    if (!idLimpio) {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'El identificador del ejercicio es obligatorio.',
      );
    }

    const validados = Ejercicio.validarDatosFicha({
      nombre: datos.nombre,
      grupoMuscular: datos.grupoMuscular,
      modalidad: datos.modalidad,
      admiteCarga: datos.admiteCarga,
      convencionCarga: datos.convencionCarga,
      indicaciones: datos.indicaciones,
      enlaceVideo: datos.enlaceVideo,
    });

    return new Ejercicio({
      id: idLimpio,
      ...validados,
      activo: true,
      usadoEnPlanPublicado: false,
    });
  }

  public static reconstruir(props: PropiedadesEjercicio): Ejercicio {
    const idLimpio = (props.id ?? '').trim();
    if (!idLimpio) {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'El identificador del ejercicio es obligatorio.',
      );
    }

    const nombreValidado = Ejercicio.validarNombre(props.nombre);
    const grupoValidado = Ejercicio.validarGrupoMuscular(props.grupoMuscular);
    const { modalidad, admiteCarga, convencionCarga } = Ejercicio.validarModalidadYCarga(
      props.modalidad,
      props.admiteCarga,
      props.convencionCarga,
    );
    const indicacionesValidadas = Ejercicio.validarIndicaciones(props.indicaciones);

    return new Ejercicio({
      id: idLimpio,
      nombre: nombreValidado,
      grupoMuscular: grupoValidado,
      modalidad,
      admiteCarga,
      convencionCarga,
      indicaciones: indicacionesValidadas,
      video: props.video,
      activo: Boolean(props.activo),
      usadoEnPlanPublicado: Boolean(props.usadoEnPlanPublicado),
    });
  }

  /**
   * Actualiza los datos del ejercicio respetando MR-04, MR-05 y MR-06 (MCA-03.3, MCA-03.4).
   * Si algún dato o el enlace de video es inválido, lanza excepción antes de mutar el agregado,
   * garantizando que un error de validación nunca modifique lo previamente guardado.
   */
  public editar(datos: DatosEditarEjercicio): void {
    const validados = Ejercicio.validarDatosFicha(datos);

    if (this._usadoEnPlanPublicado) {
      const cambioNombre = validados.nombre !== this._nombre;
      const cambioGrupo = validados.grupoMuscular !== this._grupoMuscular;
      const cambioModalidad = validados.modalidad !== this._modalidad;
      const cambioAdmiteCarga = validados.admiteCarga !== this._admiteCarga;
      const cambioConvencion = validados.convencionCarga !== this._convencionCarga;

      if (cambioNombre || cambioGrupo || cambioModalidad || cambioAdmiteCarga || cambioConvencion) {
        throw new ErrorDominioCatalogo(
          'EJERCICIO_CARACTERISTICAS_CONGELADAS',
          'Este ejercicio ya fue utilizado en un plan publicado: su nombre, grupo muscular, modalidad y configuración de carga están congelados. Solo pueden editarse las indicaciones y el video; para otra variante cree un nuevo ejercicio.',
        );
      }

      this._indicaciones = validados.indicaciones;
      this._video = validados.video;
      return;
    }

    this._nombre = validados.nombre;
    this._grupoMuscular = validados.grupoMuscular;
    this._modalidad = validados.modalidad;
    this._admiteCarga = validados.admiteCarga;
    this._convencionCarga = validados.convencionCarga;
    this._indicaciones = validados.indicaciones;
    this._video = validados.video;
  }

  /**
   * Marca de forma monotónica que el ejercicio fue incluido en al menos un plan publicado (MR-05, DOC-03-DOM §4.3).
   * Una vez en true, nunca vuelve a false.
   */
  public marcarUsadoEnPlanPublicado(): void {
    this._usadoEnPlanPublicado = true;
  }

  /**
   * Desactiva el ejercicio conservando su registro en el catálogo (MR-05, MCA-03.5).
   * No existe reactivación ni eliminación física en esta edición.
   */
  public desactivar(): void {
    if (!this._activo) {
      throw new ErrorDominioCatalogo(
        'EJERCICIO_YA_INACTIVO',
        'El ejercicio ya se encuentra inactivo.',
      );
    }
    this._activo = false;
  }

  private static validarDatosFicha(datos: DatosEditarEjercicio): {
    nombre: string;
    grupoMuscular: string;
    modalidad: ModalidadEjercicio;
    admiteCarga: boolean;
    convencionCarga: ConvencionCarga | null;
    indicaciones: string | null;
    video: ReferenciaVideo | null;
  } {
    const nombre = Ejercicio.validarNombre(datos.nombre);
    const grupoMuscular = Ejercicio.validarGrupoMuscular(datos.grupoMuscular);
    const { modalidad, admiteCarga, convencionCarga } = Ejercicio.validarModalidadYCarga(
      datos.modalidad,
      datos.admiteCarga,
      datos.convencionCarga,
    );
    const indicaciones = Ejercicio.validarIndicaciones(datos.indicaciones);
    const video = ReferenciaVideo.desdeEntradaOpcional(datos.enlaceVideo);

    return {
      nombre,
      grupoMuscular,
      modalidad,
      admiteCarga,
      convencionCarga,
      indicaciones,
      video,
    };
  }

  private static validarNombre(nombre: unknown): string {
    if (typeof nombre !== 'string') {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'El nombre del ejercicio es obligatorio y debe tener entre 1 y 100 caracteres.',
      );
    }
    const limpio = nombre.trim();
    if (limpio.length < 1 || limpio.length > 100) {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'El nombre del ejercicio debe tener entre 1 y 100 caracteres tras recortar espacios.',
      );
    }
    return limpio;
  }

  private static validarGrupoMuscular(grupo: unknown): string {
    if (typeof grupo !== 'string') {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'El grupo muscular es obligatorio y debe tener entre 1 y 100 caracteres.',
      );
    }
    const limpio = recortarYColapsarEspacios(grupo);
    if (limpio.length < 1 || limpio.length > 100) {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'El grupo muscular debe tener entre 1 y 100 caracteres tras recortar espacios.',
      );
    }
    return limpio;
  }

  private static validarModalidadYCarga(
    modalidad: unknown,
    admiteCarga: unknown,
    convencionCarga: unknown,
  ): {
    modalidad: ModalidadEjercicio;
    admiteCarga: boolean;
    convencionCarga: ConvencionCarga | null;
  } {
    if (!esModalidadEjercicioValida(modalidad)) {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'La modalidad del ejercicio es obligatoria y debe ser REPETICIONES o TIEMPO.',
      );
    }

    if (typeof admiteCarga !== 'boolean') {
      throw new ErrorDominioCatalogo(
        'COMBINACION_CARGA_INVALIDA',
        'Debe indicarse explícitamente si el ejercicio admite carga externa.',
      );
    }

    const convencionNormalizada =
      convencionCarga === undefined || convencionCarga === null || convencionCarga === ''
        ? null
        : convencionCarga;

    if (admiteCarga) {
      if (!esConvencionCargaValida(convencionNormalizada)) {
        throw new ErrorDominioCatalogo(
          'COMBINACION_CARGA_INVALIDA',
          'Cuando el ejercicio admite carga externa, la convención de carga es obligatoria (TOTAL, POR_MANCUERNA o MAQUINA).',
        );
      }
      return {
        modalidad,
        admiteCarga: true,
        convencionCarga: convencionNormalizada,
      };
    }

    if (convencionNormalizada !== null) {
      throw new ErrorDominioCatalogo(
        'COMBINACION_CARGA_INVALIDA',
        'Un ejercicio que no admite carga externa no puede tener convención de carga asociada.',
      );
    }

    return {
      modalidad,
      admiteCarga: false,
      convencionCarga: null,
    };
  }

  private static validarIndicaciones(indicaciones: unknown): string | null {
    if (indicaciones === undefined || indicaciones === null) {
      return null;
    }
    if (typeof indicaciones !== 'string') {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'Las indicaciones deben ser texto válido de hasta 1000 caracteres.',
      );
    }
    const limpias = indicaciones.trim();
    if (limpias.length === 0) {
      return null;
    }
    if (limpias.length > 1000) {
      throw new ErrorDominioCatalogo(
        'DATOS_EJERCICIO_INVALIDOS',
        'Las indicaciones opcionales no pueden superar los 1000 caracteres.',
      );
    }
    return limpias;
  }

  public get id(): string {
    return this._id;
  }

  public get nombre(): string {
    return this._nombre;
  }

  public get nombreNormalizado(): string {
    return normalizarTextoParaBusqueda(this._nombre);
  }

  public get grupoMuscular(): string {
    return this._grupoMuscular;
  }

  public get grupoMuscularNormalizado(): string {
    return normalizarTextoParaBusqueda(this._grupoMuscular);
  }

  public get modalidad(): ModalidadEjercicio {
    return this._modalidad;
  }

  public get admiteCarga(): boolean {
    return this._admiteCarga;
  }

  public get convencionCarga(): ConvencionCarga | null {
    return this._convencionCarga;
  }

  public get indicaciones(): string | null {
    return this._indicaciones;
  }

  public get video(): ReferenciaVideo | null {
    return this._video;
  }

  public get activo(): boolean {
    return this._activo;
  }

  public get usadoEnPlanPublicado(): boolean {
    return this._usadoEnPlanPublicado;
  }
}
