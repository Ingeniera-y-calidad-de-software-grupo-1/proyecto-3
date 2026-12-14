export type RolCuenta = 'ADMINISTRADOR' | 'PROFESOR' | 'ALUMNO';
export type EstadoCuenta = 'ACTIVA' | 'INACTIVA';
export type ModalidadEjercicio = 'REPETICIONES' | 'TIEMPO';
export type ConvencionCarga = 'TOTAL' | 'POR_MANCUERNA' | 'MAQUINA';
export type ModalidadPlan = 'INDIVIDUAL' | 'CIRCUITO_SEMANAL';
export type BloqueEstructura = 'E1' | 'E2' | 'E3';
export type EstadoPlan = 'BORRADOR' | 'PUBLICADO';
export type CondicionVigenciaPlan = 'VIGENTE' | 'FUTURO' | 'VENCIDO';
export type EstadoSesion = 'EN_CURSO' | 'FINALIZADA' | 'CANCELADA';
export type EstadoSerie = 'PENDIENTE' | 'REALIZADA' | 'OMITIDA';
export type PercepcionEsfuerzo = 'FACIL' | 'ADECUADA' | 'DIFICIL' | 'NO_COMPLETADO';
export type ColorSemaforo = 'VERDE' | 'AMARILLO' | 'ROJO';
export type TextoResultadoSemaforo = 'Verde' | 'Amarillo' | 'Rojo' | 'Pendiente' | 'Cancelada';

export interface VistaPrescripcionSemanaDto {
  semana: number;
  vueltas: number | null;
  repeticiones: number | null;
  segundos: number | null;
  rirObjetivo: number | null;
}

export interface VistaConfiguracionEstructuraDto {
  estructura: BloqueEstructura;
  micropausaSegundos: number | null;
  macropausaSegundos: number | null;
  semanas: VistaPrescripcionSemanaDto[];
}

export interface EntradaPrescripcionSemanaDto {
  semana: number;
  vueltas?: number | null;
  repeticiones?: number | null;
  segundos?: number | null;
  rirObjetivo?: number | null;
}

export interface EntradaConfiguracionEstructuraDto {
  estructura: BloqueEstructura;
  micropausaSegundos?: number | null;
  macropausaSegundos?: number | null;
  semanas?: EntradaPrescripcionSemanaDto[];
}

export interface VistaSemaforoEjercicioDto {
  color: ColorSemaforo | null;
  texto: TextoResultadoSemaforo;
  explicacion: string;
  motivosPorSerie: readonly string[];
}

export interface VistaSerieSesionDto {
  ordinal: number;
  estado: EstadoSerie;
  cumplioObjetivo: boolean | null;
  cargaKg: number | null;
  cargaTexto: string | null;
  motivoOmision: string | null;
}

export interface VistaEjercicioEnSesionDto {
  id: string;
  ocurrenciaPlanId: string;
  ejercicioId: string;
  orden: number;
  bloque?: BloqueEstructura | null;
  rirObjetivo?: number | null;
  micropausaSegundos?: number | null;
  macropausaSegundos?: number | null;
  nombreEjercicio: string;
  grupoMuscular: string;
  indicaciones: string | null;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  cantidadSeries: number;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  descansoSegundos: number;
  cargaPrescritaKg: number | null;
  cargaPrescritaTexto: string;
  percepcion: PercepcionEsfuerzo | null;
  semaforo: VistaSemaforoEjercicioDto;
  series: VistaSerieSesionDto[];
}

export type NivelAlertaWellness = 'VERDE' | 'AMARILLO' | 'ROJO';

export interface VistaWellnessDto {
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
  registradaEn: string;
}

export interface DatosEntradaWellnessDto {
  fatiga: number;
  calidadSueno: number;
  dolorMuscular: number;
  nivelEstres: number;
  estadoAnimico: number;
}

export interface ResumenConteoSemaforoDto {
  verdes: number;
  amarillos: number;
  rojos: number;
}

export interface VistaResumenSesionDto {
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
  cantidadEjercicios: number;
  seriesRealizadas: number;
  seriesOmitidas: number;
  seriesPendientes: number;
  resumenSemaforo: ResumenConteoSemaforoDto;
  motivoCancelacion: string | null;
  wellness?: VistaWellnessDto | null;
  iniciadaEn: string;
  actualizadaEn: string;
  cerradaEn: string | null;
}

export interface VistaCalentamientoEnSesionDto {
  id: string;
  ocurrenciaPlanId: string;
  ejercicioId: string;
  orden: number;
  nombreEjercicio: string;
  grupoMuscular: string;
  indicaciones: string | null;
  modalidad: ModalidadEjercicio;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  cantidadSeries: number;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  notaCalentamiento: string | null;
}

export interface AvisoPlanActualizadoSesionDto {
  planVigenteId: string;
  versionVigente: number;
  motivoActualizacion: string | null;
}

export interface VistaDetalleSesionDto extends VistaResumenSesionDto {
  calentamiento?: VistaCalentamientoEnSesionDto[];
  ejercicios: VistaEjercicioEnSesionDto[];
  planActualizadoDisponible?: AvisoPlanActualizadoSesionDto | null;
}

export interface PaginaHistorialSesionesDto {
  items: VistaResumenSesionDto[];
  pagina: number;
  tamanoPagina: number;
  totalItems: number;
  totalPaginas: number;
}

export type EstadoDiaPlanAlumnoDto = 'SIN_REALIZAR' | 'EN_CURSO' | 'REALIZADO';

export interface VistaEstadoDiaPlanAlumnoDto {
  diaPlanId: string;
  orden: number;
  etiqueta: string;
  estado: EstadoDiaPlanAlumnoDto;
  sesionEnCursoId: string | null;
  ultimaSesionFinalizadaId: string | null;
  ultimaSesionFinalizadaEn: string | null;
  cantidadFinalizadas: number;
}

export interface ResultadoEstadoDiasPlanAlumnoDto {
  planId: string;
  versionPlan: number;
  semana: number | null;
  dias: VistaEstadoDiaPlanAlumnoDto[];
  sesiones: VistaResumenSesionDto[];
}

export interface ResultadoSeguimientoPlanProfesorDto {
  alumnoId: string;
  planId: string;
  nombrePlan: string;
  versionPlan: number;
  modalidad: ModalidadPlan;
  semanasPlan: number;
  semana: number | null;
  diasTotales: number;
  diasRealizados: number;
  dias: VistaEstadoDiaPlanAlumnoDto[];
  sesiones: VistaResumenSesionDto[];
}

export interface EntradaSerieAvanceDto {
  ordinal: number;
  estado: EstadoSerie;
  cumplioObjetivo?: boolean | null;
  cargaKg?: number | string | null;
  motivoOmision?: string | null;
}

export interface EntradaEjercicioAvanceDto {
  ejercicioEnSesionId: string;
  series?: EntradaSerieAvanceDto[];
  percepcion?: PercepcionEsfuerzo | null;
}

export interface VistaOcurrenciaPlanDto {
  id: string;
  ejercicioId: string;
  orden: number;
  bloque?: BloqueEstructura | null;
  nombreEjercicio: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  indicaciones: string | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  ejercicioActivoEnCatalogo: boolean;
  cantidadSeries: number | null;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  descansoSegundos: number | null;
  cargaKg: number | null;
}

export interface VistaCalentamientoPlanDto {
  id: string;
  ejercicioId: string;
  orden: number;
  nombreEjercicio: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  indicaciones: string | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  ejercicioActivoEnCatalogo: boolean;
  cantidadSeries: number | null;
  repeticionesPrescritas: number | null;
  segundosPrescritos: number | null;
  notaCalentamiento: string | null;
}

export interface VistaDiaPlanDto {
  id: string;
  orden: number;
  etiqueta: string;
  calentamiento?: VistaCalentamientoPlanDto[];
  ocurrencias: VistaOcurrenciaPlanDto[];
}

export interface AvisoSesionEnCursoPlanDto {
  sesionId: string;
  versionPlan: number;
  mensaje: string;
}

export interface VistaResumenPlanDto {
  id: string;
  seriePlanId?: string;
  versionNumero?: number;
  planBaseId?: string | null;
  reemplazadoPorPlanId?: string | null;
  reemplazadoEn?: string | null;
  motivoActualizacion?: string | null;
  esBorradorActualizacion?: boolean;
  esVersionVigente?: boolean;
  esVersionAnterior?: boolean;
  alumnoId: string;
  autorId: string;
  autorNombre: string;
  modalidad?: ModalidadPlan;
  estado: EstadoPlan;
  nombre: string | null;
  objetivoEntrenamiento: string | null;
  preparacionFisica: string | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  semanas: number | null;
  condicionVigencia: CondicionVigenciaPlan | null;
  revision: number;
  cantidadDias: number;
  publicadoEn: string | null;
}

export interface VistaDetallePlanDto extends VistaResumenPlanDto {
  dias: VistaDiaPlanDto[];
  configuracionEstructuras?: VistaConfiguracionEstructuraDto[];
  avisoSesionEnCurso?: AvisoSesionEnCursoPlanDto | null;
}

export interface EntradaOcurrenciaBorradorDto {
  id?: string;
  ejercicioId: string;
  bloque?: BloqueEstructura | null;
  cantidadSeries?: number | null;
  repeticionesPrescritas?: number | null;
  segundosPrescritos?: number | null;
  descansoSegundos?: number | null;
  cargaKg?: number | null;
}

export interface EntradaCalentamientoBorradorDto {
  id?: string;
  ejercicioId: string;
  cantidadSeries?: number | null;
  repeticionesPrescritas?: number | null;
  segundosPrescritos?: number | null;
  notaCalentamiento?: string | null;
}

export interface EntradaDiaBorradorDto {
  id?: string;
  ocurrencias?: EntradaOcurrenciaBorradorDto[];
  calentamiento?: EntradaCalentamientoBorradorDto[];
}

export interface EjercicioCatalogoDto {
  id: string;
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  indicaciones: string | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  activo: boolean;
  usadoEnPlanPublicado: boolean;
}

export interface CuentaAutenticada {
  id: string;
  nombre: string;
  correo: string;
  rol: RolCuenta;
  estado: EstadoCuenta;
}

export interface AlumnoPropioDto {
  id: string;
  cuentaId: string;
  nombre: string;
  correo: string;
  estado: EstadoCuenta;
  profesorResponsableId: string;
}

export interface AlumnoAdministracionDto {
  id: string;
  cuentaId: string;
  nombre: string;
  correo: string;
  estado: EstadoCuenta;
  profesorResponsable: {
    id: string;
    nombre: string;
    correo: string;
    estado: EstadoCuenta;
  };
}

export interface RegistroReasignacionDto {
  id: string;
  alumnoId: string;
  alumnoNombre: string;
  profesorOrigenId: string;
  profesorOrigenNombre: string;
  profesorDestinoId: string;
  profesorDestinoNombre: string;
  administradorId: string;
  administradorNombre: string;
  instante: string;
}

export class ErrorApi extends Error {
  public readonly status: number;
  public readonly codigo: string;

  constructor(status: number, codigo: string, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.status = status;
    this.codigo = codigo;
  }
}

let tokenCsrfEnMemoria: string | null = null;

function obtenerBaseUrl(): string {
  return import.meta.env.VITE_API_URL || '';
}

export function establecerTokenCsrfCliente(token: string | null): void {
  tokenCsrfEnMemoria = token;
}

export async function asegurarTokenCsrf(): Promise<string> {
  if (tokenCsrfEnMemoria) {
    return tokenCsrfEnMemoria;
  }

  const res = await fetch(`${obtenerBaseUrl()}/api/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });

  if (!res.ok) {
    throw new ErrorApi(
      res.status,
      'ERROR_CSRF',
      'No se pudo inicializar el token de seguridad con el servidor.',
    );
  }

  const data = (await res.json()) as { csrfToken: string };
  tokenCsrfEnMemoria = data.csrfToken;
  return data.csrfToken;
}

async function solicitarJson<T>(
  ruta: string,
  opciones: RequestInit & { requiereCsrf?: boolean } = {},
): Promise<T> {
  const { requiereCsrf = false, headers, ...resto } = opciones;
  const cabeceras: Record<string, string> = {
    ...(headers as Record<string, string>),
  };

  if (resto.body && !cabeceras['Content-Type']) {
    cabeceras['Content-Type'] = 'application/json';
  }

  if (requiereCsrf) {
    const csrf = await asegurarTokenCsrf();
    cabeceras['X-CSRF-Token'] = csrf;
  }

  const respuesta = await fetch(`${obtenerBaseUrl()}${ruta}`, {
    ...resto,
    headers: cabeceras,
    credentials: 'include',
  });

  let cuerpo: Record<string, unknown> = {};
  try {
    cuerpo = (await respuesta.json()) as Record<string, unknown>;
  } catch {
    cuerpo = {};
  }

  if (typeof cuerpo.csrfToken === 'string') {
    tokenCsrfEnMemoria = cuerpo.csrfToken;
  }

  if (!respuesta.ok) {
    const codigo = typeof cuerpo.codigo === 'string' ? cuerpo.codigo : `HTTP_${respuesta.status}`;
    const mensaje =
      typeof cuerpo.mensaje === 'string'
        ? cuerpo.mensaje
        : 'No se pudo completar la operación solicitada.';
    throw new ErrorApi(respuesta.status, codigo, mensaje);
  }

  return cuerpo as T;
}

export const apiIdentidad = {
  async obtenerSesionActual(): Promise<CuentaAutenticada | null> {
    try {
      const data = await solicitarJson<{ cuenta: CuentaAutenticada; csrfToken: string }>(
        '/api/auth/me',
        { method: 'GET' },
      );
      return data.cuenta;
    } catch (error) {
      if (error instanceof ErrorApi && error.status === 401) {
        return null;
      }
      throw error;
    }
  },

  async iniciarSesion(correo: string, contrasena: string): Promise<CuentaAutenticada> {
    await asegurarTokenCsrf();
    const data = await solicitarJson<{ cuenta: CuentaAutenticada; csrfToken: string }>(
      '/api/auth/login',
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify({ correo, contrasena }),
      },
    );
    return data.cuenta;
  },

  async cerrarSesion(): Promise<void> {
    await solicitarJson<{ mensaje: string; csrfToken?: string }>('/api/auth/logout', {
      method: 'POST',
      requiereCsrf: true,
    });
  },

  async cambiarContrasena(contrasenaActual: string, nuevaContrasena: string): Promise<string> {
    const data = await solicitarJson<{ mensaje: string }>('/api/auth/cambiar-contrasena', {
      method: 'POST',
      requiereCsrf: true,
      body: JSON.stringify({ contrasenaActual, nuevaContrasena }),
    });
    return data.mensaje;
  },

  // --- Gestión de Profesores (HU-12 - Administrador) ---
  async listarProfesores(): Promise<CuentaAutenticada[]> {
    const data = await solicitarJson<{ profesores: CuentaAutenticada[] }>('/api/profesores', {
      method: 'GET',
    });
    return data.profesores;
  },

  async crearProfesor(params: {
    nombre: string;
    correo: string;
    contrasenaInicial: string;
  }): Promise<CuentaAutenticada> {
    const data = await solicitarJson<{ profesor: CuentaAutenticada }>('/api/profesores', {
      method: 'POST',
      requiereCsrf: true,
      body: JSON.stringify(params),
    });
    return data.profesor;
  },

  async editarProfesor(
    profesorId: string,
    params: { nombre: string; correo: string },
  ): Promise<CuentaAutenticada> {
    const data = await solicitarJson<{ profesor: CuentaAutenticada }>(
      `/api/profesores/${encodeURIComponent(profesorId)}`,
      {
        method: 'PUT',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.profesor;
  },

  async cambiarEstadoProfesor(
    profesorId: string,
    estado: EstadoCuenta,
  ): Promise<CuentaAutenticada> {
    const data = await solicitarJson<{ profesor: CuentaAutenticada }>(
      `/api/profesores/${encodeURIComponent(profesorId)}/estado`,
      {
        method: 'PATCH',
        requiereCsrf: true,
        body: JSON.stringify({ estado }),
      },
    );
    return data.profesor;
  },

  // --- Gestión de Alumnos Propios (HU-02 - Profesor) ---
  async listarAlumnosPropios(): Promise<AlumnoPropioDto[]> {
    const data = await solicitarJson<{ alumnos: AlumnoPropioDto[] }>('/api/alumnos', {
      method: 'GET',
    });
    return data.alumnos;
  },

  async crearAlumno(params: {
    nombre: string;
    correo: string;
    contrasenaInicial: string;
  }): Promise<AlumnoPropioDto> {
    const data = await solicitarJson<{ alumno: AlumnoPropioDto }>('/api/alumnos', {
      method: 'POST',
      requiereCsrf: true,
      body: JSON.stringify(params),
    });
    return data.alumno;
  },

  async editarAlumno(
    alumnoId: string,
    params: { nombre: string; correo: string },
  ): Promise<AlumnoPropioDto> {
    const data = await solicitarJson<{ alumno: AlumnoPropioDto }>(
      `/api/alumnos/${encodeURIComponent(alumnoId)}`,
      {
        method: 'PUT',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.alumno;
  },

  async cambiarEstadoAlumno(alumnoId: string, estado: EstadoCuenta): Promise<AlumnoPropioDto> {
    const data = await solicitarJson<{ alumno: AlumnoPropioDto }>(
      `/api/alumnos/${encodeURIComponent(alumnoId)}/estado`,
      {
        method: 'PATCH',
        requiereCsrf: true,
        body: JSON.stringify({ estado }),
      },
    );
    return data.alumno;
  },

  // --- Reasignación y Consulta Administrativa de Alumnos (HU-13 - Administrador) ---
  async listarAlumnosAdministracion(): Promise<AlumnoAdministracionDto[]> {
    const data = await solicitarJson<{ alumnos: AlumnoAdministracionDto[] }>(
      '/api/administracion/alumnos',
      { method: 'GET' },
    );
    return data.alumnos;
  },

  async reasignarAlumno(
    alumnoId: string,
    nuevoProfesorId: string,
  ): Promise<{ alumno: AlumnoAdministracionDto; registro: RegistroReasignacionDto }> {
    return solicitarJson<{ alumno: AlumnoAdministracionDto; registro: RegistroReasignacionDto }>(
      `/api/administracion/alumnos/${encodeURIComponent(alumnoId)}/reasignaciones`,
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify({ nuevoProfesorId }),
      },
    );
  },

  async listarHistorialReasignaciones(alumnoId?: string): Promise<RegistroReasignacionDto[]> {
    const query = alumnoId ? `?alumnoId=${encodeURIComponent(alumnoId)}` : '';
    const data = await solicitarJson<{ reasignaciones: RegistroReasignacionDto[] }>(
      `/api/administracion/alumnos/reasignaciones${query}`,
      { method: 'GET' },
    );
    return data.reasignaciones;
  },

  // --- Catálogo Compartido de Ejercicios (HU-03 - Profesor) ---
  async listarEjercicios(params?: {
    busqueda?: string;
    grupoMuscular?: string;
    soloActivos?: boolean;
  }): Promise<{ ejercicios: EjercicioCatalogoDto[]; gruposMusculares: string[] }> {
    const searchParams = new URLSearchParams();
    if (params?.busqueda && params.busqueda.trim().length > 0) {
      searchParams.set('busqueda', params.busqueda.trim());
    }
    if (params?.grupoMuscular && params.grupoMuscular.trim().length > 0) {
      searchParams.set('grupoMuscular', params.grupoMuscular.trim());
    }
    if (params?.soloActivos) {
      searchParams.set('soloActivos', 'true');
    }
    const qs = searchParams.toString();
    const ruta = qs.length > 0 ? `/api/ejercicios?${qs}` : '/api/ejercicios';
    return solicitarJson<{ ejercicios: EjercicioCatalogoDto[]; gruposMusculares: string[] }>(ruta, {
      method: 'GET',
    });
  },

  async obtenerEjercicio(ejercicioId: string): Promise<EjercicioCatalogoDto> {
    const data = await solicitarJson<{ ejercicio: EjercicioCatalogoDto }>(
      `/api/ejercicios/${encodeURIComponent(ejercicioId)}`,
      { method: 'GET' },
    );
    return data.ejercicio;
  },

  async crearEjercicio(params: {
    nombre: string;
    grupoMuscular: string;
    modalidad: ModalidadEjercicio;
    admiteCarga: boolean;
    convencionCarga: ConvencionCarga | null;
    indicaciones?: string | null;
    urlVideo?: string | null;
  }): Promise<EjercicioCatalogoDto> {
    const data = await solicitarJson<{ ejercicio: EjercicioCatalogoDto }>('/api/ejercicios', {
      method: 'POST',
      requiereCsrf: true,
      body: JSON.stringify(params),
    });
    return data.ejercicio;
  },

  async editarEjercicio(
    ejercicioId: string,
    params: {
      nombre?: string;
      grupoMuscular?: string;
      modalidad?: ModalidadEjercicio;
      admiteCarga?: boolean;
      convencionCarga?: ConvencionCarga | null;
      indicaciones?: string | null;
      urlVideo?: string | null;
    },
  ): Promise<EjercicioCatalogoDto> {
    const data = await solicitarJson<{ ejercicio: EjercicioCatalogoDto }>(
      `/api/ejercicios/${encodeURIComponent(ejercicioId)}`,
      {
        method: 'PUT',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.ejercicio;
  },

  async desactivarEjercicio(ejercicioId: string): Promise<EjercicioCatalogoDto> {
    const data = await solicitarJson<{ ejercicio: EjercicioCatalogoDto }>(
      `/api/ejercicios/${encodeURIComponent(ejercicioId)}/desactivar`,
      {
        method: 'PATCH',
        requiereCsrf: true,
      },
    );
    return data.ejercicio;
  },

  // --- Planes de Entrenamiento (HU-04, HU-05, HU-06 - Profesor y Alumno) ---
  async listarPlanesAlumno(
    alumnoId: string,
  ): Promise<{ planes: VistaResumenPlanDto[]; fechaActualArgentina: string }> {
    return solicitarJson<{ planes: VistaResumenPlanDto[]; fechaActualArgentina: string }>(
      `/api/alumnos/${encodeURIComponent(alumnoId)}/planes`,
      { method: 'GET' },
    );
  },

  async crearBorradorPlan(
    alumnoId: string,
    params: {
      modalidad?: ModalidadPlan;
      nombre?: string | null;
      objetivoEntrenamiento?: string | null;
      preparacionFisica?: string | null;
      fechaInicioPropuesta?: string | null;
      semanas?: number | null;
      dias?: EntradaDiaBorradorDto[];
      configuracionEstructuras?: EntradaConfiguracionEstructuraDto[];
    },
  ): Promise<VistaDetallePlanDto> {
    const data = await solicitarJson<{ plan: VistaDetallePlanDto }>(
      `/api/alumnos/${encodeURIComponent(alumnoId)}/planes`,
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.plan;
  },

  async obtenerPlanProfesor(planId: string): Promise<VistaDetallePlanDto> {
    const data = await solicitarJson<{ plan: VistaDetallePlanDto }>(
      `/api/planes/${encodeURIComponent(planId)}`,
      { method: 'GET' },
    );
    return data.plan;
  },

  async guardarBorradorPlan(
    planId: string,
    params: {
      revisionEsperada: number;
      modalidad?: ModalidadPlan;
      nombre?: string | null;
      objetivoEntrenamiento?: string | null;
      preparacionFisica?: string | null;
      fechaInicioPropuesta?: string | null;
      semanas?: number | null;
      dias?: EntradaDiaBorradorDto[];
      configuracionEstructuras?: EntradaConfiguracionEstructuraDto[];
    },
  ): Promise<VistaDetallePlanDto> {
    const data = await solicitarJson<{ plan: VistaDetallePlanDto }>(
      `/api/planes/${encodeURIComponent(planId)}`,
      {
        method: 'PUT',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.plan;
  },

  async publicarPlan(
    planId: string,
    params: {
      revisionEsperada?: number;
      fechaInicio?: string | null;
      semanas?: number | null;
      motivoActualizacion?: string | null;
    },
  ): Promise<VistaDetallePlanDto> {
    const data = await solicitarJson<{ plan: VistaDetallePlanDto }>(
      `/api/planes/${encodeURIComponent(planId)}/publicar`,
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.plan;
  },

  async crearBorradorActualizacionPlan(
    planId: string,
  ): Promise<{ plan: VistaDetallePlanDto; existente: boolean }> {
    return solicitarJson<{ plan: VistaDetallePlanDto; existente: boolean }>(
      `/api/planes/${encodeURIComponent(planId)}/modificar`,
      {
        method: 'POST',
        requiereCsrf: true,
      },
    );
  },

  async descartarBorradorActualizacionPlan(
    planId: string,
  ): Promise<{ descartado: boolean; planBaseId: string }> {
    return solicitarJson<{ descartado: boolean; planBaseId: string }>(
      `/api/planes/${encodeURIComponent(planId)}`,
      {
        method: 'DELETE',
        requiereCsrf: true,
      },
    );
  },

  async listarMisPlanes(): Promise<{
    planes: VistaResumenPlanDto[];
    fechaActualArgentina: string;
  }> {
    return solicitarJson<{ planes: VistaResumenPlanDto[]; fechaActualArgentina: string }>(
      '/api/mis-planes',
      { method: 'GET' },
    );
  },

  async obtenerMiPlanPublicado(planId: string): Promise<VistaDetallePlanDto> {
    const data = await solicitarJson<{ plan: VistaDetallePlanDto }>(
      `/api/mis-planes/${encodeURIComponent(planId)}`,
      { method: 'GET' },
    );
    return data.plan;
  },

  // --- Sesiones de Entrenamiento y Semáforo (HU-06, HU-07, MCA-09.1) ---
  async iniciarEntrenamiento(params: {
    planId: string;
    diaPlanId: string;
    semana?: number;
    wellness?: DatosEntradaWellnessDto;
  }): Promise<{ sesion: VistaDetalleSesionDto; retomada: boolean }> {
    return solicitarJson<{ sesion: VistaDetalleSesionDto; retomada: boolean }>(
      '/api/mis-sesiones/iniciar',
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
  },

  async registrarWellnessSesion(
    sesionId: string,
    datos: DatosEntradaWellnessDto & { revisionEsperada?: number },
  ): Promise<{ sesion: VistaDetalleSesionDto }> {
    return solicitarJson<{ sesion: VistaDetalleSesionDto }>(
      `/api/mis-sesiones/${encodeURIComponent(sesionId)}/wellness`,
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify(datos),
      },
    );
  },

  async obtenerMiSesionEnCurso(): Promise<VistaDetalleSesionDto | null> {
    const data = await solicitarJson<{ sesion: VistaDetalleSesionDto | null }>(
      '/api/mis-sesiones/en-curso',
      { method: 'GET' },
    );
    return data.sesion;
  },

  async obtenerEstadoDiasPlan(
    planId: string,
    semana: number | null,
  ): Promise<ResultadoEstadoDiasPlanAlumnoDto> {
    const qs = semana !== null ? `?semana=${encodeURIComponent(String(semana))}` : '';
    return solicitarJson<ResultadoEstadoDiasPlanAlumnoDto>(
      `/api/mis-sesiones/estado-plan/${encodeURIComponent(planId)}${qs}`,
      { method: 'GET' },
    );
  },

  async listarMisSesiones(pagina = 1): Promise<PaginaHistorialSesionesDto> {
    return solicitarJson<PaginaHistorialSesionesDto>(
      `/api/mis-sesiones?pagina=${encodeURIComponent(String(pagina))}`,
      { method: 'GET' },
    );
  },

  async obtenerMiSesion(sesionId: string): Promise<VistaDetalleSesionDto> {
    const data = await solicitarJson<{ sesion: VistaDetalleSesionDto }>(
      `/api/mis-sesiones/${encodeURIComponent(sesionId)}`,
      { method: 'GET' },
    );
    return data.sesion;
  },

  async guardarAvanceSesion(
    sesionId: string,
    params: {
      revisionEsperada: number;
      ejercicios: EntradaEjercicioAvanceDto[];
    },
  ): Promise<VistaDetalleSesionDto> {
    const data = await solicitarJson<{ sesion: VistaDetalleSesionDto }>(
      `/api/mis-sesiones/${encodeURIComponent(sesionId)}`,
      {
        method: 'PUT',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.sesion;
  },

  async finalizarSesion(
    sesionId: string,
    params: {
      revisionEsperada?: number;
      ejercicios?: EntradaEjercicioAvanceDto[];
    },
  ): Promise<VistaDetalleSesionDto> {
    const data = await solicitarJson<{ sesion: VistaDetalleSesionDto }>(
      `/api/mis-sesiones/${encodeURIComponent(sesionId)}/finalizar`,
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.sesion;
  },

  async cancelarSesion(
    sesionId: string,
    params: {
      motivo: string;
      revisionEsperada?: number;
    },
  ): Promise<VistaDetalleSesionDto> {
    const data = await solicitarJson<{ sesion: VistaDetalleSesionDto }>(
      `/api/mis-sesiones/${encodeURIComponent(sesionId)}/cancelar`,
      {
        method: 'POST',
        requiereCsrf: true,
        body: JSON.stringify(params),
      },
    );
    return data.sesion;
  },

  async listarSesionesAlumnoProfesor(
    alumnoId: string,
    pagina = 1,
  ): Promise<PaginaHistorialSesionesDto> {
    return solicitarJson<PaginaHistorialSesionesDto>(
      `/api/alumnos/${encodeURIComponent(alumnoId)}/sesiones?pagina=${encodeURIComponent(String(pagina))}`,
      { method: 'GET' },
    );
  },

  async obtenerSesionProfesor(sesionId: string): Promise<VistaDetalleSesionDto> {
    const data = await solicitarJson<{ sesion: VistaDetalleSesionDto }>(
      `/api/sesiones/${encodeURIComponent(sesionId)}`,
      { method: 'GET' },
    );
    return data.sesion;
  },

  async obtenerSeguimientoPlanProfesor(
    alumnoId: string,
    planId: string,
    semana: number | null,
  ): Promise<ResultadoSeguimientoPlanProfesorDto> {
    const qs = semana !== null ? `?semana=${encodeURIComponent(String(semana))}` : '';
    return solicitarJson<ResultadoSeguimientoPlanProfesorDto>(
      `/api/alumnos/${encodeURIComponent(alumnoId)}/planes/${encodeURIComponent(planId)}/seguimiento${qs}`,
      { method: 'GET' },
    );
  },
};

export interface MedicionCorporalDto {
  id: string;
  alumnoId: string;
  fecha: string;
  pesoKg: number;
  pesoTexto: string;
  creadaEn: string;
  actualizadaEn: string;
}

export type EstadoEvolucionCargas = 'NO_APLICA' | 'SIN_REGISTROS' | 'UN_PUNTO' | 'HISTORIAL';

export interface PuntoEvolucionCargaDto {
  sesionId: string;
  fecha: string;
  hora: string;
  instanteInicio: string;
  nombreDia: string;
  nombrePlan: string;
  cargaMaximaKg: number;
  unidad: 'kg';
  convencionCarga: ConvencionCarga | null;
  etiqueta: string;
}

export interface RespuestaEvolucionCargasDto {
  ejercicioId: string;
  nombreEjercicio: string;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
  aplicaEvolucion: boolean;
  estado: EstadoEvolucionCargas;
  mensaje: string | null;
  puntos: PuntoEvolucionCargaDto[];
}

export interface EjercicioEvolucionDto {
  id: string;
  nombre: string;
  grupoMuscular: string;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
}

export const apiMediciones = {
  async listarMisMediciones(inicio?: string, fin?: string): Promise<MedicionCorporalDto[]> {
    const params = new URLSearchParams();
    if (inicio) params.set('inicio', inicio);
    if (fin) params.set('fin', fin);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return solicitarJson<MedicionCorporalDto[]>(`/api/mis-mediciones${qs}`, {
      method: 'GET',
    });
  },

  async registrarMiMedicion(datos: {
    fecha: string;
    pesoKg: number;
  }): Promise<MedicionCorporalDto> {
    return solicitarJson<MedicionCorporalDto>('/api/mis-mediciones', {
      method: 'POST',
      requiereCsrf: true,
      body: JSON.stringify(datos),
    });
  },

  async editarMiMedicion(
    id: string,
    datos: { fecha: string; pesoKg: number },
  ): Promise<MedicionCorporalDto> {
    return solicitarJson<MedicionCorporalDto>(`/api/mis-mediciones/${encodeURIComponent(id)}`, {
      method: 'PUT',
      requiereCsrf: true,
      body: JSON.stringify(datos),
    });
  },

  async eliminarMiMedicion(id: string): Promise<void> {
    await solicitarJson<void>(`/api/mis-mediciones/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      requiereCsrf: true,
    });
  },

  async listarMedicionesAlumno(
    alumnoId: string,
    inicio?: string,
    fin?: string,
  ): Promise<MedicionCorporalDto[]> {
    const params = new URLSearchParams();
    if (inicio) params.set('inicio', inicio);
    if (fin) params.set('fin', fin);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return solicitarJson<MedicionCorporalDto[]>(
      `/api/profesores/mis-alumnos/${encodeURIComponent(alumnoId)}/mediciones${qs}`,
      { method: 'GET' },
    );
  },
};

export const apiSesiones = apiIdentidad;
export type VistaAlumnoProfesor = AlumnoPropioDto;

export const apiEvolucion = {
  async obtenerMiEvolucionCargas(
    ejercicioId: string,
    inicio?: string,
    fin?: string,
  ): Promise<RespuestaEvolucionCargasDto> {
    const params = new URLSearchParams();
    params.set('ejercicioId', ejercicioId);
    if (inicio) params.set('inicio', inicio);
    if (fin) params.set('fin', fin);
    return solicitarJson<RespuestaEvolucionCargasDto>(
      `/api/mi-evolucion/cargas?${params.toString()}`,
      { method: 'GET' },
    );
  },

  async obtenerMisEjerciciosEvolucion(): Promise<EjercicioEvolucionDto[]> {
    return solicitarJson<EjercicioEvolucionDto[]>('/api/mi-evolucion/ejercicios', {
      method: 'GET',
    });
  },

  async obtenerEvolucionCargasAlumno(
    alumnoId: string,
    ejercicioId: string,
    inicio?: string,
    fin?: string,
  ): Promise<RespuestaEvolucionCargasDto> {
    const params = new URLSearchParams();
    params.set('ejercicioId', ejercicioId);
    if (inicio) params.set('inicio', inicio);
    if (fin) params.set('fin', fin);
    return solicitarJson<RespuestaEvolucionCargasDto>(
      `/api/profesores/mis-alumnos/${encodeURIComponent(alumnoId)}/evolucion/cargas?${params.toString()}`,
      { method: 'GET' },
    );
  },

  async obtenerEjerciciosEvolucionAlumno(alumnoId: string): Promise<EjercicioEvolucionDto[]> {
    return solicitarJson<EjercicioEvolucionDto[]>(
      `/api/profesores/mis-alumnos/${encodeURIComponent(alumnoId)}/evolucion/ejercicios`,
      { method: 'GET' },
    );
  },
};
