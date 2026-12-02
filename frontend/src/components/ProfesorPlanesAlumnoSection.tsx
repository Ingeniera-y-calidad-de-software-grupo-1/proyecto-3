import React, { useState, useEffect, useCallback, useRef } from 'react';
import { VolverButton } from './VolverButton';
import {
  AlumnoPropioDto,
  apiIdentidad,
  BloqueEstructura,
  CondicionVigenciaPlan,
  ConvencionCarga,
  EjercicioCatalogoDto,
  ErrorApi,
  ModalidadEjercicio,
  ModalidadPlan,
  VistaConfiguracionEstructuraDto,
  VistaDetallePlanDto,
  VistaResumenPlanDto,
} from '../services/api';

interface ProfesorPlanesAlumnoSectionProps {
  alumno: AlumnoPropioDto;
  planInicialId?: string | null;
  onVolverAlumnos: () => void;
  onVerSeguimientoPlan?: (planId: string) => void;
  onSesionExpirada: (mensaje: string) => void;
}

interface OcurrenciaEditableForm {
  id: string;
  ejercicioId: string;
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
  bloque: BloqueEstructura;
  cantidadSeriesTexto: string;
  repeticionesTexto: string;
  segundosTexto: string;
  descansoTexto: string;
  cargaKgTexto: string;
}

interface EstructuraSemanaEditableForm {
  semana: number;
  vueltasTexto: string;
  repeticionesTexto: string;
  segundosTexto: string;
  rirObjetivoTexto: string;
}

interface EstructuraConfigEditableForm {
  estructura: BloqueEstructura;
  micropausaTexto: string;
  macropausaTexto: string;
  semanas: EstructuraSemanaEditableForm[];
}

function crearConfiguracionesEstructurasIniciales(
  duracionSemanas: number = 4,
  existentes?: VistaConfiguracionEstructuraDto[],
): EstructuraConfigEditableForm[] {
  const bloques: BloqueEstructura[] = ['E1', 'E2', 'E3'];
  return bloques.map((b) => {
    const previa = existentes?.find((c) => c.estructura === b);
    const semanas: EstructuraSemanaEditableForm[] = [];
    for (let sem = 1; sem <= duracionSemanas; sem += 1) {
      const semPrevia = previa?.semanas?.find((s) => s.semana === sem);
      semanas.push({
        semana: sem,
        vueltasTexto:
          semPrevia?.vueltas !== null && semPrevia?.vueltas !== undefined
            ? String(semPrevia.vueltas)
            : '',
        repeticionesTexto:
          semPrevia?.repeticiones !== null && semPrevia?.repeticiones !== undefined
            ? String(semPrevia.repeticiones)
            : '',
        segundosTexto:
          semPrevia?.segundos !== null && semPrevia?.segundos !== undefined
            ? String(semPrevia.segundos)
            : '',
        rirObjetivoTexto:
          semPrevia?.rirObjetivo !== null && semPrevia?.rirObjetivo !== undefined
            ? String(semPrevia.rirObjetivo)
            : '',
      });
    }
    return {
      estructura: b,
      micropausaTexto:
        previa?.micropausaSegundos !== null && previa?.micropausaSegundos !== undefined
          ? String(previa.micropausaSegundos)
          : '30',
      macropausaTexto:
        previa?.macropausaSegundos !== null && previa?.macropausaSegundos !== undefined
          ? String(previa.macropausaSegundos)
          : '90',
      semanas,
    };
  });
}

interface CalentamientoEditableForm {
  id: string;
  ejercicioId: string;
  nombreEjercicio: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  indicaciones: string | null;
  videoId: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
  ejercicioActivoEnCatalogo: boolean;
  cantidadSeriesTexto: string;
  repeticionesTexto: string;
  segundosTexto: string;
  notaCalentamientoTexto: string;
}

interface DiaEditableForm {
  id: string;
  calentamiento: CalentamientoEditableForm[];
  ocurrencias: OcurrenciaEditableForm[];
}

interface ConfirmacionQuitarEjercicio {
  diaId: string;
  indiceDia: number;
  itemId: string;
  nombreEjercicio: string;
  seccion: 'PRINCIPAL' | 'CALENTAMIENTO';
}

const IconoPapelera: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

interface ModalInfoEjercicioData {
  nombre: string;
  grupoMuscular: string;
  modalidad: ModalidadEjercicio;
  indicaciones: string | null;
  videoUrlEmbed: string | null;
  videoUrlExterna: string | null;
}

let contadorTemporalLocal = 1;
function generarIdTemporal(prefijo: string): string {
  contadorTemporalLocal += 1;
  return `${prefijo}-temp-${Date.now()}-${contadorTemporalLocal}`;
}

function formatearConvencionCarga(
  admiteCarga: boolean,
  convencion: ConvencionCarga | null,
): string {
  if (!admiteCarga) {
    return 'Sin carga externa';
  }
  switch (convencion) {
    case 'TOTAL':
      return 'Carga total';
    case 'POR_MANCUERNA':
      return 'Por mancuerna';
    case 'MAQUINA':
      return 'Selector en máquina';
    default:
      return 'Con carga';
  }
}

function formatearFechaArgentina(fechaIso: string | null | undefined): string {
  if (!fechaIso) return '';
  const limpio = fechaIso.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpio)) return limpio;
  const [anio, mes, dia] = limpio.split('-');
  return `${dia}/${mes}/${anio}`;
}

function formatearEtiquetaVigencia(condicion: CondicionVigenciaPlan | null): string {
  switch (condicion) {
    case 'VIGENTE':
      return 'Vigente';
    case 'FUTURO':
      return 'Futuro';
    case 'VENCIDO':
      return 'Vencido';
    default:
      return 'Borrador';
  }
}

function clasePillVigencia(condicion: CondicionVigenciaPlan | null): string {
  switch (condicion) {
    case 'VIGENTE':
      return 'pill-active';
    case 'FUTURO':
      return 'pill-info';
    case 'VENCIDO':
      return 'pill-inactive';
    default:
      return 'pill-inactive';
  }
}

function calcularFechaFinVistaPrevia(fechaInicio: string, semanasTexto: string): string | null {
  const limpio = fechaInicio.trim();
  const semanas = Number(semanasTexto);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(limpio) ||
    !Number.isInteger(semanas) ||
    semanas < 1 ||
    semanas > 4
  ) {
    return null;
  }
  const [anio, mes, dia] = limpio.split('-').map(Number);
  const utc = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    Number.isNaN(utc.getTime()) ||
    utc.getUTCFullYear() !== anio ||
    utc.getUTCMonth() !== mes - 1 ||
    utc.getUTCDate() !== dia
  ) {
    return null;
  }
  utc.setUTCDate(utc.getUTCDate() + (7 * semanas - 1));
  const y = String(utc.getUTCFullYear()).padStart(4, '0');
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parsearEnteroOpcional(texto: string, etiqueta: string): number | null {
  const limpio = texto.trim();
  if (limpio === '') {
    return null;
  }
  if (!/^-?\d+$/.test(limpio)) {
    throw new Error(`${etiqueta} debe ser un número entero válido.`);
  }
  return Number(limpio);
}

function parsearDecimalOpcional(texto: string, etiqueta: string): number | null {
  const limpio = texto.trim().replace(',', '.');
  if (limpio === '') {
    return null;
  }
  if (!/^-?\d+(\.\d{1,2})?$/.test(limpio)) {
    throw new Error(`${etiqueta} debe ser un número con hasta 2 decimales.`);
  }
  return Number(limpio);
}

function serializarBorradorParaComparar(
  nombre: string,
  objetivo: string,
  preparacion: string,
  fechaInicio: string,
  semanas: string,
  dias: DiaEditableForm[],
  modalidad: ModalidadPlan = 'CIRCUITO_SEMANAL',
  configuraciones: EstructuraConfigEditableForm[] = [],
): string {
  return JSON.stringify({
    m: modalidad,
    n: nombre.trim(),
    o: objetivo.trim(),
    p: preparacion.trim(),
    f: fechaInicio.trim(),
    s: semanas.trim(),
    cfg: configuraciones.map((c) => ({
      e: c.estructura,
      micro: c.micropausaTexto.trim(),
      macro: c.macropausaTexto.trim(),
      sems: c.semanas.map((sem) => ({
        w: sem.semana,
        v: sem.vueltasTexto.trim(),
        r: sem.repeticionesTexto.trim(),
        s: sem.segundosTexto.trim(),
        rir: sem.rirObjetivoTexto.trim(),
      })),
    })),
    d: dias.map((d) => ({
      id: d.id,
      cal: d.calentamiento.map((c) => ({
        id: c.id,
        ejId: c.ejercicioId,
        series: c.cantidadSeriesTexto.trim(),
        reps: c.repeticionesTexto.trim(),
        segs: c.segundosTexto.trim(),
        nota: c.notaCalentamientoTexto.trim(),
      })),
      ocs: d.ocurrencias.map((oc) => ({
        id: oc.id,
        ejId: oc.ejercicioId,
        b: oc.bloque,
        series: oc.cantidadSeriesTexto.trim(),
        reps: oc.repeticionesTexto.trim(),
        segs: oc.segundosTexto.trim(),
        descanso: oc.descansoTexto.trim(),
        carga: oc.cargaKgTexto.trim(),
      })),
    })),
  });
}

export const ProfesorPlanesAlumnoSection: React.FC<ProfesorPlanesAlumnoSectionProps> = ({
  alumno,
  planInicialId = null,
  onVolverAlumnos,
  onVerSeguimientoPlan,
  onSesionExpirada,
}) => {
  const [planes, setPlanes] = useState<VistaResumenPlanDto[]>([]);
  const [fechaActualArgentina, setFechaActualArgentina] = useState<string>('');
  const [cargandoListado, setCargandoListado] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [mensajeFeedback, setMensajeFeedback] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  // Plan abierto (borrador o publicado)
  const [planAbierto, setPlanAbierto] = useState<VistaDetallePlanDto | null>(null);
  const [cargandoPlan, setCargandoPlan] = useState(false);
  const [creandoActualizacion, setCreandoActualizacion] = useState(false);
  const [descartandoBorrador, setDescartandoBorrador] = useState(false);
  const [confirmandoDescartarBorrador, setConfirmandoDescartarBorrador] = useState(false);
  const [motivoActualizacionTexto, setMotivoActualizacionTexto] = useState('');
  const [errorAccionPlan, setErrorAccionPlan] = useState<string | null>(null);
  const [avisoSesionEnCurso, setAvisoSesionEnCurso] = useState<{
    sesionId: string;
    versionPlan: number;
    mensaje: string;
  } | null>(null);

  // Navegación interna entre días: null = Plan completo (resumen general), string = id del día enfocado
  const [diaSeleccionadoId, setDiaSeleccionadoId] = useState<string | null>(null);

  // Estado editable del borrador
  const [modalidadBorrador, setModalidadBorrador] = useState<ModalidadPlan>('CIRCUITO_SEMANAL');
  const [configuracionesEstructuras, setConfiguracionesEstructuras] = useState<
    EstructuraConfigEditableForm[]
  >(() => crearConfiguracionesEstructurasIniciales(4));
  const [bloqueDestinoOcurrencia, setBloqueDestinoOcurrencia] = useState<BloqueEstructura>('E1');
  const [semanaVisualizadaBorrador, setSemanaVisualizadaBorrador] = useState<number>(1);
  const [destinoModalCatalogo, setDestinoModalCatalogo] = useState<
    'CALENTAMIENTO' | BloqueEstructura
  >('E1');
  const [confirmacionModalCatalogo, setConfirmacionModalCatalogo] = useState<string | null>(null);
  const [incorporadosEnModal, setIncorporadosEnModal] = useState<Record<string, number>>({});
  const ultimaIncorporacionRef = useRef<{ ejercicioId: string; ts: number } | null>(null);
  const [confirmacionQuitar, setConfirmacionQuitar] = useState<ConfirmacionQuitarEjercicio | null>(
    null,
  );

  const [nombreBorrador, setNombreBorrador] = useState('');
  const [objetivoBorrador, setObjetivoBorrador] = useState('');
  const [preparacionBorrador, setPreparacionBorrador] = useState('');
  const [fechaInicioBorrador, setFechaInicioBorrador] = useState('');
  const [semanasBorradorTexto, setSemanasBorradorTexto] = useState('');
  const [diasBorrador, setDiasBorrador] = useState<DiaEditableForm[]>([]);
  const [guardandoBorrador, setGuardandoBorrador] = useState(false);

  // Snapshot de último estado guardado para calcular cambios sin guardar
  const snapshotUltimoGuardadoRef = useRef<string>('');

  // Validaciones pre-publicación
  const [erroresValidacionPublicar, setErroresValidacionPublicar] = useState<string[]>([]);
  const [mostrandoConfirmacionPublicar, setMostrandoConfirmacionPublicar] = useState(false);
  const [publicandoPlan, setPublicandoPlan] = useState(false);

  // Catálogo compartido de ejercicios activos
  const [catalogoActivo, setCatalogoActivo] = useState<EjercicioCatalogoDto[]>([]);
  const [gruposCatalogo, setGruposCatalogo] = useState<string[]>([]);
  const [busquedaCatalogoModal, setBusquedaCatalogoModal] = useState('');
  const [grupoFiltroModal, setGrupoFiltroModal] = useState('');
  const [modalCatalogoDiaId, setModalCatalogoDiaId] = useState<string | null>(null);

  // Selector rápido por día (para compatibilidad de selección directa)
  const [ejercicioSeleccionadoPorDia, setEjercicioSeleccionadoPorDia] = useState<
    Record<string, string>
  >({});

  // Modal bajo demanda de video e información técnica
  const [modalInfoEjercicio, setModalInfoEjercicio] = useState<ModalInfoEjercicioData | null>(null);

  const sincronizarFormularioDesdePlan = useCallback((detalle: VistaDetallePlanDto) => {
    const modInit = detalle.modalidad ?? 'INDIVIDUAL';
    const nombreInit = detalle.nombre ?? '';
    const objInit = detalle.objetivoEntrenamiento ?? '';
    const prepInit = detalle.preparacionFisica ?? '';
    const inicioInit = detalle.fechaInicio ?? '';
    const semInit =
      detalle.semanas !== null && detalle.semanas !== undefined ? String(detalle.semanas) : '';
    const semanasNum = detalle.semanas ?? 4;
    const configsInit = crearConfiguracionesEstructurasIniciales(
      semanasNum,
      detalle.configuracionEstructuras,
    );

    const diasInit: DiaEditableForm[] = detalle.dias.map((d) => ({
      id: d.id,
      calentamiento: (d.calentamiento ?? []).map((cal) => ({
        id: cal.id,
        ejercicioId: cal.ejercicioId,
        nombreEjercicio: cal.nombreEjercicio,
        grupoMuscular: cal.grupoMuscular,
        modalidad: cal.modalidad,
        indicaciones: cal.indicaciones,
        videoId: cal.videoId,
        videoUrlEmbed: cal.videoUrlEmbed,
        videoUrlExterna: cal.videoUrlExterna,
        ejercicioActivoEnCatalogo: cal.ejercicioActivoEnCatalogo,
        cantidadSeriesTexto:
          cal.cantidadSeries !== null && cal.cantidadSeries !== undefined
            ? String(cal.cantidadSeries)
            : '',
        repeticionesTexto:
          cal.repeticionesPrescritas !== null && cal.repeticionesPrescritas !== undefined
            ? String(cal.repeticionesPrescritas)
            : '',
        segundosTexto:
          cal.segundosPrescritos !== null && cal.segundosPrescritos !== undefined
            ? String(cal.segundosPrescritos)
            : '',
        notaCalentamientoTexto: cal.notaCalentamiento ?? '',
      })),
      ocurrencias: d.ocurrencias.map((oc) => ({
        id: oc.id,
        ejercicioId: oc.ejercicioId,
        nombreEjercicio: oc.nombreEjercicio,
        grupoMuscular: oc.grupoMuscular,
        modalidad: oc.modalidad,
        admiteCarga: oc.admiteCarga,
        convencionCarga: oc.convencionCarga,
        indicaciones: oc.indicaciones,
        videoId: oc.videoId,
        videoUrlEmbed: oc.videoUrlEmbed,
        videoUrlExterna: oc.videoUrlExterna,
        ejercicioActivoEnCatalogo: oc.ejercicioActivoEnCatalogo,
        bloque: oc.bloque ?? 'E1',
        cantidadSeriesTexto:
          oc.cantidadSeries !== null && oc.cantidadSeries !== undefined
            ? String(oc.cantidadSeries)
            : '',
        repeticionesTexto:
          oc.repeticionesPrescritas !== null && oc.repeticionesPrescritas !== undefined
            ? String(oc.repeticionesPrescritas)
            : '',
        segundosTexto:
          oc.segundosPrescritos !== null && oc.segundosPrescritos !== undefined
            ? String(oc.segundosPrescritos)
            : '',
        descansoTexto:
          oc.descansoSegundos !== null && oc.descansoSegundos !== undefined
            ? String(oc.descansoSegundos)
            : '',
        cargaKgTexto: oc.cargaKg !== null && oc.cargaKg !== undefined ? String(oc.cargaKg) : '',
      })),
    }));

    setModalidadBorrador(modInit);
    setConfiguracionesEstructuras(configsInit);
    setSemanaVisualizadaBorrador(1);
    setNombreBorrador(nombreInit);
    setObjetivoBorrador(objInit);
    setPreparacionBorrador(prepInit);
    setFechaInicioBorrador(inicioInit);
    setSemanasBorradorTexto(semInit);
    setDiasBorrador(diasInit);

    // Inicializar día seleccionado en el primer día disponible
    if (diasInit.length > 0) {
      setDiaSeleccionadoId(diasInit[0].id);
    } else {
      setDiaSeleccionadoId(null);
    }

    snapshotUltimoGuardadoRef.current = serializarBorradorParaComparar(
      nombreInit,
      objInit,
      prepInit,
      inicioInit,
      semInit,
      diasInit,
      modInit,
      configsInit,
    );
    setMostrandoConfirmacionPublicar(false);
    setConfirmandoDescartarBorrador(false);
    setMotivoActualizacionTexto('');
    setErrorAccionPlan(null);
    setErroresValidacionPublicar([]);
    setModalInfoEjercicio(null);
    setModalCatalogoDiaId(null);
  }, []);

  const estadoActualSerializado = serializarBorradorParaComparar(
    nombreBorrador,
    objetivoBorrador,
    preparacionBorrador,
    fechaInicioBorrador,
    semanasBorradorTexto,
    diasBorrador,
    modalidadBorrador,
    configuracionesEstructuras,
  );
  const tieneCambiosSinGuardar =
    Boolean(snapshotUltimoGuardadoRef.current) &&
    estadoActualSerializado !== snapshotUltimoGuardadoRef.current;

  const cargarPlanesAlumno = useCallback(async () => {
    setCargandoListado(true);
    setErrorGeneral(null);
    try {
      const data = await apiIdentidad.listarPlanesAlumno(alumno.id);
      setPlanes(data.planes);
      setFechaActualArgentina(data.fechaActualArgentina);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorGeneral(
        err instanceof Error ? err.message : 'No se pudieron cargar los planes del alumno.',
      );
    } finally {
      setCargandoListado(false);
    }
  }, [alumno.id, onSesionExpirada]);

  const cargarCatalogoActivo = useCallback(async () => {
    try {
      const res = await apiIdentidad.listarEjercicios({
        busqueda: '',
        grupoMuscular: '',
        soloActivos: true,
      });
      setCatalogoActivo(res.ejercicios);
      if (res.gruposMusculares.length > 0) {
        setGruposCatalogo(res.gruposMusculares);
      }
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
      }
    }
  }, [onSesionExpirada]);

  useEffect(() => {
    cargarPlanesAlumno();
  }, [cargarPlanesAlumno]);

  useEffect(() => {
    cargarCatalogoActivo();
  }, [cargarCatalogoActivo]);

  const planInicialAbiertoRef = useRef<string | null>(null);
  useEffect(() => {
    if (!planInicialId || planInicialAbiertoRef.current === planInicialId) {
      return;
    }
    planInicialAbiertoRef.current = planInicialId;
    setCargandoPlan(true);
    apiIdentidad
      .obtenerPlanProfesor(planInicialId)
      .then((detalle) => {
        setPlanAbierto(detalle);
        sincronizarFormularioDesdePlan(detalle);
      })
      .catch(() => {
        // Mantener listado si falla la apertura directa
      })
      .finally(() => {
        setCargandoPlan(false);
      });
  }, [planInicialId, sincronizarFormularioDesdePlan]);

  const abrirPlan = async (planId: string) => {
    if (tieneCambiosSinGuardar) {
      const confirma = window.confirm(
        'Tenés cambios sin guardar en el borrador actual. ¿Querés descartarlos y abrir este plan?',
      );
      if (!confirma) {
        return;
      }
    }
    setCargandoPlan(true);
    setMensajeFeedback(null);
    try {
      const detalle = await apiIdentidad.obtenerPlanProfesor(planId);
      setPlanAbierto(detalle);
      sincronizarFormularioDesdePlan(detalle);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setMensajeFeedback({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo abrir el plan seleccionado.',
      });
    } finally {
      setCargandoPlan(false);
    }
  };

  const manejarCrearNuevoBorrador = async () => {
    if (tieneCambiosSinGuardar) {
      const confirma = window.confirm(
        'Tenés cambios sin guardar en el borrador actual. ¿Querés descartarlos y crear uno nuevo?',
      );
      if (!confirma) {
        return;
      }
    }
    setMensajeFeedback(null);
    setCargandoPlan(true);
    try {
      const nuevo = await apiIdentidad.crearBorradorPlan(alumno.id, {
        nombre: `Plan de ${alumno.nombre}`,
        modalidad: 'CIRCUITO_SEMANAL',
        fechaInicioPropuesta: fechaActualArgentina || null,
        semanas: 4,
        dias: [{ id: generarIdTemporal('dia'), ocurrencias: [] }],
      });
      await cargarPlanesAlumno();
      setPlanAbierto(nuevo);
      sincronizarFormularioDesdePlan(nuevo);
      setMensajeFeedback({
        tipo: 'exito',
        texto:
          'Se creó un nuevo borrador de plan. Podés estructurar los días y ejercicios mediante la planilla.',
      });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setMensajeFeedback({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo crear el borrador del plan.',
      });
    } finally {
      setCargandoPlan(false);
    }
  };

  const agregarDiaAlBorrador = () => {
    if (diasBorrador.length >= 5) {
      setMensajeFeedback({
        tipo: 'error',
        texto: 'El plan admite entre 1 y 5 días de entrenamiento.',
      });
      return;
    }
    const nuevoId = generarIdTemporal('dia');
    setDiasBorrador((prev) => [...prev, { id: nuevoId, calentamiento: [], ocurrencias: [] }]);
    setDiaSeleccionadoId(nuevoId);
  };

  const quitarDiaDelBorrador = (diaId: string, indiceDia: number) => {
    const confirma = window.confirm(
      `¿Confirmás quitar el Día ${indiceDia + 1}? Sus ejercicios prescritos se eliminarán del borrador.`,
    );
    if (!confirma) {
      return;
    }
    setDiasBorrador((prev) => {
      const actualizados = prev.filter((d) => d.id !== diaId);
      if (diaSeleccionadoId === diaId) {
        setDiaSeleccionadoId(actualizados[0]?.id || null);
      }
      return actualizados;
    });
  };

  const moverDiaEnBorrador = (indice: number, direccion: -1 | 1) => {
    const destino = indice + direccion;
    if (destino < 0 || destino >= diasBorrador.length) {
      return;
    }
    setDiasBorrador((prev) => {
      const copia = [...prev];
      const [item] = copia.splice(indice, 1);
      copia.splice(destino, 0, item);
      return copia;
    });
  };

  const agregarOcurrenciaADia = (
    diaId: string,
    ejercicioPersonalizado?: EjercicioCatalogoDto,
    bloqueExplicito?: BloqueEstructura,
  ) => {
    let ejercicio = ejercicioPersonalizado;
    if (!ejercicio) {
      const idSeleccionado = ejercicioSeleccionadoPorDia[diaId] || (catalogoActivo[0]?.id ?? '');
      ejercicio = catalogoActivo.find((e) => e.id === idSeleccionado);
    }

    if (!ejercicio) {
      setMensajeFeedback({
        tipo: 'error',
        texto: 'Seleccioná un ejercicio activo del catálogo para incorporarlo al día.',
      });
      return;
    }

    const nuevaOc: OcurrenciaEditableForm = {
      id: generarIdTemporal('oc'),
      ejercicioId: ejercicio.id,
      nombreEjercicio: ejercicio.nombre,
      grupoMuscular: ejercicio.grupoMuscular,
      modalidad: ejercicio.modalidad,
      admiteCarga: ejercicio.admiteCarga,
      convencionCarga: ejercicio.convencionCarga,
      indicaciones: ejercicio.indicaciones,
      videoId: ejercicio.videoId,
      videoUrlEmbed: ejercicio.videoUrlEmbed,
      videoUrlExterna: ejercicio.videoUrlExterna,
      ejercicioActivoEnCatalogo: ejercicio.activo,
      bloque: bloqueExplicito || bloqueDestinoOcurrencia || 'E1',
      cantidadSeriesTexto: '',
      repeticionesTexto: '',
      segundosTexto: '',
      descansoTexto: '',
      cargaKgTexto: '',
    };

    setDiasBorrador((prev) =>
      prev.map((d) => (d.id === diaId ? { ...d, ocurrencias: [...d.ocurrencias, nuevaOc] } : d)),
    );
    setErroresValidacionPublicar([]);
  };

  const agregarCalentamientoADia = (diaId: string, ejercicio: EjercicioCatalogoDto) => {
    const nuevoCal: CalentamientoEditableForm = {
      id: generarIdTemporal('cal'),
      ejercicioId: ejercicio.id,
      nombreEjercicio: ejercicio.nombre,
      grupoMuscular: ejercicio.grupoMuscular,
      modalidad: ejercicio.modalidad,
      indicaciones: ejercicio.indicaciones,
      videoId: ejercicio.videoId,
      videoUrlEmbed: ejercicio.videoUrlEmbed,
      videoUrlExterna: ejercicio.videoUrlExterna,
      ejercicioActivoEnCatalogo: ejercicio.activo,
      cantidadSeriesTexto: '2',
      repeticionesTexto: ejercicio.modalidad === 'REPETICIONES' ? '10' : '',
      segundosTexto: ejercicio.modalidad === 'TIEMPO' ? '30' : '',
      notaCalentamientoTexto: '',
    };

    setDiasBorrador((prev) =>
      prev.map((d) =>
        d.id === diaId ? { ...d, calentamiento: [...d.calentamiento, nuevoCal] } : d,
      ),
    );
    setErroresValidacionPublicar([]);
  };

  const moverCalentamientoEnDia = (diaId: string, indiceCal: number, direccion: -1 | 1) => {
    setDiasBorrador((prev) =>
      prev.map((d) => {
        if (d.id !== diaId) return d;
        const destino = indiceCal + direccion;
        if (destino < 0 || destino >= d.calentamiento.length) return d;
        const copia = [...d.calentamiento];
        const [item] = copia.splice(indiceCal, 1);
        copia.splice(destino, 0, item);
        return { ...d, calentamiento: copia };
      }),
    );
  };

  const quitarCalentamientoDeDia = (diaId: string, calId: string) => {
    setDiasBorrador((prev) =>
      prev.map((d) =>
        d.id === diaId ? { ...d, calentamiento: d.calentamiento.filter((c) => c.id !== calId) } : d,
      ),
    );
    setErroresValidacionPublicar([]);
  };

  const actualizarCampoCalentamiento = (
    diaId: string,
    calId: string,
    campo: 'cantidadSeriesTexto' | 'repeticionesTexto' | 'segundosTexto' | 'notaCalentamientoTexto',
    valor: string,
  ) => {
    setDiasBorrador((prev) =>
      prev.map((d) =>
        d.id === diaId
          ? {
              ...d,
              calentamiento: d.calentamiento.map((c) =>
                c.id === calId ? { ...c, [campo]: valor } : c,
              ),
            }
          : d,
      ),
    );
    setErroresValidacionPublicar([]);
  };

  const abrirModalCatalogo = (
    diaId: string,
    destinoInicial: 'CALENTAMIENTO' | BloqueEstructura,
  ) => {
    setDestinoModalCatalogo(destinoInicial);
    setConfirmacionModalCatalogo(null);
    setIncorporadosEnModal({});
    ultimaIncorporacionRef.current = null;
    setModalCatalogoDiaId(diaId);
  };

  const incorporarDesdeModal = (ejercicio: EjercicioCatalogoDto) => {
    if (!modalCatalogoDiaId) return;

    const ahora = Date.now();
    if (
      ultimaIncorporacionRef.current &&
      ultimaIncorporacionRef.current.ejercicioId === ejercicio.id &&
      ahora - ultimaIncorporacionRef.current.ts < 350
    ) {
      return;
    }
    ultimaIncorporacionRef.current = { ejercicioId: ejercicio.id, ts: ahora };

    const numDia = diasBorrador.findIndex((d) => d.id === modalCatalogoDiaId) + 1;
    let etiquetaDestino = 'Ejercicios principales';
    if (destinoModalCatalogo === 'CALENTAMIENTO') {
      agregarCalentamientoADia(modalCatalogoDiaId, ejercicio);
      etiquetaDestino = 'Calentamiento';
    } else {
      agregarOcurrenciaADia(modalCatalogoDiaId, ejercicio, destinoModalCatalogo);
      etiquetaDestino =
        modalidadBorrador === 'CIRCUITO_SEMANAL'
          ? `Bloque ${destinoModalCatalogo}`
          : 'Ejercicios principales';
    }

    setIncorporadosEnModal((prev) => ({
      ...prev,
      [ejercicio.id]: (prev[ejercicio.id] ?? 0) + 1,
    }));
    setConfirmacionModalCatalogo(
      `Ejercicio incorporado: ${ejercicio.nombre} → Día ${numDia} (${etiquetaDestino}).`,
    );
  };

  const confirmarQuitarEjercicioSeleccionado = () => {
    if (!confirmacionQuitar) return;
    if (confirmacionQuitar.seccion === 'CALENTAMIENTO') {
      quitarCalentamientoDeDia(confirmacionQuitar.diaId, confirmacionQuitar.itemId);
    } else {
      quitarOcurrenciaDeDia(confirmacionQuitar.diaId, confirmacionQuitar.itemId);
    }
    setConfirmacionQuitar(null);
  };

  const cambiarBloqueOcurrencia = (
    diaId: string,
    ocurrenciaId: string,
    nuevoBloque: BloqueEstructura,
  ) => {
    setDiasBorrador((prev) =>
      prev.map((d) =>
        d.id === diaId
          ? {
              ...d,
              ocurrencias: d.ocurrencias.map((oc) =>
                oc.id === ocurrenciaId ? { ...oc, bloque: nuevoBloque } : oc,
              ),
            }
          : d,
      ),
    );
    setErroresValidacionPublicar([]);
  };

  const manejarCambioSemanas = (nuevoSemanasTexto: string) => {
    const prevSemanas = Number(semanasBorradorTexto) || 4;
    const nuevoSemanas = Number(nuevoSemanasTexto) || 4;
    if (Number.isInteger(nuevoSemanas) && nuevoSemanas >= 1 && nuevoSemanas <= 4) {
      if (nuevoSemanas < prevSemanas) {
        let teniaValores = false;
        for (const conf of configuracionesEstructuras) {
          for (const sem of conf.semanas) {
            if (sem.semana > nuevoSemanas) {
              if (
                sem.vueltasTexto.trim() !== '' ||
                sem.repeticionesTexto.trim() !== '' ||
                sem.segundosTexto.trim() !== '' ||
                sem.rirObjetivoTexto.trim() !== ''
              ) {
                teniaValores = true;
                break;
              }
            }
          }
        }
        if (teniaValores) {
          const confirma = window.confirm(
            `Al reducir la duración a ${nuevoSemanas} semana(s) se descartarán las prescripciones de las semanas posteriores. ¿Continuar?`,
          );
          if (!confirma) return;
        }
      }
      setConfiguracionesEstructuras((prev) =>
        prev.map((conf) => {
          const semanasAjustadas: EstructuraSemanaEditableForm[] = [];
          for (let s = 1; s <= nuevoSemanas; s += 1) {
            const existente = conf.semanas.find((item) => item.semana === s);
            if (existente) {
              semanasAjustadas.push(existente);
            } else {
              semanasAjustadas.push({
                semana: s,
                vueltasTexto: '',
                repeticionesTexto: '',
                segundosTexto: '',
                rirObjetivoTexto: '',
              });
            }
          }
          return { ...conf, semanas: semanasAjustadas };
        }),
      );
    }
    setSemanasBorradorTexto(nuevoSemanasTexto);
    const duracion = Number(nuevoSemanasTexto) || 4;
    setSemanaVisualizadaBorrador((prev) => Math.min(prev, Math.max(1, duracion)));
  };

  const actualizarPausaEstructura = (
    estructura: BloqueEstructura,
    campo: 'micropausaTexto' | 'macropausaTexto',
    valor: string,
  ) => {
    setConfiguracionesEstructuras((prev) =>
      prev.map((c) => (c.estructura === estructura ? { ...c, [campo]: valor } : c)),
    );
    setErroresValidacionPublicar([]);
  };

  const actualizarPrescripcionSemanaEstructura = (
    estructura: BloqueEstructura,
    semana: number,
    campo: 'vueltasTexto' | 'repeticionesTexto' | 'segundosTexto' | 'rirObjetivoTexto',
    valor: string,
  ) => {
    setConfiguracionesEstructuras((prev) =>
      prev.map((c) => {
        if (c.estructura !== estructura) return c;
        return {
          ...c,
          semanas: c.semanas.map((s) => (s.semana === semana ? { ...s, [campo]: valor } : s)),
        };
      }),
    );
    setErroresValidacionPublicar([]);
  };

  const copiarSemanaAnteriorEstructura = (estructura: BloqueEstructura, semanaDestino: number) => {
    if (semanaDestino <= 1) return;
    const semanaOrigen = semanaDestino - 1;
    setConfiguracionesEstructuras((prev) =>
      prev.map((c) => {
        if (c.estructura !== estructura) return c;
        const semOrigenData = c.semanas.find((s) => s.semana === semanaOrigen);
        const semDestinoData = c.semanas.find((s) => s.semana === semanaDestino);
        if (!semOrigenData) return c;

        const tieneDatos =
          semDestinoData &&
          (semDestinoData.vueltasTexto.trim() !== '' ||
            semDestinoData.repeticionesTexto.trim() !== '' ||
            semDestinoData.segundosTexto.trim() !== '' ||
            semDestinoData.rirObjetivoTexto.trim() !== '');

        if (tieneDatos) {
          const confirma = window.confirm(
            `La Semana ${semanaDestino} ya tiene valores. ¿Deseás sobrescribirla con los datos de la Semana ${semanaOrigen}?`,
          );
          if (!confirma) return c;
        }

        return {
          ...c,
          semanas: c.semanas.map((s) =>
            s.semana === semanaDestino
              ? {
                  ...s,
                  vueltasTexto: semOrigenData.vueltasTexto,
                  repeticionesTexto: semOrigenData.repeticionesTexto,
                  segundosTexto: semOrigenData.segundosTexto,
                  rirObjetivoTexto: semOrigenData.rirObjetivoTexto,
                }
              : s,
          ),
        };
      }),
    );
    setErroresValidacionPublicar([]);
  };

  const quitarOcurrenciaDeDia = (diaId: string, ocurrenciaId: string) => {
    setDiasBorrador((prev) =>
      prev.map((d) =>
        d.id === diaId
          ? { ...d, ocurrencias: d.ocurrencias.filter((o) => o.id !== ocurrenciaId) }
          : d,
      ),
    );
    setErroresValidacionPublicar([]);
  };

  const moverOcurrenciaEnDia = (diaId: string, indice: number, direccion: -1 | 1) => {
    setDiasBorrador((prev) =>
      prev.map((d) => {
        if (d.id !== diaId) {
          return d;
        }
        const destino = indice + direccion;
        if (destino < 0 || destino >= d.ocurrencias.length) {
          return d;
        }
        const copia = [...d.ocurrencias];
        const [item] = copia.splice(indice, 1);
        copia.splice(destino, 0, item);
        return { ...d, ocurrencias: copia };
      }),
    );
  };

  const actualizarCampoOcurrencia = (
    diaId: string,
    ocurrenciaId: string,
    campo:
      | 'cantidadSeriesTexto'
      | 'repeticionesTexto'
      | 'segundosTexto'
      | 'descansoTexto'
      | 'cargaKgTexto',
    valor: string,
  ) => {
    setDiasBorrador((prev) =>
      prev.map((d) =>
        d.id === diaId
          ? {
              ...d,
              ocurrencias: d.ocurrencias.map((oc) =>
                oc.id === ocurrenciaId ? { ...oc, [campo]: valor } : oc,
              ),
            }
          : d,
      ),
    );
    setErroresValidacionPublicar([]);
  };

  const construirPayloadBorrador = () => {
    const semanasNum = parsearEnteroOpcional(semanasBorradorTexto, 'La duración en semanas');
    const diasPayload = diasBorrador.map((d, idxDia) => ({
      id: d.id,
      calentamiento: d.calentamiento.map((cal, idxCal) => {
        const etiquetaCal = `Día ${idxDia + 1}, calentamiento #${idxCal + 1} (${cal.nombreEjercicio})`;
        return {
          id: cal.id,
          ejercicioId: cal.ejercicioId,
          cantidadSeries: parsearEnteroOpcional(
            cal.cantidadSeriesTexto,
            `Las series en ${etiquetaCal}`,
          ),
          repeticionesPrescritas:
            cal.modalidad === 'REPETICIONES'
              ? parsearEnteroOpcional(cal.repeticionesTexto, `Las repeticiones en ${etiquetaCal}`)
              : null,
          segundosPrescritos:
            cal.modalidad === 'TIEMPO'
              ? parsearEnteroOpcional(cal.segundosTexto, `Los segundos en ${etiquetaCal}`)
              : null,
          notaCalentamiento:
            cal.notaCalentamientoTexto.trim().length > 0 ? cal.notaCalentamientoTexto.trim() : null,
        };
      }),
      ocurrencias: d.ocurrencias.map((oc, idxOc) => {
        const etiquetaOc = `Día ${idxDia + 1}, ejercicio #${idxOc + 1} (${oc.nombreEjercicio})`;
        return {
          id: oc.id,
          ejercicioId: oc.ejercicioId,
          bloque: oc.bloque || 'E1',
          cantidadSeries: parsearEnteroOpcional(
            oc.cantidadSeriesTexto,
            `Las series en ${etiquetaOc}`,
          ),
          repeticionesPrescritas:
            oc.modalidad === 'REPETICIONES'
              ? parsearEnteroOpcional(oc.repeticionesTexto, `Las repeticiones en ${etiquetaOc}`)
              : null,
          segundosPrescritos:
            oc.modalidad === 'TIEMPO'
              ? parsearEnteroOpcional(oc.segundosTexto, `Los segundos en ${etiquetaOc}`)
              : null,
          descansoSegundos: parsearEnteroOpcional(oc.descansoTexto, `El descanso en ${etiquetaOc}`),
          cargaKg: oc.admiteCarga
            ? parsearDecimalOpcional(oc.cargaKgTexto, `La carga (kg) en ${etiquetaOc}`)
            : null,
        };
      }),
    }));

    const configuracionEstructurasPayload =
      modalidadBorrador === 'CIRCUITO_SEMANAL'
        ? configuracionesEstructuras.map((conf) => ({
            estructura: conf.estructura,
            micropausaSegundos: parsearEnteroOpcional(
              conf.micropausaTexto,
              `La micropausa de ${conf.estructura}`,
            ),
            macropausaSegundos: parsearEnteroOpcional(
              conf.macropausaTexto,
              `La macropausa de ${conf.estructura}`,
            ),
            semanas: conf.semanas
              .filter((s) => s.semana <= (semanasNum ?? 4))
              .map((s) => ({
                semana: s.semana,
                vueltas: parsearEnteroOpcional(
                  s.vueltasTexto,
                  `Las vueltas de la Semana ${s.semana} en ${conf.estructura}`,
                ),
                repeticiones: parsearEnteroOpcional(
                  s.repeticionesTexto,
                  `Las repeticiones de la Semana ${s.semana} en ${conf.estructura}`,
                ),
                segundos: parsearEnteroOpcional(
                  s.segundosTexto,
                  `Los segundos de la Semana ${s.semana} en ${conf.estructura}`,
                ),
                rirObjetivo: parsearEnteroOpcional(
                  s.rirObjetivoTexto,
                  `El RIR de la Semana ${s.semana} en ${conf.estructura}`,
                ),
              })),
          }))
        : undefined;

    return {
      modalidad: modalidadBorrador,
      nombre: nombreBorrador.trim().length > 0 ? nombreBorrador : null,
      objetivoEntrenamiento: objetivoBorrador.trim().length > 0 ? objetivoBorrador : null,
      preparacionFisica: preparacionBorrador.trim().length > 0 ? preparacionBorrador : null,
      fechaInicioPropuesta: fechaInicioBorrador.trim().length > 0 ? fechaInicioBorrador : null,
      semanas: semanasNum,
      dias: diasPayload,
      configuracionEstructuras: configuracionEstructurasPayload,
    };
  };

  const manejarGuardarBorrador = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    if (!planAbierto) {
      return null;
    }

    setMensajeFeedback(null);
    let payload;
    try {
      payload = construirPayloadBorrador();
    } catch (errValidacion) {
      setMensajeFeedback({
        tipo: 'error',
        texto:
          errValidacion instanceof Error
            ? errValidacion.message
            : 'Revisá los valores numéricos ingresados en el borrador.',
      });
      return null;
    }

    setGuardandoBorrador(true);
    setErrorAccionPlan(null);
    try {
      const actualizado = await apiIdentidad.guardarBorradorPlan(planAbierto.id, {
        revisionEsperada: planAbierto.revision,
        ...payload,
      });
      setPlanAbierto(actualizado);
      sincronizarFormularioDesdePlan(actualizado);
      await cargarPlanesAlumno();
      setMensajeFeedback({
        tipo: 'exito',
        texto: `Borrador guardado correctamente (revisión #${actualizado.revision}).`,
      });
      return actualizado;
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return null;
      }
      const msg = err instanceof Error ? err.message : 'No se pudo guardar el borrador.';
      setErrorAccionPlan(msg);
      setMensajeFeedback({
        tipo: 'error',
        texto: msg,
      });
      return null;
    } finally {
      setGuardandoBorrador(false);
    }
  };

  const validarCamposPublicacion = (): string[] => {
    const errores: string[] = [];
    const nombreLimpio = nombreBorrador.trim();
    if (nombreLimpio.length < 1 || nombreLimpio.length > 100) {
      errores.push('El nombre del plan es obligatorio y debe tener entre 1 y 100 caracteres.');
    }

    const objetivoLimpio = objetivoBorrador.trim();
    if (objetivoLimpio.length < 1 || objetivoLimpio.length > 500) {
      errores.push(
        'El objetivo de entrenamiento es obligatorio y debe tener entre 1 y 500 caracteres.',
      );
    }

    const inicioLimpio = fechaInicioBorrador.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inicioLimpio)) {
      errores.push('La fecha de inicio (Argentina) es obligatoria con formato AAAA-MM-DD.');
    }

    const semanasNum = Number(semanasBorradorTexto);
    if (!Number.isInteger(semanasNum) || semanasNum < 1 || semanasNum > 4) {
      errores.push('La duración del plan debe ser de 1 a 4 semanas.');
    }

    if (diasBorrador.length < 1 || diasBorrador.length > 5) {
      errores.push('El plan debe contener entre 1 y 5 días de entrenamiento.');
    }

    // Validar ejercicios opcionales de calentamiento en cada día
    diasBorrador.forEach((dia, idxDia) => {
      const etiquetaDia = `Día ${idxDia + 1}`;
      dia.calentamiento.forEach((cal, idxCal) => {
        const etiquetaCal = `${etiquetaDia}, calentamiento #${idxCal + 1} (${cal.nombreEjercicio})`;
        if (!cal.ejercicioActivoEnCatalogo) {
          errores.push(
            `${etiquetaCal}: el ejercicio fue desactivado en el catálogo. Reemplazalo o quitalo antes de publicar.`,
          );
        }
        const seriesStr = cal.cantidadSeriesTexto.trim();
        if (!/^\d+$/.test(seriesStr) || Number(seriesStr) < 1) {
          errores.push(`${etiquetaCal}: las series deben ser un número entero positivo.`);
        }
        if (cal.modalidad === 'REPETICIONES') {
          const repsStr = cal.repeticionesTexto.trim();
          if (!/^\d+$/.test(repsStr) || Number(repsStr) < 1) {
            errores.push(`${etiquetaCal}: las repeticiones deben ser un número entero positivo.`);
          }
        } else {
          const segsStr = cal.segundosTexto.trim();
          if (!/^\d+$/.test(segsStr) || Number(segsStr) < 1) {
            errores.push(`${etiquetaCal}: los segundos deben ser un número entero positivo.`);
          }
        }
        if (cal.notaCalentamientoTexto.trim().length > 500) {
          errores.push(`${etiquetaCal}: la indicación opcional no puede superar 500 caracteres.`);
        }
      });
    });

    if (modalidadBorrador === 'CIRCUITO_SEMANAL') {
      const bloquesUsadosEnDias = new Set<BloqueEstructura>();

      diasBorrador.forEach((dia, idxDia) => {
        const etiquetaDia = `Día ${idxDia + 1}`;
        if (dia.ocurrencias.length === 0) {
          errores.push(`${etiquetaDia}: debe contener al menos un ejercicio.`);
          return;
        }

        dia.ocurrencias.forEach((oc, idxOc) => {
          const etiquetaOc = `${etiquetaDia}, ejercicio #${idxOc + 1} (${oc.nombreEjercicio})`;

          if (!oc.ejercicioActivoEnCatalogo) {
            errores.push(
              `${etiquetaOc}: el ejercicio fue desactivado en el catálogo. Reemplazalo o quitalo antes de publicar.`,
            );
          }

          if (oc.admiteCarga && oc.cargaKgTexto.trim() !== '') {
            const cargaLimpia = oc.cargaKgTexto.trim().replace(',', '.');
            if (!/^\d+(\.\d{1,2})?$/.test(cargaLimpia) || Number(cargaLimpia) < 0) {
              errores.push(
                `${etiquetaOc}: la carga objetivo debe ser un número mayor o igual a 0 con hasta 2 decimales.`,
              );
            }
          }

          bloquesUsadosEnDias.add(oc.bloque || 'E1');
        });
      });

      for (const bloque of Array.from(bloquesUsadosEnDias).sort()) {
        const conf = configuracionesEstructuras.find((c) => c.estructura === bloque);
        if (!conf) {
          errores.push(`La estructura ${bloque} está utilizada pero no tiene configuración.`);
          continue;
        }

        const microLimpio = conf.micropausaTexto.trim();
        if (microLimpio === '' || !/^\d+$/.test(microLimpio) || Number(microLimpio) < 0) {
          errores.push(
            `Para publicar el plan es obligatorio definir la micropausa en segundos de la estructura ${bloque}.`,
          );
        }

        const macroLimpio = conf.macropausaTexto.trim();
        if (macroLimpio === '' || !/^\d+$/.test(macroLimpio) || Number(macroLimpio) < 0) {
          errores.push(
            `Para publicar el plan es obligatorio definir la macropausa en segundos de la estructura ${bloque}.`,
          );
        }

        let tieneReps = false;
        let tieneTiempo = false;
        for (const d of diasBorrador) {
          for (const oc of d.ocurrencias) {
            if ((oc.bloque || 'E1') === bloque) {
              if (oc.modalidad === 'REPETICIONES') tieneReps = true;
              if (oc.modalidad === 'TIEMPO') tieneTiempo = true;
            }
          }
        }

        for (let sem = 1; sem <= semanasNum; sem += 1) {
          const semConfig = conf.semanas.find((s) => s.semana === sem);
          if (!semConfig) {
            errores.push(
              `Para publicar el plan es obligatorio configurar la Semana ${sem} en la estructura ${bloque}.`,
            );
            continue;
          }

          const vueltasLimpio = semConfig.vueltasTexto.trim();
          if (vueltasLimpio === '' || !/^\d+$/.test(vueltasLimpio) || Number(vueltasLimpio) < 1) {
            errores.push(
              `Para publicar el plan es obligatorio definir las vueltas de la Semana ${sem} en la estructura ${bloque}.`,
            );
          }

          if (tieneReps) {
            const repsLimpio = semConfig.repeticionesTexto.trim();
            if (repsLimpio === '' || !/^\d+$/.test(repsLimpio) || Number(repsLimpio) < 1) {
              errores.push(
                `Para publicar el plan es obligatorio definir las repeticiones de la Semana ${sem} en la estructura ${bloque}.`,
              );
            }
          }

          if (tieneTiempo) {
            const segsLimpio = semConfig.segundosTexto.trim();
            if (segsLimpio === '' || !/^\d+$/.test(segsLimpio) || Number(segsLimpio) < 1) {
              errores.push(
                `Para publicar el plan es obligatorio definir el tiempo en segundos de la Semana ${sem} en la estructura ${bloque}.`,
              );
            }
          }

          if (semConfig.rirObjetivoTexto.trim() !== '') {
            if (tieneTiempo && !tieneReps) {
              errores.push(
                `La estructura ${bloque} con ejercicios por tiempo no admite RIR objetivo en la Semana ${sem}.`,
              );
            } else {
              const rirLimpio = semConfig.rirObjetivoTexto.trim();
              if (!/^\d+$/.test(rirLimpio) || Number(rirLimpio) < 0) {
                errores.push(
                  `El RIR de la Semana ${sem} en la estructura ${bloque} debe ser un número entero mayor o igual a 0.`,
                );
              }
            }
          }
        }
      }

      return errores;
    }

    // Modalidad INDIVIDUAL (legado)
    diasBorrador.forEach((dia, idxDia) => {
      const etiquetaDia = `Día ${idxDia + 1}`;
      if (dia.ocurrencias.length === 0) {
        errores.push(`${etiquetaDia}: debe contener al menos un ejercicio.`);
        return;
      }

      dia.ocurrencias.forEach((oc, idxOc) => {
        const etiquetaOc = `${etiquetaDia}, ejercicio #${idxOc + 1} (${oc.nombreEjercicio})`;

        if (!oc.ejercicioActivoEnCatalogo) {
          errores.push(
            `${etiquetaOc}: el ejercicio fue desactivado en el catálogo. Reemplazalo o quitalo antes de publicar.`,
          );
        }

        const seriesLimpio = oc.cantidadSeriesTexto.trim();
        if (seriesLimpio === '' || !/^\d+$/.test(seriesLimpio) || Number(seriesLimpio) < 1) {
          errores.push(`${etiquetaOc}: debe tener series como un número entero mayor o igual a 1.`);
        }

        if (oc.modalidad === 'REPETICIONES') {
          const repsLimpio = oc.repeticionesTexto.trim();
          if (repsLimpio === '' || !/^\d+$/.test(repsLimpio) || Number(repsLimpio) < 1) {
            errores.push(
              `${etiquetaOc}: debe tener repeticiones como un número entero mayor o igual a 1.`,
            );
          }
        } else {
          const segsLimpio = oc.segundosTexto.trim();
          if (segsLimpio === '' || !/^\d+$/.test(segsLimpio) || Number(segsLimpio) < 1) {
            errores.push(
              `${etiquetaOc}: debe tener tiempo prescrito en segundos como entero mayor o igual a 1.`,
            );
          }
        }

        const descansoLimpio = oc.descansoTexto.trim();
        if (descansoLimpio === '' || !/^\d+$/.test(descansoLimpio) || Number(descansoLimpio) < 0) {
          errores.push(
            `${etiquetaOc}: debe tener descanso en segundos como un número entero mayor o igual a 0.`,
          );
        }

        if (oc.admiteCarga && oc.cargaKgTexto.trim() !== '') {
          const cargaLimpia = oc.cargaKgTexto.trim().replace(',', '.');
          if (!/^\d+(\.\d{1,2})?$/.test(cargaLimpia) || Number(cargaLimpia) < 0) {
            errores.push(
              `${etiquetaOc}: la carga objetivo debe ser un número mayor o igual a 0 con hasta 2 decimales.`,
            );
          }
        }
      });
    });

    return errores;
  };

  const abrirVistaPreviaPublicacion = async () => {
    const errores = validarCamposPublicacion();
    if (errores.length > 0) {
      setErroresValidacionPublicar(errores);
      setMensajeFeedback({
        tipo: 'error',
        texto: 'Completá los campos requeridos antes de publicar el plan.',
      });
      return;
    }
    setErroresValidacionPublicar([]);

    // Guardar borrador automáticamente antes de abrir la confirmación
    const guardado = await manejarGuardarBorrador();
    if (guardado) {
      setMostrandoConfirmacionPublicar(true);
    }
  };

  const confirmarPublicacionPlan = async () => {
    if (!planAbierto) {
      return;
    }
    const esActualizacion = Boolean(planAbierto.esBorradorActualizacion || planAbierto.planBaseId);
    if (esActualizacion && motivoActualizacionTexto.trim().length < 3) {
      setErrorAccionPlan(
        'Ingresá un motivo breve de la actualización (al menos 3 caracteres) antes de publicar.',
      );
      return;
    }

    setMensajeFeedback(null);
    setErrorAccionPlan(null);
    setPublicandoPlan(true);

    try {
      const semanasNum = parsearEnteroOpcional(semanasBorradorTexto, 'La duración en semanas');
      const publicado = await apiIdentidad.publicarPlan(planAbierto.id, {
        revisionEsperada: planAbierto.revision,
        fechaInicio: fechaInicioBorrador.trim().length > 0 ? fechaInicioBorrador.trim() : null,
        semanas: semanasNum,
        motivoActualizacion: esActualizacion ? motivoActualizacionTexto.trim() : undefined,
      });

      setMostrandoConfirmacionPublicar(false);
      setPlanAbierto(publicado);
      sincronizarFormularioDesdePlan(publicado);
      setAvisoSesionEnCurso(publicado.avisoSesionEnCurso ?? null);
      await cargarPlanesAlumno();
      setMensajeFeedback({
        tipo: 'exito',
        texto: esActualizacion
          ? `Se publicó la versión v${publicado.versionNumero ?? 2} de "${publicado.nombre}" (${formatearFechaArgentina(publicado.fechaInicio)} al ${formatearFechaArgentina(publicado.fechaFin)}). Ya está vigente para nuevos entrenamientos.`
          : `El plan "${publicado.nombre}" fue publicado exitosamente (${formatearFechaArgentina(publicado.fechaInicio)} al ${formatearFechaArgentina(publicado.fechaFin)}) y ya está disponible para el alumno.`,
      });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      const msg = err instanceof Error ? err.message : 'No se pudo publicar el plan.';
      setErrorAccionPlan(msg);
      setMensajeFeedback({
        tipo: 'error',
        texto: msg,
      });
    } finally {
      setPublicandoPlan(false);
    }
  };

  const manejarModificarPlanPublicado = async (planId: string) => {
    if (creandoActualizacion) {
      return;
    }
    setCreandoActualizacion(true);
    setMensajeFeedback(null);
    setErrorAccionPlan(null);
    setAvisoSesionEnCurso(null);

    try {
      const { plan: borradorActualizacion, existente } =
        await apiIdentidad.crearBorradorActualizacionPlan(planId);
      setPlanAbierto(borradorActualizacion);
      sincronizarFormularioDesdePlan(borradorActualizacion);
      await cargarPlanesAlumno();
      setMensajeFeedback({
        tipo: 'exito',
        texto: existente
          ? `Se abrió el borrador de actualización ya existente (v${borradorActualizacion.versionNumero ?? 2}).`
          : `Se creó el borrador de actualización (v${borradorActualizacion.versionNumero ?? 2}). Podés editar y guardar sin modificar todavía lo que ve el alumno.`,
      });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'No se pudo iniciar la modificación del plan.';
      setErrorAccionPlan(msg);
      setMensajeFeedback({
        tipo: 'error',
        texto: msg,
      });
    } finally {
      setCreandoActualizacion(false);
    }
  };

  const manejarDescartarBorradorActualizacion = async () => {
    if (!planAbierto || descartandoBorrador) {
      return;
    }
    setDescartandoBorrador(true);
    setMensajeFeedback(null);
    setErrorAccionPlan(null);

    try {
      const res = await apiIdentidad.descartarBorradorActualizacionPlan(planAbierto.id);
      setConfirmandoDescartarBorrador(false);
      await cargarPlanesAlumno();
      if (res.planBaseId) {
        const base = await apiIdentidad.obtenerPlanProfesor(res.planBaseId);
        setPlanAbierto(base);
        sincronizarFormularioDesdePlan(base);
      } else {
        setPlanAbierto(null);
      }
      setMensajeFeedback({
        tipo: 'exito',
        texto:
          'Borrador de actualización descartado. La versión publicada vigente no sufrió cambios.',
      });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'No se pudo descartar el borrador de actualización.';
      setErrorAccionPlan(msg);
      setMensajeFeedback({
        tipo: 'error',
        texto: msg,
      });
    } finally {
      setDescartandoBorrador(false);
    }
  };

  const manejarVolverConConfirmacion = () => {
    if (tieneCambiosSinGuardar) {
      const confirma = window.confirm(
        'Tenés cambios sin guardar en el borrador. ¿Estás seguro de que querés salir sin guardar?',
      );
      if (!confirma) {
        return;
      }
    }
    onVolverAlumnos();
  };

  const fechaFinCalculada = calcularFechaFinVistaPrevia(fechaInicioBorrador, semanasBorradorTexto);

  // Filtrado de ejercicios para el modal de incorporación
  const ejerciciosFiltradosModal = catalogoActivo.filter((ej) => {
    const coincideTexto =
      busquedaCatalogoModal.trim() === '' ||
      ej.nombre.toLowerCase().includes(busquedaCatalogoModal.trim().toLowerCase()) ||
      ej.grupoMuscular.toLowerCase().includes(busquedaCatalogoModal.trim().toLowerCase());
    const coincideGrupo =
      grupoFiltroModal.trim() === '' || ej.grupoMuscular === grupoFiltroModal.trim();
    return coincideTexto && coincideGrupo;
  });

  // Día enfocado en la vista de edición
  const diaActivo = diasBorrador.find((d) => d.id === diaSeleccionadoId);
  const indiceDiaActivo = diasBorrador.findIndex((d) => d.id === diaSeleccionadoId);

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-planes-alumno"
      data-testid="profesor-planes-alumno-section"
    >
      <div className="section-header">
        <VolverButton
          etiqueta="Volver a mis alumnos"
          onClick={manejarVolverConConfirmacion}
          testId="volver-mis-alumnos-button"
        />
        <div className="badge-system">Gestión de Planes • Alumno: {alumno.nombre}</div>
        <div className="list-header">
          <div>
            <h1 id="titulo-planes-alumno">Planes de {alumno.nombre}</h1>
            <p className="subtitle">
              Correo: <strong>{alumno.correo}</strong> • Cuenta:{' '}
              <span
                className={`status-pill ${alumno.estado === 'ACTIVA' ? 'pill-active' : 'pill-inactive'}`}
              >
                {alumno.estado}
              </span>
            </p>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={manejarCrearNuevoBorrador}
              disabled={alumno.estado !== 'ACTIVA' || cargandoPlan}
              data-testid="crear-borrador-plan-button"
            >
              + Nuevo plan en borrador
            </button>
          </div>
        </div>
      </div>

      {mensajeFeedback && (
        <div
          className={`alert alert-${mensajeFeedback.tipo}`}
          role={mensajeFeedback.tipo === 'error' ? 'alert' : 'status'}
          data-testid="planes-profesor-feedback"
        >
          {mensajeFeedback.texto}
        </div>
      )}

      {errorGeneral && (
        <div className="alert alert-error" role="alert">
          {errorGeneral}
        </div>
      )}

      {/* Listado de planes del alumno */}
      <div className="card list-card" style={{ marginBottom: '1.25rem' }}>
        <div className="list-header">
          <h2>Planes registrados ({planes.length})</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={cargarPlanesAlumno}
            disabled={cargandoListado}
            data-testid="refresh-planes-alumno"
          >
            Actualizar lista
          </button>
        </div>

        {cargandoListado ? (
          <p className="empty-state">Cargando planes del alumno...</p>
        ) : planes.length === 0 ? (
          <div className="empty-state" data-testid="planes-alumno-empty">
            <p>Este alumno todavía no tiene planes de entrenamiento.</p>
            <p className="card-helper">
              Creá un nuevo borrador para estructurar sus días y ejercicios en la planilla.
            </p>
          </div>
        ) : (
          <ul className="profesor-list" data-testid="planes-alumno-list">
            {planes.map((plan) => {
              const esBorradorAct = Boolean(
                plan.estado === 'BORRADOR' && (plan.esBorradorActualizacion || plan.planBaseId),
              );
              const esVersionAnt = Boolean(
                plan.estado === 'PUBLICADO' &&
                  (plan.esVersionAnterior || plan.reemplazadoPorPlanId),
              );
              const versionLabel = `v${plan.versionNumero ?? 1}`;

              return (
                <li
                  key={plan.id}
                  className="profesor-item"
                  data-testid={`plan-resumen-item-${plan.id}`}
                >
                  <div className="profesor-info">
                    <div className="profesor-title-row">
                      <span className="profesor-name">{plan.nombre || '(Sin nombre)'}</span>
                      {plan.estado === 'PUBLICADO' && (
                        <span className="status-pill pill-info">{versionLabel}</span>
                      )}
                      <span
                        className={`status-pill ${
                          esBorradorAct
                            ? 'pill-info'
                            : esVersionAnt
                              ? 'pill-inactive'
                              : plan.estado === 'PUBLICADO'
                                ? clasePillVigencia(plan.condicionVigencia)
                                : 'pill-inactive'
                        }`}
                        data-testid={`plan-resumen-badge-${plan.id}`}
                      >
                        {esBorradorAct
                          ? `Borrador de actualización (${versionLabel})`
                          : esVersionAnt
                            ? `Versión anterior (${versionLabel})`
                            : plan.estado === 'PUBLICADO'
                              ? plan.condicionVigencia === 'VIGENTE'
                                ? `Versión vigente (${versionLabel})`
                                : `Publicado • ${formatearEtiquetaVigencia(plan.condicionVigencia)}`
                              : 'Borrador'}
                      </span>
                    </div>
                    <span className="profesor-email">
                      {plan.estado === 'PUBLICADO'
                        ? `Vigencia: ${formatearFechaArgentina(plan.fechaInicio)} al ${formatearFechaArgentina(plan.fechaFin)} (${plan.semanas} sem.)`
                        : `Inicio propuesto: ${formatearFechaArgentina(plan.fechaInicio) || 'Sin definir'} • Duración: ${plan.semanas ? `${plan.semanas} sem.` : 'Sin definir'}`}{' '}
                      • {plan.cantidadDias} día(s) • Autor: {plan.autorNombre}
                      {plan.motivoActualizacion
                        ? ` • Motivo: ${plan.motivoActualizacion}`
                        : ''}
                    </span>
                  </div>
                  <div className="profesor-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => abrirPlan(plan.id)}
                      data-testid={`abrir-plan-${plan.id}`}
                    >
                      {esBorradorAct
                        ? 'Continuar modificación'
                        : plan.estado === 'BORRADOR'
                          ? 'Editar borrador'
                          : esVersionAnt
                            ? 'Ver versión anterior'
                            : 'Ver plan publicado'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Editor de Borrador (Planilla rediseñada) */}
      {planAbierto && planAbierto.estado === 'BORRADOR' && (
        <div className="plan-editor-card" data-testid="editor-borrador-plan">
          {/* 1. Cabecera compacta */}
          <div className="plan-compact-header">
            <div className="plan-header-main">
              <div className="plan-header-pills">
                <span className="status-pill pill-info" data-testid="badge-tipo-borrador">
                  {planAbierto.esBorradorActualizacion || planAbierto.planBaseId
                    ? `Borrador de actualización (v${planAbierto.versionNumero ?? 2}) • Revisión #${planAbierto.revision} • Autor: ${planAbierto.autorNombre}`
                    : `Borrador • Revisión #${planAbierto.revision} • Autor: ${planAbierto.autorNombre}`}
                </span>
                <span className="status-pill pill-active">Alumno: {alumno.nombre}</span>
                {guardandoBorrador ? (
                  <span
                    className="save-status-pill save-status-saving"
                    data-testid="estado-guardado-borrador"
                  >
                    ⏳ Guardando...
                  </span>
                ) : tieneCambiosSinGuardar ? (
                  <span
                    className="save-status-pill save-status-unsaved"
                    data-testid="estado-guardado-borrador"
                  >
                    ● Cambios sin guardar
                  </span>
                ) : (
                  <span
                    className="save-status-pill save-status-saved"
                    data-testid="estado-guardado-borrador"
                  >
                    ✓ Guardado
                  </span>
                )}
              </div>
              <div className="plan-title-input-wrapper">
                <label htmlFor="plan-borrador-nombre" className="sr-only-label">
                  Nombre del plan
                </label>
                <input
                  id="plan-borrador-nombre"
                  type="text"
                  className="plan-title-input"
                  placeholder="Nombre del plan (ej. Mesociclo de Fuerza)"
                  value={nombreBorrador}
                  onChange={(e) => setNombreBorrador(e.target.value)}
                  data-testid="input-plan-nombre"
                />
              </div>
            </div>

            <div className="plan-header-actions">
              {(planAbierto.esBorradorActualizacion || planAbierto.planBaseId) && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ color: '#b91c1c', borderColor: '#fecaca' }}
                  onClick={() => {
                    setErrorAccionPlan(null);
                    setConfirmandoDescartarBorrador(true);
                  }}
                  disabled={guardandoBorrador || publicandoPlan || descartandoBorrador}
                  data-testid="descartar-borrador-actualizacion-btn"
                >
                  Descartar borrador
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => manejarGuardarBorrador()}
                disabled={guardandoBorrador || publicandoPlan || descartandoBorrador}
                data-testid="guardar-borrador-button"
              >
                {guardandoBorrador ? 'Guardando...' : 'Guardar borrador'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={abrirVistaPreviaPublicacion}
                disabled={guardandoBorrador || publicandoPlan || descartandoBorrador}
                data-testid="iniciar-publicacion-button"
              >
                {planAbierto.esBorradorActualizacion || planAbierto.planBaseId
                  ? 'Publicar actualización'
                  : 'Revisar y publicar plan'}
              </button>
            </div>
          </div>

          {(planAbierto.esBorradorActualizacion || planAbierto.planBaseId) && (
            <div
              className="alert alert-info"
              style={{ marginBottom: '0.75rem' }}
              data-testid="banner-borrador-actualizacion"
            >
              Estás editando un <strong>borrador de actualización (v{planAbierto.versionNumero ?? 2})</strong>.
              Guardar cambios no modifica todavía el plan que ve el alumno; se aplicará recién al
              publicar la actualización, conservando las fechas y semanas del período actual.
            </div>
          )}

          {errorAccionPlan && (
            <div
              className="alert alert-error"
              role="alert"
              style={{ marginBottom: '0.75rem' }}
              data-testid="error-accion-plan"
            >
              {errorAccionPlan}
            </div>
          )}

          {confirmandoDescartarBorrador && (
            <div
              className="card confirm-banner"
              role="region"
              aria-label="Confirmar descarte de borrador de actualización"
              data-testid="confirmar-descartar-borrador-modal"
            >
              <div>
                <h3>¿Descartar borrador de actualización?</h3>
                <p className="card-helper">
                  Se eliminarán los cambios pendientes de esta modificación. La versión publicada
                  vigente del plan y los entrenamientos del alumno no sufrirán ningún cambio.
                </p>
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#dc2626', borderColor: '#dc2626' }}
                  onClick={manejarDescartarBorradorActualizacion}
                  disabled={descartandoBorrador}
                  data-testid="confirmar-descartar-borrador-submit"
                >
                  {descartandoBorrador ? 'Descartando...' : 'Sí, descartar borrador'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setConfirmandoDescartarBorrador(false)}
                  disabled={descartandoBorrador}
                  data-testid="cancelar-descartar-borrador-btn"
                >
                  Seguir editando
                </button>
              </div>
            </div>
          )}

          {/* Validaciones pre-publicación */}
          {erroresValidacionPublicar.length > 0 && (
            <div
              className="plan-validation-errors"
              role="alert"
              data-testid="errores-validacion-publicacion"
            >
              <strong>Revisá los siguientes puntos antes de publicar:</strong>
              <ul>
                {erroresValidacionPublicar.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Confirmación y vista previa antes de publicar */}
          {mostrandoConfirmacionPublicar && (
            <div
              className="card confirm-banner"
              role="region"
              aria-label="Confirmar publicación del plan"
              data-testid="confirmar-publicacion-modal"
            >
              <div>
                <h3>
                  {planAbierto.esBorradorActualizacion || planAbierto.planBaseId
                    ? `Confirmar publicación de actualización (v${planAbierto.versionNumero ?? 2})`
                    : 'Vista previa y confirmación de publicación'}
                </h3>
                {planAbierto.esBorradorActualizacion || planAbierto.planBaseId ? (
                  <>
                    <p className="card-helper">
                      Esta actualización creará la versión{' '}
                      <strong>v{planAbierto.versionNumero ?? 2}</strong> para{' '}
                      <strong>{alumno.nombre}</strong>, conservando las fechas y la versión anterior
                      en el historial. Se aplicará a los <strong>nuevos entrenamientos</strong>; las
                      sesiones ya iniciadas o finalizadas conservarán su versión original.
                    </p>
                    <div className="form-field" style={{ marginTop: '0.75rem' }}>
                      <label htmlFor="motivo-actualizacion-plan">
                        Motivo breve de la actualización (obligatorio)
                      </label>
                      <input
                        id="motivo-actualizacion-plan"
                        type="text"
                        maxLength={300}
                        placeholder="Ej. Reemplazo de estocadas por prensa por molestia en rodilla."
                        value={motivoActualizacionTexto}
                        onChange={(e) => {
                          setMotivoActualizacionTexto(e.target.value);
                          if (errorAccionPlan) setErrorAccionPlan(null);
                        }}
                        data-testid="input-motivo-actualizacion"
                      />
                    </div>
                  </>
                ) : (
                  <p className="card-helper">
                    Al publicar, el plan quedará disponible para el alumno. Podrás actualizarlo
                    mediante una nueva versión, conservando el historial de los entrenamientos
                    anteriores.
                  </p>
                )}
                <ul
                  className="card-helper"
                  style={{ marginTop: '0.5rem', marginBottom: '0.75rem' }}
                >
                  <li>
                    <strong>Nombre:</strong> {nombreBorrador || '(Sin definir)'}
                  </li>
                  <li>
                    <strong>Objetivo:</strong> {objetivoBorrador || '(Sin definir)'}
                  </li>
                  <li>
                    <strong>Vigencia:</strong> Inicio{' '}
                    {formatearFechaArgentina(fechaInicioBorrador) || '(Sin definir)'} •{' '}
                    {semanasBorradorTexto || '?'} semana(s)
                    {fechaFinCalculada
                      ? ` • Fin inclusivo: ${formatearFechaArgentina(fechaFinCalculada)}`
                      : ''}
                  </li>
                  <li>
                    <strong>Estructura:</strong> {diasBorrador.length} día(s) configurados
                  </li>
                </ul>
              </div>
              {errorAccionPlan && (
                <div
                  className="alert alert-error"
                  role="alert"
                  style={{ marginBottom: '0.5rem' }}
                  data-testid="error-confirmar-publicacion"
                >
                  {errorAccionPlan}
                </div>
              )}
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={confirmarPublicacionPlan}
                  disabled={publicandoPlan}
                  data-testid="confirmar-publicar-submit"
                >
                  {publicandoPlan
                    ? 'Publicando...'
                    : planAbierto.esBorradorActualizacion || planAbierto.planBaseId
                      ? 'Confirmar publicación de actualización'
                      : 'Confirmar publicación'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setMostrandoConfirmacionPublicar(false);
                    setErrorAccionPlan(null);
                  }}
                  disabled={publicandoPlan}
                  data-testid="cancelar-publicar-button"
                >
                  Seguir editando borrador
                </button>
              </div>
            </div>
          )}

          {/* Panel de Metadatos Generales */}
          <div className="plan-meta-grid">
            <div className="plan-meta-col">
              <div className="plan-field-compact">
                <label htmlFor="plan-borrador-objetivo">
                  Objetivo de entrenamiento (obligatorio al publicar)
                </label>
                <textarea
                  id="plan-borrador-objetivo"
                  rows={2}
                  placeholder="Ej. Desarrollo de fuerza de base y estabilidad lumbopélvica."
                  value={objetivoBorrador}
                  onChange={(e) => setObjetivoBorrador(e.target.value)}
                  data-testid="input-plan-objetivo"
                />
              </div>

              <div className="plan-field-compact">
                <label htmlFor="plan-borrador-preparacion">
                  Preparación física / entrada en calor (opcional)
                </label>
                <textarea
                  id="plan-borrador-preparacion"
                  rows={2}
                  placeholder="Ej. 8 min movilidad torácica y activación de zona media."
                  value={preparacionBorrador}
                  onChange={(e) => setPreparacionBorrador(e.target.value)}
                  data-testid="input-plan-preparacion"
                />
              </div>
            </div>

            <div className="plan-meta-col">
              <div className="plan-meta-dates">
                <div className="plan-field-compact" style={{ flex: '1 1 140px' }}>
                  <label htmlFor="plan-borrador-inicio">Fecha de inicio</label>
                  <input
                    id="plan-borrador-inicio"
                    type="date"
                    value={fechaInicioBorrador}
                    onChange={(e) => setFechaInicioBorrador(e.target.value)}
                    disabled={Boolean(
                      planAbierto.esBorradorActualizacion || planAbierto.planBaseId,
                    )}
                    data-testid="input-plan-fecha-inicio"
                  />
                </div>
                <div className="plan-field-compact" style={{ flex: '1 1 140px' }}>
                  <label htmlFor="plan-borrador-semanas">Duración</label>
                  <select
                    id="plan-borrador-semanas"
                    value={semanasBorradorTexto}
                    onChange={(e) => manejarCambioSemanas(e.target.value)}
                    disabled={Boolean(
                      planAbierto.esBorradorActualizacion || planAbierto.planBaseId,
                    )}
                    data-testid="select-plan-semanas"
                  >
                    <option value="">Sin definir en borrador</option>
                    <option value="1">1 semana (7 días)</option>
                    <option value="2">2 semanas (14 días)</option>
                    <option value="3">3 semanas (21 días)</option>
                    <option value="4">4 semanas (28 días)</option>
                  </select>
                </div>
                <div className="plan-field-compact" style={{ flex: '1 1 180px' }}>
                  <label htmlFor="plan-borrador-modalidad">Modalidad</label>
                  <select
                    id="plan-borrador-modalidad"
                    value={modalidadBorrador}
                    onChange={(e) => {
                      const nueva = e.target.value as ModalidadPlan;
                      if (planAbierto?.modalidad === 'CIRCUITO_SEMANAL' && nueva === 'INDIVIDUAL') {
                        setMensajeFeedback({
                          tipo: 'error',
                          texto:
                            'No se permite revertir un plan en circuito a la modalidad individual legada.',
                        });
                        return;
                      }
                      setModalidadBorrador(nueva);
                    }}
                    data-testid="select-plan-modalidad"
                  >
                    <option value="CIRCUITO_SEMANAL">
                      Circuito semanal por bloques (E1, E2, E3)
                    </option>
                    <option
                      value="INDIVIDUAL"
                      disabled={planAbierto?.modalidad === 'CIRCUITO_SEMANAL'}
                    >
                      {planAbierto?.modalidad === 'CIRCUITO_SEMANAL'
                        ? 'Series individuales (Legado - no se puede revertir)'
                        : 'Series individuales (Legado)'}
                    </option>
                  </select>
                </div>
              </div>

              {fechaInicioBorrador && fechaFinCalculada && (
                <div className="plan-vigencia-badge" data-testid="plan-fecha-fin-calculada">
                  Vigencia calculada:{' '}
                  <strong>{formatearFechaArgentina(fechaInicioBorrador)}</strong> al{' '}
                  <strong>{formatearFechaArgentina(fechaFinCalculada)}</strong> (inclusive).
                </div>
              )}
            </div>
          </div>

          {/* Matriz de Prescripción Semanal por Estructura (E1, E2, E3) */}
          {modalidadBorrador === 'CIRCUITO_SEMANAL' && (
            <div
              className="card form-stack"
              style={{ marginTop: '1rem', background: '#f8fafc', border: '1px solid #cbd5e1' }}
              data-testid="matriz-prescripcion-semanal"
            >
              <div className="list-header">
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
                    Matriz de prescripción semanal por estructura (E1, E2, E3)
                  </h3>
                  <p className="card-helper" style={{ margin: '0.25rem 0 0' }}>
                    Configurá las micropausas (entre vueltas), macropausas (al completar el bloque),
                    y la prescripción de vueltas, repeticiones/segundos y RIR por semana (1 a{' '}
                    {semanasBorradorTexto || 4}).
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: '1rem',
                }}
              >
                {configuracionesEstructuras.map((conf) => {
                  const countEjs = diasBorrador.reduce(
                    (acc, d) =>
                      acc +
                      d.ocurrencias.filter((oc) => (oc.bloque || 'E1') === conf.estructura).length,
                    0,
                  );
                  const maxSemanas = Number(semanasBorradorTexto) || 4;
                  const semanasVisibles = conf.semanas.filter((s) => s.semana <= maxSemanas);

                  return (
                    <div
                      key={conf.estructura}
                      className="card"
                      style={{
                        padding: '1rem',
                        border: countEjs > 0 ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: '#ffffff',
                      }}
                      data-testid={`card-estructura-${conf.estructura}`}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '0.75rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            className="status-pill pill-info"
                            style={{ fontWeight: 700, padding: '0.2rem 0.5rem' }}
                          >
                            {conf.estructura}
                          </span>
                          <strong style={{ fontSize: '0.95rem' }}>
                            Estructura {conf.estructura}
                          </strong>
                        </div>
                        <span
                          className={`status-pill ${countEjs > 0 ? 'pill-active' : 'pill-inactive'}`}
                          style={{ fontSize: '0.75rem' }}
                        >
                          {countEjs} ejercicio(s)
                        </span>
                      </div>

                      {/* Pausas informativas de la estructura */}
                      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <div style={{ flex: 1 }}>
                          <label
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: '#475569',
                              display: 'block',
                              marginBottom: '0.2rem',
                            }}
                          >
                            Micropausa (seg)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            className="plan-cell-input"
                            style={{ width: '100%', padding: '0.3rem 0.5rem', fontSize: '0.85rem' }}
                            placeholder="Ej. 30"
                            value={conf.micropausaTexto}
                            onChange={(e) =>
                              actualizarPausaEstructura(
                                conf.estructura,
                                'micropausaTexto',
                                e.target.value,
                              )
                            }
                            data-testid={`input-micropausa-${conf.estructura}`}
                            title="Pausa recomendada entre vueltas del mismo bloque"
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: '#475569',
                              display: 'block',
                              marginBottom: '0.2rem',
                            }}
                          >
                            Macropausa (seg)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            className="plan-cell-input"
                            style={{ width: '100%', padding: '0.3rem 0.5rem', fontSize: '0.85rem' }}
                            placeholder="Ej. 90"
                            value={conf.macropausaTexto}
                            onChange={(e) =>
                              actualizarPausaEstructura(
                                conf.estructura,
                                'macropausaTexto',
                                e.target.value,
                              )
                            }
                            data-testid={`input-macropausa-${conf.estructura}`}
                            title="Pausa recomendada tras completar todas las vueltas antes del siguiente bloque"
                          />
                        </div>
                      </div>

                      {/* Tabla semanal de prescripción */}
                      <table className="plan-spreadsheet-table" style={{ fontSize: '0.8rem' }}>
                        <thead>
                          <tr>
                            <th style={{ width: '45px', textAlign: 'center' }}>Sem.</th>
                            <th style={{ width: '60px', textAlign: 'center' }}>Vueltas</th>
                            <th style={{ textAlign: 'center' }}>Reps / Tiempo</th>
                            <th style={{ width: '55px', textAlign: 'center' }}>RIR</th>
                            <th style={{ width: '60px', textAlign: 'center' }}>Acción</th>
                          </tr>
                        </thead>
                        <tbody>
                          {semanasVisibles.map((sem) => (
                            <tr key={sem.semana}>
                              <td
                                style={{
                                  fontWeight: 700,
                                  color: '#64748b',
                                  textAlign: 'center',
                                }}
                              >
                                S{sem.semana}
                              </td>
                              <td>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  className="plan-cell-input"
                                  style={{ padding: '0.25rem', textAlign: 'center' }}
                                  placeholder="V"
                                  value={sem.vueltasTexto}
                                  onChange={(e) =>
                                    actualizarPrescripcionSemanaEstructura(
                                      conf.estructura,
                                      sem.semana,
                                      'vueltasTexto',
                                      e.target.value,
                                    )
                                  }
                                  data-testid={`input-vueltas-${conf.estructura}-${sem.semana}`}
                                  title="Cantidad de vueltas (series de cada ejercicio del bloque)"
                                />
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.25rem' }}>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    className="plan-cell-input"
                                    style={{ padding: '0.25rem', textAlign: 'center', flex: 1 }}
                                    placeholder="Reps"
                                    value={sem.repeticionesTexto}
                                    onChange={(e) =>
                                      actualizarPrescripcionSemanaEstructura(
                                        conf.estructura,
                                        sem.semana,
                                        'repeticionesTexto',
                                        e.target.value,
                                      )
                                    }
                                    data-testid={`input-reps-${conf.estructura}-${sem.semana}`}
                                    title="Repeticiones prescritas por serie"
                                  />
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    className="plan-cell-input"
                                    style={{ padding: '0.25rem', textAlign: 'center', flex: 1 }}
                                    placeholder="Seg"
                                    value={sem.segundosTexto}
                                    onChange={(e) =>
                                      actualizarPrescripcionSemanaEstructura(
                                        conf.estructura,
                                        sem.semana,
                                        'segundosTexto',
                                        e.target.value,
                                      )
                                    }
                                    data-testid={`input-segs-${conf.estructura}-${sem.semana}`}
                                    title="Segundos prescritos por serie"
                                  />
                                </div>
                              </td>
                              <td>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  className="plan-cell-input"
                                  style={{ padding: '0.25rem', textAlign: 'center' }}
                                  placeholder="RIR"
                                  value={sem.rirObjetivoTexto}
                                  onChange={(e) =>
                                    actualizarPrescripcionSemanaEstructura(
                                      conf.estructura,
                                      sem.semana,
                                      'rirObjetivoTexto',
                                      e.target.value,
                                    )
                                  }
                                  data-testid={`input-rir-${conf.estructura}-${sem.semana}`}
                                  title="RIR objetivo (opcional para repeticiones)"
                                />
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                {sem.semana > 1 ? (
                                  <button
                                    type="button"
                                    className="plan-btn-mini"
                                    style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                                    onClick={() =>
                                      copiarSemanaAnteriorEstructura(conf.estructura, sem.semana)
                                    }
                                    data-testid={`btn-copiar-semana-${conf.estructura}-${sem.semana}`}
                                    title={`Copiar prescripción de Semana ${sem.semana - 1} a Semana ${sem.semana}`}
                                  >
                                    📋 S{sem.semana - 1}
                                  </button>
                                ) : (
                                  <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navegación por pestañas entre Días */}
          <div className="plan-nav-bar">
            <div className="plan-nav-tabs">
              <button
                type="button"
                className={`plan-tab-btn ${diaSeleccionadoId === null ? 'active' : ''}`}
                onClick={() => setDiaSeleccionadoId(null)}
                data-testid="tab-plan-completo"
              >
                📋 Plan completo
                <span className="tab-badge">{diasBorrador.length} días</span>
              </button>

              {diasBorrador.map((dia, idx) => (
                <button
                  key={dia.id}
                  type="button"
                  className={`plan-tab-btn ${diaSeleccionadoId === dia.id ? 'active' : ''}`}
                  onClick={() => setDiaSeleccionadoId(dia.id)}
                  data-testid={`tab-dia-${idx + 1}`}
                >
                  Día {idx + 1}
                  <span className="tab-badge">{dia.ocurrencias.length}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={agregarDiaAlBorrador}
              disabled={diasBorrador.length >= 5}
              data-testid="agregar-dia-plan-button"
            >
              + Agregar día ({diasBorrador.length}/5)
            </button>
          </div>

          {/* 2. VISTA DE PLAN COMPLETO (RESUMEN DE DÍAS) */}
          {diaSeleccionadoId === null && (
            <div className="plan-overview-section" data-testid="resumen-dias-grid">
              {diasBorrador.length === 0 ? (
                <div className="empty-state">
                  <p>El plan no tiene días configurados.</p>
                  <p className="card-helper">
                    Tocá &quot;+ Agregar día&quot; para comenzar a estructurar la rutina.
                  </p>
                </div>
              ) : (
                <div className="plan-overview-grid">
                  {diasBorrador.map((dia, idxDia) => (
                    <div
                      key={dia.id}
                      className="plan-day-card"
                      data-testid={`card-resumen-dia-${idxDia + 1}`}
                    >
                      <div className="plan-day-card-header">
                        <h3>Día {idxDia + 1}</h3>
                        <div className="plan-cell-actions">
                          <button
                            type="button"
                            className="plan-btn-mini"
                            onClick={() => moverDiaEnBorrador(idxDia, -1)}
                            disabled={idxDia === 0}
                            title="Subir día"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="plan-btn-mini"
                            onClick={() => moverDiaEnBorrador(idxDia, 1)}
                            disabled={idxDia === diasBorrador.length - 1}
                            title="Bajar día"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="plan-btn-mini plan-btn-mini-danger"
                            onClick={() => quitarDiaDelBorrador(dia.id, idxDia)}
                            title="Quitar día"
                          >
                            ×
                          </button>
                        </div>
                      </div>

                      <div className="plan-day-card-body">
                        {dia.calentamiento.length > 0 && (
                          <div
                            style={{
                              background: '#fffbeb',
                              border: '1px solid #fde68a',
                              borderRadius: '0.45rem',
                              padding: '0.5rem 0.65rem',
                              marginBottom: '0.6rem',
                            }}
                            data-testid={`resumen-calentamiento-dia-${idxDia + 1}`}
                          >
                            <div
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                color: '#92400e',
                                marginBottom: '0.25rem',
                              }}
                            >
                              Calentamiento ({dia.calentamiento.length})
                            </div>
                            <ul className="plan-day-ex-list" style={{ margin: 0 }}>
                              {dia.calentamiento.map((cal, idxCal) => (
                                <li key={cal.id} className="plan-day-ex-item">
                                  <span className="plan-day-ex-name">
                                    C{idxCal + 1}. {cal.nombreEjercicio}
                                  </span>
                                  <span className="plan-day-ex-prescription">
                                    {cal.cantidadSeriesTexto || '?'} ×{' '}
                                    {cal.modalidad === 'REPETICIONES'
                                      ? `${cal.repeticionesTexto || '?'} reps`
                                      : `${cal.segundosTexto || '?'} seg`}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {dia.ocurrencias.length === 0 ? (
                          <p
                            className="card-helper"
                            style={{ margin: 'auto', textAlign: 'center' }}
                          >
                            Sin ejercicios en este día.
                          </p>
                        ) : (
                          <ul className="plan-day-ex-list">
                            {dia.ocurrencias.map((oc, idxOc) => (
                              <li key={oc.id} className="plan-day-ex-item">
                                <span className="plan-day-ex-name">
                                  #{idxOc + 1} {oc.nombreEjercicio}
                                </span>
                                <span className="plan-day-ex-prescription">
                                  {oc.cantidadSeriesTexto || '?'} series ×{' '}
                                  {oc.modalidad === 'REPETICIONES'
                                    ? `${oc.repeticionesTexto || '?'} reps`
                                    : `${oc.segundosTexto || '?'} seg`}
                                  {oc.descansoTexto ? ` • ${oc.descansoTexto}s descanso` : ''}
                                  {oc.admiteCarga && oc.cargaKgTexto
                                    ? ` • ${oc.cargaKgTexto} kg`
                                    : ''}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="plan-day-card-footer">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setDiaSeleccionadoId(dia.id)}
                          data-testid={`abrir-edicion-dia-${idxDia + 1}`}
                        >
                          Editar Día {idxDia + 1} →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. EDICIÓN DEL DÍA (PLANILLA TIPO EXCEL) */}
          {diaActivo && (
            <div
              className="plan-sheet-container"
              data-testid={`borrador-dia-${indiceDiaActivo + 1}`}
            >
              {/* Barra de herramientas del día */}
              <div className="plan-sheet-toolbar">
                <div className="plan-sheet-day-title">
                  <h3>Día {indiceDiaActivo + 1}</h3>
                  <span className="plan-badge plan-badge-muscle">
                    {diaActivo.ocurrencias.length} ejercicio(s)
                  </span>
                </div>

                <div className="plan-sheet-actions">
                  {/* Selector rápido y botón para compatibilidad con pruebas de integración */}
                  <select
                    id={`select-ejercicio-dia-${indiceDiaActivo + 1}`}
                    value={
                      ejercicioSeleccionadoPorDia[diaActivo.id] || (catalogoActivo[0]?.id ?? '')
                    }
                    onChange={(e) =>
                      setEjercicioSeleccionadoPorDia((prev) => ({
                        ...prev,
                        [diaActivo.id]: e.target.value,
                      }))
                    }
                    data-testid={`select-ejercicio-dia-${indiceDiaActivo + 1}`}
                    style={{ fontSize: '0.82rem', padding: '0.35rem 0.5rem', maxWidth: '180px' }}
                  >
                    {catalogoActivo.length === 0 ? (
                      <option value="">Catálogo sin ejercicios</option>
                    ) : (
                      catalogoActivo.map((ej) => (
                        <option key={ej.id} value={ej.id}>
                          {ej.nombre} ({ej.grupoMuscular})
                        </option>
                      ))
                    )}
                  </select>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => agregarOcurrenciaADia(diaActivo.id)}
                    disabled={catalogoActivo.length === 0}
                    data-testid={`agregar-ocurrencia-dia-${indiceDiaActivo + 1}`}
                  >
                    + Incorporar
                  </button>

                  {modalidadBorrador === 'CIRCUITO_SEMANAL' && (
                    <select
                      value={bloqueDestinoOcurrencia}
                      onChange={(e) =>
                        setBloqueDestinoOcurrencia(e.target.value as BloqueEstructura)
                      }
                      data-testid="select-bloque-destino"
                      style={{
                        fontSize: '0.82rem',
                        padding: '0.35rem 0.5rem',
                        maxWidth: '120px',
                      }}
                      title="Bloque al que se incorporará el ejercicio"
                    >
                      <option value="E1">Bloque E1</option>
                      <option value="E2">Bloque E2</option>
                      <option value="E3">Bloque E3</option>
                    </select>
                  )}

                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      abrirModalCatalogo(diaActivo.id, bloqueDestinoOcurrencia || 'E1')
                    }
                    data-testid={`btn-buscar-catalogo-dia-${indiceDiaActivo + 1}`}
                  >
                    🔍 Buscar en catálogo
                  </button>

                  <button
                    type="button"
                    className="plan-btn-mini"
                    onClick={() => moverDiaEnBorrador(indiceDiaActivo, -1)}
                    disabled={indiceDiaActivo === 0}
                    data-testid={`subir-dia-${indiceDiaActivo + 1}`}
                    title="Mover día hacia arriba"
                  >
                    ↑ Subir día
                  </button>
                  <button
                    type="button"
                    className="plan-btn-mini"
                    onClick={() => moverDiaEnBorrador(indiceDiaActivo, 1)}
                    disabled={indiceDiaActivo === diasBorrador.length - 1}
                    data-testid={`bajar-dia-${indiceDiaActivo + 1}`}
                    title="Mover día hacia abajo"
                  >
                    ↓ Bajar día
                  </button>
                  <button
                    type="button"
                    className="plan-btn-mini plan-btn-mini-danger"
                    onClick={() => quitarDiaDelBorrador(diaActivo.id, indiceDiaActivo)}
                    data-testid={`quitar-dia-${indiceDiaActivo + 1}`}
                    title="Quitar este día"
                  >
                    Quitar Día {indiceDiaActivo + 1}
                  </button>
                </div>
              </div>

              {/* Sección opcional de Calentamiento del día (antes de las estructuras principales) */}
              <div
                className="plan-warmup-box"
                data-testid={`seccion-calentamiento-dia-${indiceDiaActivo + 1}`}
              >
                <div className="plan-warmup-header">
                  <div>
                    <strong style={{ color: '#92400e', fontSize: '0.95rem' }}>
                      Calentamiento (opcional) • {diaActivo.calentamiento.length} ejercicio(s)
                    </strong>
                    <p
                      className="card-helper"
                      style={{ margin: '0.15rem 0 0 0', color: '#92400e', fontSize: '0.8rem' }}
                    >
                      Prescripción fija para todas las semanas. No pertenece a E1/E2/E3 ni requiere
                      carga ni RIR.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => abrirModalCatalogo(diaActivo.id, 'CALENTAMIENTO')}
                    data-testid={`btn-agregar-calentamiento-dia-${indiceDiaActivo + 1}`}
                  >
                    + Agregar al calentamiento
                  </button>
                </div>

                {diaActivo.calentamiento.length === 0 ? (
                  <p className="card-helper" style={{ margin: 0, color: '#92400e' }}>
                    Sin ejercicios de calentamiento en el Día {indiceDiaActivo + 1}. Podés agregar
                    ejercicios opcionales desde el catálogo compartido.
                  </p>
                ) : (
                  <div className="plan-table-wrapper">
                    <table className="plan-spreadsheet-table">
                      <thead>
                        <tr>
                          <th style={{ width: '32px', textAlign: 'center' }}>#</th>
                          <th style={{ minWidth: '160px' }}>Ejercicio</th>
                          <th style={{ width: '80px', textAlign: 'center' }}>Series</th>
                          <th style={{ width: '110px', textAlign: 'center' }}>Reps / Tiempo</th>
                          <th style={{ minWidth: '145px' }}>Indicación opcional</th>
                          <th style={{ width: '205px', textAlign: 'center' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diaActivo.calentamiento.map((cal, idxCal) => (
                          <tr
                            key={cal.id}
                            data-testid={`borrador-calentamiento-${indiceDiaActivo + 1}-${idxCal + 1}`}
                          >
                            <td
                              data-label="#"
                              style={{ textAlign: 'center', fontWeight: 700, color: '#92400e' }}
                            >
                              {idxCal + 1}
                            </td>
                            <td data-label="Ejercicio">
                              <div className="plan-cell-ex">
                                <span className="plan-cell-ex-name">{cal.nombreEjercicio}</span>
                                <div className="plan-cell-ex-badges">
                                  <span className="plan-badge plan-badge-muscle">
                                    {cal.grupoMuscular}
                                  </span>
                                  <span className="plan-badge plan-badge-modality">
                                    {cal.modalidad === 'REPETICIONES' ? 'Repeticiones' : 'Tiempo'}
                                  </span>
                                  {!cal.ejercicioActivoEnCatalogo && (
                                    <span className="plan-badge plan-badge-inactive">
                                      Inactivo en catálogo
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td data-label="Series">
                              <input
                                type="text"
                                inputMode="numeric"
                                className="plan-cell-input"
                                placeholder="Ej. 2"
                                value={cal.cantidadSeriesTexto}
                                onChange={(e) =>
                                  actualizarCampoCalentamiento(
                                    diaActivo.id,
                                    cal.id,
                                    'cantidadSeriesTexto',
                                    e.target.value,
                                  )
                                }
                                data-testid={`input-calentamiento-series-${indiceDiaActivo + 1}-${idxCal + 1}`}
                              />
                            </td>
                            <td data-label="Reps / Tiempo">
                              {cal.modalidad === 'REPETICIONES' ? (
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  className="plan-cell-input"
                                  placeholder="10 reps"
                                  value={cal.repeticionesTexto}
                                  onChange={(e) =>
                                    actualizarCampoCalentamiento(
                                      diaActivo.id,
                                      cal.id,
                                      'repeticionesTexto',
                                      e.target.value,
                                    )
                                  }
                                  data-testid={`input-calentamiento-reps-${indiceDiaActivo + 1}-${idxCal + 1}`}
                                />
                              ) : (
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  className="plan-cell-input"
                                  placeholder="30 seg"
                                  value={cal.segundosTexto}
                                  onChange={(e) =>
                                    actualizarCampoCalentamiento(
                                      diaActivo.id,
                                      cal.id,
                                      'segundosTexto',
                                      e.target.value,
                                    )
                                  }
                                  data-testid={`input-calentamiento-segs-${indiceDiaActivo + 1}-${idxCal + 1}`}
                                />
                              )}
                            </td>
                            <td data-label="Indicación opcional">
                              <input
                                type="text"
                                maxLength={500}
                                className="plan-cell-input"
                                placeholder="Ej. Movilidad suave y controlada"
                                value={cal.notaCalentamientoTexto}
                                onChange={(e) =>
                                  actualizarCampoCalentamiento(
                                    diaActivo.id,
                                    cal.id,
                                    'notaCalentamientoTexto',
                                    e.target.value,
                                  )
                                }
                                data-testid={`input-calentamiento-nota-${indiceDiaActivo + 1}-${idxCal + 1}`}
                              />
                            </td>
                            <td data-label="Acciones">
                              <div className="plan-cell-actions">
                                <button
                                  type="button"
                                  className="plan-btn-mini plan-btn-mini-info"
                                  onClick={() =>
                                    setModalInfoEjercicio({
                                      nombre: cal.nombreEjercicio,
                                      grupoMuscular: cal.grupoMuscular,
                                      modalidad: cal.modalidad,
                                      indicaciones: cal.indicaciones,
                                      videoUrlEmbed: cal.videoUrlEmbed,
                                      videoUrlExterna: cal.videoUrlExterna,
                                    })
                                  }
                                  title="Ver video y notas técnicas"
                                >
                                  {cal.videoUrlEmbed ? 'Video / Info' : 'Info'}
                                </button>
                                <button
                                  type="button"
                                  className="plan-btn-order"
                                  onClick={() => moverCalentamientoEnDia(diaActivo.id, idxCal, -1)}
                                  disabled={idxCal === 0}
                                  aria-label={`Subir calentamiento ${cal.nombreEjercicio}`}
                                  title="Subir ejercicio"
                                  data-testid={`subir-calentamiento-${indiceDiaActivo + 1}-${idxCal + 1}`}
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  className="plan-btn-order"
                                  onClick={() => moverCalentamientoEnDia(diaActivo.id, idxCal, 1)}
                                  disabled={idxCal === diaActivo.calentamiento.length - 1}
                                  aria-label={`Bajar calentamiento ${cal.nombreEjercicio}`}
                                  title="Bajar ejercicio"
                                  data-testid={`bajar-calentamiento-${indiceDiaActivo + 1}-${idxCal + 1}`}
                                >
                                  ↓
                                </button>
                                <span className="plan-actions-divider" aria-hidden="true" />
                                <button
                                  type="button"
                                  className="plan-btn-remove"
                                  onClick={() =>
                                    setConfirmacionQuitar({
                                      diaId: diaActivo.id,
                                      indiceDia: indiceDiaActivo,
                                      itemId: cal.id,
                                      nombreEjercicio: cal.nombreEjercicio,
                                      seccion: 'CALENTAMIENTO',
                                    })
                                  }
                                  aria-label={`Quitar del día: ${cal.nombreEjercicio}`}
                                  title="Quitar del día"
                                  data-testid={`quitar-calentamiento-${indiceDiaActivo + 1}-${idxCal + 1}`}
                                >
                                  <IconoPapelera />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Barra de selector de semana para previsualizar prescripción en la planilla */}
              {modalidadBorrador === 'CIRCUITO_SEMANAL' && diaActivo.ocurrencias.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0.75rem',
                    marginBottom: '0.75rem',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                  data-testid="selector-semana-vista-previa"
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>
                      Semana a previsualizar en planilla:
                    </span>
                    {Array.from(
                      { length: parseInt(semanasBorradorTexto, 10) || 4 },
                      (_, idx) => idx + 1,
                    ).map((numSem) => (
                      <button
                        key={numSem}
                        type="button"
                        className={`btn btn-sm ${semanaVisualizadaBorrador === numSem ? 'btn-primary' : 'btn-secondary'}`}
                        style={{
                          padding: '0.2rem 0.65rem',
                          fontSize: '0.8rem',
                          fontWeight: semanaVisualizadaBorrador === numSem ? 700 : 500,
                        }}
                        onClick={() => setSemanaVisualizadaBorrador(numSem)}
                        data-testid={`btn-semana-borrador-${numSem}`}
                      >
                        Semana {numSem}
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    Vueltas, repeticiones/tiempo y RIR se configuran en la matriz semanal superior.
                  </span>
                </div>
              )}

              {/* Tabla de ejercicios del día */}
              {diaActivo.ocurrencias.length === 0 ? (
                <div style={{ padding: '2rem 1rem', textAlign: 'center' }}>
                  <p className="card-helper">
                    Sin ejercicios en el Día {indiceDiaActivo + 1}. Incorporá al menos un ejercicio
                    antes de publicar.
                  </p>
                </div>
              ) : (
                <div className="plan-table-wrapper">
                  <table className="plan-spreadsheet-table">
                    <thead>
                      <tr>
                        <th style={{ width: '32px', textAlign: 'center' }}>#</th>
                        {modalidadBorrador === 'CIRCUITO_SEMANAL' && (
                          <th style={{ width: '70px', textAlign: 'center' }}>Bloque</th>
                        )}
                        <th style={{ minWidth: '155px' }}>Ejercicio</th>
                        {modalidadBorrador === 'CIRCUITO_SEMANAL' ? (
                          <>
                            <th style={{ minWidth: '145px', textAlign: 'center' }}>
                              Prescripción (Semana {semanaVisualizadaBorrador})
                            </th>
                            <th style={{ width: '120px', textAlign: 'center' }}>
                              Carga objetivo (kg)
                            </th>
                            <th style={{ width: '86px', textAlign: 'center' }}>
                              Pausa post-vuelta
                            </th>
                          </>
                        ) : (
                          <>
                            <th style={{ width: '82px', textAlign: 'center' }}>Series</th>
                            <th style={{ width: '110px', textAlign: 'center' }}>Reps / Tiempo</th>
                            <th style={{ width: '120px', textAlign: 'center' }}>
                              Carga objetivo (kg)
                            </th>
                            <th style={{ width: '96px', textAlign: 'center' }}>Descanso (seg)</th>
                          </>
                        )}
                        <th style={{ width: '205px', textAlign: 'center' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {diaActivo.ocurrencias.map((oc, idxOc) => (
                        <tr
                          key={oc.id}
                          data-testid={`borrador-ocurrencia-${indiceDiaActivo + 1}-${idxOc + 1}`}
                        >
                          <td
                            data-label="#"
                            style={{
                              textAlign: 'center',
                              fontWeight: 700,
                              color: '#64748b',
                            }}
                          >
                            {idxOc + 1}
                          </td>
                          {modalidadBorrador === 'CIRCUITO_SEMANAL' && (
                            <td data-label="Bloque" style={{ textAlign: 'center' }}>
                              <select
                                value={oc.bloque || 'E1'}
                                onChange={(e) =>
                                  cambiarBloqueOcurrencia(
                                    diaActivo.id,
                                    oc.id,
                                    e.target.value as BloqueEstructura,
                                  )
                                }
                                data-testid={`select-bloque-ocurrencia-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                className="plan-cell-input"
                                style={{
                                  padding: '0.2rem',
                                  fontWeight: 700,
                                  textAlign: 'center',
                                  maxWidth: '70px',
                                }}
                              >
                                <option value="E1">E1</option>
                                <option value="E2">E2</option>
                                <option value="E3">E3</option>
                              </select>
                            </td>
                          )}
                          <td data-label="Ejercicio">
                            <div className="plan-cell-ex">
                              <span className="plan-cell-ex-name">{oc.nombreEjercicio}</span>
                              <div className="plan-cell-ex-badges">
                                <span className="plan-badge plan-badge-muscle">
                                  {oc.grupoMuscular}
                                </span>
                                <span className="plan-badge plan-badge-modality">
                                  {oc.modalidad === 'REPETICIONES' ? 'Repeticiones' : 'Tiempo'}
                                </span>
                                {oc.admiteCarga && (
                                  <span className="plan-badge plan-badge-load">
                                    {formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)}
                                  </span>
                                )}
                                {!oc.ejercicioActivoEnCatalogo && (
                                  <span
                                    className="plan-badge plan-badge-inactive"
                                    data-testid={`alerta-inactivo-${oc.id}`}
                                  >
                                    Inactivo en catálogo
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          {modalidadBorrador === 'CIRCUITO_SEMANAL' ? (
                            <>
                              <td
                                data-label={`Prescripción (Semana ${semanaVisualizadaBorrador})`}
                                style={{ textAlign: 'center' }}
                              >
                                {(() => {
                                  const bloqueEfectivo = oc.bloque || 'E1';
                                  const conf = configuracionesEstructuras.find(
                                    (c) => c.estructura === bloqueEfectivo,
                                  );
                                  const sem = conf?.semanas.find(
                                    (s) => s.semana === semanaVisualizadaBorrador,
                                  );
                                  const vueltas = sem?.vueltasTexto?.trim();
                                  const cantidadPrescrita =
                                    oc.modalidad === 'REPETICIONES'
                                      ? sem?.repeticionesTexto?.trim()
                                      : sem?.segundosTexto?.trim();
                                  const tienePrescripcion = Boolean(vueltas && cantidadPrescrita);

                                  if (!tienePrescripcion) {
                                    return (
                                      <span
                                        className="plan-badge-pending"
                                        style={{
                                          background: '#fef3c7',
                                          color: '#92400e',
                                          border: '1px solid #fde68a',
                                          padding: '0.25rem 0.5rem',
                                          borderRadius: '4px',
                                          fontSize: '0.8rem',
                                          fontWeight: 600,
                                          display: 'inline-block',
                                        }}
                                        data-testid={`prescripcion-pendiente-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                      >
                                        Pendiente de configurar
                                      </span>
                                    );
                                  }

                                  const textoPrescripcion = `${vueltas} vueltas × ${cantidadPrescrita} ${
                                    oc.modalidad === 'REPETICIONES' ? 'reps' : 'seg'
                                  }${sem?.rirObjetivoTexto?.trim() ? ` (RIR ${sem.rirObjetivoTexto.trim()})` : ''}`;

                                  return (
                                    <span
                                      className="plan-badge-inherited"
                                      style={{
                                        background: '#e0f2fe',
                                        color: '#0369a1',
                                        border: '1px solid #bae6fd',
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '4px',
                                        fontSize: '0.82rem',
                                        fontWeight: 600,
                                        display: 'inline-block',
                                      }}
                                      data-testid={`prescripcion-heredada-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                    >
                                      {textoPrescripcion}
                                    </span>
                                  );
                                })()}
                              </td>
                              <td data-label="Carga objetivo (kg)">
                                {oc.admiteCarga ? (
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    className="plan-cell-input"
                                    placeholder="Sin definir"
                                    value={oc.cargaKgTexto}
                                    onChange={(e) =>
                                      actualizarCampoOcurrencia(
                                        diaActivo.id,
                                        oc.id,
                                        'cargaKgTexto',
                                        e.target.value,
                                      )
                                    }
                                    data-testid={`input-carga-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                  />
                                ) : (
                                  <span className="plan-cell-disabled-pill">No aplica</span>
                                )}
                              </td>
                              <td
                                data-label="Pausa post-vuelta"
                                style={{
                                  textAlign: 'center',
                                  fontSize: '0.82rem',
                                  color: '#475569',
                                }}
                              >
                                {(() => {
                                  const bloqueEfectivo = oc.bloque || 'E1';
                                  const conf = configuracionesEstructuras.find(
                                    (c) => c.estructura === bloqueEfectivo,
                                  );
                                  const micro = conf?.micropausaTexto?.trim();
                                  return micro ? `${micro} seg` : '—';
                                })()}
                              </td>
                            </>
                          ) : (
                            <>
                              <td data-label="Series">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  className="plan-cell-input"
                                  placeholder="Ej. 4"
                                  value={oc.cantidadSeriesTexto}
                                  onChange={(e) =>
                                    actualizarCampoOcurrencia(
                                      diaActivo.id,
                                      oc.id,
                                      'cantidadSeriesTexto',
                                      e.target.value,
                                    )
                                  }
                                  data-testid={`input-series-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                />
                              </td>
                              <td data-label="Reps / Tiempo">
                                {oc.modalidad === 'REPETICIONES' ? (
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    className="plan-cell-input"
                                    placeholder="8 reps"
                                    value={oc.repeticionesTexto}
                                    onChange={(e) =>
                                      actualizarCampoOcurrencia(
                                        diaActivo.id,
                                        oc.id,
                                        'repeticionesTexto',
                                        e.target.value,
                                      )
                                    }
                                    data-testid={`input-reps-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    className="plan-cell-input"
                                    placeholder="45 seg"
                                    value={oc.segundosTexto}
                                    onChange={(e) =>
                                      actualizarCampoOcurrencia(
                                        diaActivo.id,
                                        oc.id,
                                        'segundosTexto',
                                        e.target.value,
                                      )
                                    }
                                    data-testid={`input-segs-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                  />
                                )}
                              </td>
                              <td data-label="Carga objetivo (kg)">
                                {oc.admiteCarga ? (
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    className="plan-cell-input"
                                    placeholder="Sin definir"
                                    value={oc.cargaKgTexto}
                                    onChange={(e) =>
                                      actualizarCampoOcurrencia(
                                        diaActivo.id,
                                        oc.id,
                                        'cargaKgTexto',
                                        e.target.value,
                                      )
                                    }
                                    data-testid={`input-carga-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                  />
                                ) : (
                                  <span className="plan-cell-disabled-pill">No aplica</span>
                                )}
                              </td>
                              <td data-label="Descanso (seg)">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  className="plan-cell-input"
                                  placeholder="Ej. 90"
                                  value={oc.descansoTexto}
                                  onChange={(e) =>
                                    actualizarCampoOcurrencia(
                                      diaActivo.id,
                                      oc.id,
                                      'descansoTexto',
                                      e.target.value,
                                    )
                                  }
                                  data-testid={`input-descanso-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                />
                              </td>
                            </>
                          )}
                          <td data-label="Acciones">
                            <div className="plan-cell-actions">
                              <button
                                type="button"
                                className="plan-btn-mini plan-btn-mini-info"
                                onClick={() =>
                                  setModalInfoEjercicio({
                                    nombre: oc.nombreEjercicio,
                                    grupoMuscular: oc.grupoMuscular,
                                    modalidad: oc.modalidad,
                                    indicaciones: oc.indicaciones,
                                    videoUrlEmbed: oc.videoUrlEmbed,
                                    videoUrlExterna: oc.videoUrlExterna,
                                  })
                                }
                                data-testid={`toggle-video-borrador-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                title="Ver video y notas técnicas"
                              >
                                {oc.videoUrlEmbed ? 'Video / Info' : 'Info'}
                              </button>
                              <button
                                type="button"
                                className="plan-btn-order"
                                onClick={() => moverOcurrenciaEnDia(diaActivo.id, idxOc, -1)}
                                disabled={idxOc === 0}
                                aria-label={`Subir ${oc.nombreEjercicio}`}
                                data-testid={`subir-ocurrencia-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                title="Subir ejercicio"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                className="plan-btn-order"
                                onClick={() => moverOcurrenciaEnDia(diaActivo.id, idxOc, 1)}
                                disabled={idxOc === diaActivo.ocurrencias.length - 1}
                                aria-label={`Bajar ${oc.nombreEjercicio}`}
                                data-testid={`bajar-ocurrencia-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                title="Bajar ejercicio"
                              >
                                ↓
                              </button>
                              <span className="plan-actions-divider" aria-hidden="true" />
                              <button
                                type="button"
                                className="plan-btn-remove"
                                onClick={() =>
                                  setConfirmacionQuitar({
                                    diaId: diaActivo.id,
                                    indiceDia: indiceDiaActivo,
                                    itemId: oc.id,
                                    nombreEjercicio: oc.nombreEjercicio,
                                    seccion: 'PRINCIPAL',
                                  })
                                }
                                aria-label={`Quitar del día: ${oc.nombreEjercicio}`}
                                data-testid={`quitar-ocurrencia-${indiceDiaActivo + 1}-${idxOc + 1}`}
                                title="Quitar del día"
                              >
                                <IconoPapelera />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 4. MODAL COMPACTO DE BÚSQUEDA Y SELECCIÓN DE EJERCICIOS (PERMITE INCORPORAR VARIOS SIN REABRIR) */}
          {modalCatalogoDiaId && (
            <div
              className="plan-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-modal-catalogo"
              onClick={() => setModalCatalogoDiaId(null)}
              data-testid="modal-catalogo-ejercicios"
            >
              <div className="plan-modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="plan-modal-header">
                  <div>
                    <h3 id="titulo-modal-catalogo" style={{ margin: 0 }}>
                      Incorporar ejercicios — Día{' '}
                      {diasBorrador.findIndex((d) => d.id === modalCatalogoDiaId) + 1}
                    </h3>
                    <p className="card-helper" style={{ margin: '0.2rem 0 0 0' }}>
                      Podés buscar e incorporar varios ejercicios seguidos. Tocá &quot;Listo&quot;
                      cuando termines.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="plan-btn-order"
                    onClick={() => setModalCatalogoDiaId(null)}
                    aria-label="Cerrar buscador"
                    title="Cerrar buscador"
                    data-testid="cerrar-modal-catalogo-x"
                  >
                    ✕
                  </button>
                </div>

                <div className="plan-modal-body">
                  {/* Destino de incorporación dentro del modal */}
                  <div className="plan-modal-dest-bar" data-testid="destino-modal-catalogo-bar">
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>
                      Destino: Día {diasBorrador.findIndex((d) => d.id === modalCatalogoDiaId) + 1}{' '}
                      →
                    </span>
                    <select
                      aria-label="Destino de incorporación"
                      value={destinoModalCatalogo}
                      onChange={(e) => {
                        const val = e.target.value as 'CALENTAMIENTO' | BloqueEstructura;
                        setDestinoModalCatalogo(val);
                        if (val !== 'CALENTAMIENTO') {
                          setBloqueDestinoOcurrencia(val);
                        }
                      }}
                      data-testid="select-destino-modal-catalogo"
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        padding: '0.35rem 0.65rem',
                        minWidth: '180px',
                      }}
                    >
                      <option value="CALENTAMIENTO">Calentamiento</option>
                      {modalidadBorrador === 'CIRCUITO_SEMANAL' ? (
                        <>
                          <option value="E1">Bloque E1</option>
                          <option value="E2">Bloque E2</option>
                          <option value="E3">Bloque E3</option>
                        </>
                      ) : (
                        <option value="E1">Ejercicios principales</option>
                      )}
                    </select>
                  </div>

                  {confirmacionModalCatalogo && (
                    <div
                      className="plan-modal-toast"
                      role="status"
                      data-testid="modal-catalogo-confirmacion"
                    >
                      ✓ {confirmacionModalCatalogo}
                    </div>
                  )}

                  <div className="catalog-search-controls">
                    <input
                      type="text"
                      placeholder="Buscar por nombre o músculo..."
                      value={busquedaCatalogoModal}
                      onChange={(e) => setBusquedaCatalogoModal(e.target.value)}
                      style={{ flex: '1 1 200px' }}
                      data-testid="input-busqueda-catalogo-modal"
                    />
                    <select
                      value={grupoFiltroModal}
                      onChange={(e) => setGrupoFiltroModal(e.target.value)}
                      style={{ flex: '0 1 180px' }}
                      data-testid="select-grupo-catalogo-modal"
                    >
                      <option value="">Todos los grupos</option>
                      {gruposCatalogo.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  {catalogoActivo.length === 0 ? (
                    <div className="empty-state">
                      <p>No hay ejercicios activos en el catálogo.</p>
                      <p className="card-helper">
                        Un profesor debe crear ejercicios en el Catálogo antes de agregarlos al
                        plan.
                      </p>
                    </div>
                  ) : ejerciciosFiltradosModal.length === 0 ? (
                    <div className="empty-state">
                      <p>No se encontraron ejercicios activos con los filtros indicados.</p>
                    </div>
                  ) : (
                    <ul className="catalog-results-list">
                      {ejerciciosFiltradosModal.map((ej) => {
                        const cantidadIncorporada = incorporadosEnModal[ej.id] ?? 0;
                        return (
                          <li key={ej.id} className="catalog-result-item">
                            <div>
                              <strong>{ej.nombre}</strong>
                              <div
                                style={{
                                  display: 'flex',
                                  gap: '0.35rem',
                                  marginTop: '0.25rem',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <span className="plan-badge plan-badge-muscle">
                                  {ej.grupoMuscular}
                                </span>
                                <span className="plan-badge plan-badge-modality">
                                  {ej.modalidad === 'REPETICIONES' ? 'Repeticiones' : 'Tiempo'}
                                </span>
                                <span className="plan-badge plan-badge-load">
                                  {formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)}
                                </span>
                                {cantidadIncorporada > 0 && (
                                  <span
                                    className="status-pill pill-active"
                                    style={{ fontSize: '0.72rem' }}
                                    data-testid={`badge-incorporado-${ej.id}`}
                                  >
                                    Incorporado ({cantidadIncorporada})
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                cantidadIncorporada > 0 ? 'btn-secondary' : 'btn-primary'
                              }`}
                              style={{ minHeight: '40px', whiteSpace: 'nowrap' }}
                              onClick={() => incorporarDesdeModal(ej)}
                              data-testid={`incorporar-ejercicio-${ej.id}`}
                            >
                              {cantidadIncorporada > 0 ? '+ Agregar otra vez' : '+ Incorporar'}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="plan-modal-footer">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ minHeight: '40px', padding: '0 1.25rem' }}
                    onClick={() => setModalCatalogoDiaId(null)}
                    data-testid="cerrar-modal-catalogo-listo"
                  >
                    Listo
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4B. MODAL DE CONFIRMACIÓN PARA QUITAR EJERCICIO DEL DÍA */}
          {confirmacionQuitar && (
            <div
              className="plan-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-confirmar-quitar-ej"
              onClick={() => setConfirmacionQuitar(null)}
              data-testid="modal-confirmar-quitar-ejercicio"
            >
              <div
                className="plan-modal-content"
                style={{ maxWidth: '440px' }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="plan-modal-header">
                  <h3 id="titulo-confirmar-quitar-ej" style={{ margin: 0 }}>
                    Quitar del día
                  </h3>
                  <button
                    type="button"
                    className="plan-btn-order"
                    onClick={() => setConfirmacionQuitar(null)}
                    aria-label="Cancelar"
                  >
                    ✕
                  </button>
                </div>
                <div className="plan-modal-body">
                  <p style={{ margin: '0 0 0.5rem 0', color: '#0f172a' }}>
                    ¿Querés quitar <strong>{confirmacionQuitar.nombreEjercicio}</strong> de{' '}
                    {confirmacionQuitar.seccion === 'CALENTAMIENTO'
                      ? `Calentamiento del Día ${confirmacionQuitar.indiceDia + 1}`
                      : `Día ${confirmacionQuitar.indiceDia + 1}`}
                    ?
                  </p>
                  <p className="card-helper" style={{ margin: 0 }}>
                    Esta acción solo quita la incorporación de este día; no elimina el ejercicio del
                    catálogo.
                  </p>
                </div>
                <div className="plan-modal-footer" style={{ gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ minHeight: '40px' }}
                    onClick={() => setConfirmacionQuitar(null)}
                    data-testid="cancelar-quitar-ejercicio-btn"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="plan-btn-remove"
                    onClick={confirmarQuitarEjercicioSeleccionado}
                    data-testid="confirmar-quitar-ejercicio-btn"
                  >
                    <IconoPapelera /> Quitar del día
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 5. MODAL DE VIDEO E INFORMACIÓN TÉCNICA */}
          {modalInfoEjercicio && (
            <div
              className="plan-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-modal-info"
              onClick={() => setModalInfoEjercicio(null)}
              data-testid="modal-info-video-ejercicio"
            >
              <div className="plan-modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="plan-modal-header">
                  <h3 id="titulo-modal-info">
                    {modalInfoEjercicio.nombre}{' '}
                    <span
                      className="plan-badge plan-badge-muscle"
                      style={{ verticalAlign: 'middle' }}
                    >
                      {modalInfoEjercicio.grupoMuscular}
                    </span>
                  </h3>
                  <button
                    type="button"
                    className="plan-btn-mini"
                    onClick={() => setModalInfoEjercicio(null)}
                  >
                    ✕
                  </button>
                </div>

                <div className="plan-modal-body">
                  {modalInfoEjercicio.indicaciones ? (
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: '#475569' }}>
                        Indicaciones técnicas:
                      </strong>
                      <p
                        style={{
                          marginTop: '0.25rem',
                          fontSize: '0.9rem',
                          color: '#0f172a',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {modalInfoEjercicio.indicaciones}
                      </p>
                    </div>
                  ) : (
                    <p className="card-helper">
                      Este ejercicio no posee indicaciones adicionales registradas.
                    </p>
                  )}

                  {modalInfoEjercicio.videoUrlEmbed && (
                    <div
                      style={{
                        borderRadius: '0.5rem',
                        overflow: 'hidden',
                        background: '#000000',
                        marginTop: '0.5rem',
                      }}
                      data-testid="reproductor-video-borrador-modal"
                    >
                      <iframe
                        title={`Video de ${modalInfoEjercicio.nombre}`}
                        src={modalInfoEjercicio.videoUrlEmbed}
                        width="100%"
                        height="320"
                        style={{ border: 0, display: 'block' }}
                        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}

                  {modalInfoEjercicio.videoUrlExterna && (
                    <p className="card-helper" style={{ marginTop: '0.25rem' }}>
                      Si el reproductor no se muestra correctamente,{' '}
                      <a
                        href={modalInfoEjercicio.videoUrlExterna}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#2563eb', fontWeight: 600 }}
                      >
                        abrilo directamente en YouTube
                      </a>
                      .
                    </p>
                  )}
                </div>

                <div className="plan-modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setModalInfoEjercicio(null)}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VISTA DE SOLO LECTURA DE PLAN PUBLICADO (PROFESOR) */}
      {planAbierto && planAbierto.estado === 'PUBLICADO' && (
        <div className="plan-editor-card" data-testid="vista-plan-publicado-profesor">
          <div className="plan-compact-header">
            <div className="plan-header-main">
              <div className="plan-header-pills">
                <span
                  className={`status-pill ${
                    planAbierto.esVersionAnterior || planAbierto.reemplazadoPorPlanId
                      ? 'pill-inactive'
                      : 'pill-active'
                  }`}
                  data-testid="badge-version-plan-publicado"
                >
                  {planAbierto.esVersionAnterior || planAbierto.reemplazadoPorPlanId
                    ? `Versión anterior (v${planAbierto.versionNumero ?? 1}) • Autor: ${planAbierto.autorNombre}`
                    : `Versión vigente (v${planAbierto.versionNumero ?? 1}) • Autor: ${planAbierto.autorNombre}`}
                </span>
                {planAbierto.modalidad === 'CIRCUITO_SEMANAL' && (
                  <span className="status-pill pill-info" style={{ fontWeight: 700 }}>
                    Circuito Semanal (E1, E2, E3)
                  </span>
                )}
                <span
                  className={`status-pill ${clasePillVigencia(planAbierto.condicionVigencia)}`}
                  data-testid="badge-vigencia-plan-publicado"
                >
                  {formatearEtiquetaVigencia(planAbierto.condicionVigencia)}
                </span>
              </div>
              <h2
                style={{
                  fontSize: '1.4rem',
                  fontWeight: 700,
                  margin: 0,
                  color: 'var(--text-primary)',
                }}
              >
                {planAbierto.nombre}
              </h2>
              {planAbierto.motivoActualizacion && (
                <p
                  className="card-helper"
                  style={{ margin: '0.25rem 0 0 0' }}
                  data-testid="motivo-actualizacion-publicado"
                >
                  <strong>Motivo de la actualización:</strong> {planAbierto.motivoActualizacion}
                </p>
              )}
            </div>
            <div className="plan-header-actions">
              <span className="card-helper">
                Vigencia: <strong>{formatearFechaArgentina(planAbierto.fechaInicio)}</strong> al{' '}
                <strong>{formatearFechaArgentina(planAbierto.fechaFin)}</strong> (
                {planAbierto.semanas} sem.)
              </span>
              {onVerSeguimientoPlan && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onVerSeguimientoPlan(planAbierto.id)}
                  data-testid="ver-seguimiento-desde-plan-btn"
                >
                  Ver seguimiento
                </button>
              )}
              {!planAbierto.esVersionAnterior &&
                !planAbierto.reemplazadoPorPlanId &&
                planAbierto.condicionVigencia !== 'VENCIDO' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => manejarModificarPlanPublicado(planAbierto.id)}
                    disabled={creandoActualizacion}
                    data-testid="modificar-plan-publicado-btn"
                  >
                    {creandoActualizacion ? 'Abriendo borrador...' : 'Modificar plan'}
                  </button>
                )}
            </div>
          </div>

          {errorAccionPlan && (
            <div
              className="alert alert-error"
              role="alert"
              style={{ marginBottom: '0.75rem' }}
              data-testid="error-accion-plan"
            >
              {errorAccionPlan}
            </div>
          )}

          {avisoSesionEnCurso && (
            <div
              className="alert alert-warning"
              role="status"
              style={{
                background: '#fffbeb',
                border: '1px solid #f59e0b',
                color: '#92400e',
                marginBottom: '0.75rem',
              }}
              data-testid="aviso-sesion-en-curso-actualizacion"
            >
              <strong>Aviso sobre entrenamiento en curso:</strong> {avisoSesionEnCurso.mensaje}
            </div>
          )}

          <div className="plan-meta-grid">
            <div className="plan-meta-col">
              <div className="plan-field-compact">
                <label>Objetivo de entrenamiento</label>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  {planAbierto.objetivoEntrenamiento}
                </div>
              </div>
            </div>
            {planAbierto.preparacionFisica && (
              <div className="plan-meta-col">
                <div className="plan-field-compact">
                  <label>Preparación física / entrada en calor</label>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {planAbierto.preparacionFisica}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Días publicados en formato planilla limpia */}
          {planAbierto.dias.map((dia) => (
            <div
              key={dia.id}
              className="plan-sheet-container"
              style={{ marginTop: '1rem' }}
              data-testid={`publicado-dia-${dia.orden}`}
            >
              <div className="plan-sheet-toolbar">
                <div className="plan-sheet-day-title">
                  <h3>{dia.etiqueta}</h3>
                  <span className="plan-badge plan-badge-muscle">
                    {dia.ocurrencias.length} ejercicio(s)
                  </span>
                  {(dia.calentamiento?.length ?? 0) > 0 && (
                    <span
                      className="plan-badge"
                      style={{
                        background: '#fef3c7',
                        color: '#92400e',
                        border: '1px solid #fde68a',
                      }}
                    >
                      +{dia.calentamiento!.length} calentamiento
                    </span>
                  )}
                </div>
              </div>

              {(dia.calentamiento?.length ?? 0) > 0 && (
                <div
                  className="plan-warmup-box"
                  style={{ margin: '0.75rem' }}
                  data-testid={`publicado-calentamiento-dia-${dia.orden}`}
                >
                  <div className="plan-warmup-header" style={{ marginBottom: '0.5rem' }}>
                    <strong style={{ color: '#92400e', fontSize: '0.92rem' }}>
                      Calentamiento ({dia.calentamiento!.length})
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: '#b45309' }}>
                      Prescripción fija para todas las semanas
                    </span>
                  </div>
                  <div className="plan-table-wrapper">
                    <table className="plan-spreadsheet-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px', textAlign: 'center' }}>#</th>
                          <th style={{ minWidth: '200px' }}>Ejercicio</th>
                          <th style={{ width: '90px', textAlign: 'center' }}>Series</th>
                          <th style={{ width: '130px', textAlign: 'center' }}>Reps / Tiempo</th>
                          <th style={{ minWidth: '180px' }}>Indicación</th>
                          <th style={{ width: '110px', textAlign: 'center' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dia.calentamiento!.map((cal) => (
                          <tr key={cal.id}>
                            <td style={{ textAlign: 'center', fontWeight: 700, color: '#92400e' }}>
                              {cal.orden}
                            </td>
                            <td>
                              <div className="plan-cell-ex">
                                <span className="plan-cell-ex-name">{cal.nombreEjercicio}</span>
                                <div className="plan-cell-ex-badges">
                                  <span className="plan-badge plan-badge-muscle">
                                    {cal.grupoMuscular}
                                  </span>
                                </div>
                                {cal.indicaciones && (
                                  <p
                                    className="card-helper"
                                    style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem' }}
                                  >
                                    {cal.indicaciones}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td style={{ textAlign: 'center', fontWeight: 600 }}>
                              {cal.cantidadSeries}
                            </td>
                            <td style={{ textAlign: 'center', fontWeight: 600 }}>
                              {cal.modalidad === 'REPETICIONES'
                                ? `${cal.repeticionesPrescritas} reps`
                                : `${cal.segundosPrescritos} seg`}
                            </td>
                            <td>{cal.notaCalentamiento || '—'}</td>
                            <td style={{ textAlign: 'center' }}>
                              <button
                                type="button"
                                className="plan-btn-mini plan-btn-mini-info"
                                onClick={() =>
                                  setModalInfoEjercicio({
                                    nombre: cal.nombreEjercicio,
                                    grupoMuscular: cal.grupoMuscular,
                                    modalidad: cal.modalidad,
                                    indicaciones: cal.indicaciones,
                                    videoUrlEmbed: cal.videoUrlEmbed,
                                    videoUrlExterna: cal.videoUrlExterna,
                                  })
                                }
                              >
                                {cal.videoUrlEmbed ? 'Video / Info' : 'Info'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="plan-table-wrapper">
                <table className="plan-spreadsheet-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px', textAlign: 'center' }}>#</th>
                      {planAbierto.modalidad === 'CIRCUITO_SEMANAL' && (
                        <th style={{ width: '80px', textAlign: 'center' }}>Bloque</th>
                      )}
                      <th style={{ minWidth: '220px' }}>Ejercicio</th>
                      <th style={{ width: '100px', textAlign: 'center' }}>Series</th>
                      <th style={{ width: '130px', textAlign: 'center' }}>Reps / Tiempo</th>
                      <th style={{ width: '150px', textAlign: 'center' }}>Carga objetivo</th>
                      <th style={{ width: '120px', textAlign: 'center' }}>Descanso</th>
                      <th style={{ width: '120px', textAlign: 'center' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dia.ocurrencias.map((oc) => (
                      <tr key={oc.id}>
                        <td
                          data-label="#"
                          style={{
                            textAlign: 'center',
                            fontWeight: 700,
                            color: '#64748b',
                          }}
                        >
                          {oc.orden}
                        </td>
                        {planAbierto.modalidad === 'CIRCUITO_SEMANAL' && (
                          <td data-label="Bloque" style={{ textAlign: 'center', fontWeight: 700 }}>
                            <span className="status-pill pill-info">{oc.bloque || 'E1'}</span>
                          </td>
                        )}
                        <td data-label="Ejercicio">
                          <div className="plan-cell-ex">
                            <span className="plan-cell-ex-name">{oc.nombreEjercicio}</span>
                            <div className="plan-cell-ex-badges">
                              <span className="plan-badge plan-badge-muscle">
                                {oc.grupoMuscular}
                              </span>
                              <span className="plan-badge plan-badge-modality">
                                {oc.modalidad === 'REPETICIONES' ? 'Repeticiones' : 'Tiempo'}
                              </span>
                              {oc.admiteCarga && (
                                <span className="plan-badge plan-badge-load">
                                  {formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)}
                                </span>
                              )}
                            </div>
                            {oc.indicaciones && (
                              <p
                                className="card-helper"
                                style={{
                                  marginTop: '0.2rem',
                                  fontSize: '0.78rem',
                                  color: '#64748b',
                                }}
                              >
                                {oc.indicaciones}
                              </p>
                            )}
                          </div>
                        </td>
                        <td data-label="Series" style={{ textAlign: 'center', fontWeight: 600 }}>
                          {oc.cantidadSeries}
                        </td>
                        <td
                          data-label="Reps / Tiempo"
                          style={{ textAlign: 'center', fontWeight: 600 }}
                        >
                          {oc.modalidad === 'REPETICIONES'
                            ? `${oc.repeticionesPrescritas} reps`
                            : `${oc.segundosPrescritos} seg`}
                        </td>
                        <td
                          data-label="Carga objetivo"
                          style={{ textAlign: 'center', fontWeight: 600 }}
                        >
                          {oc.admiteCarga && oc.cargaKg !== null ? (
                            `${oc.cargaKg} kg`
                          ) : (
                            <span className="plan-cell-disabled-pill">No aplica</span>
                          )}
                        </td>
                        <td data-label="Descanso" style={{ textAlign: 'center', fontWeight: 600 }}>
                          {oc.descansoSegundos} seg
                        </td>
                        <td data-label="Acciones">
                          <div className="plan-cell-actions">
                            <button
                              type="button"
                              className="plan-btn-mini plan-btn-mini-info"
                              onClick={() =>
                                setModalInfoEjercicio({
                                  nombre: oc.nombreEjercicio,
                                  grupoMuscular: oc.grupoMuscular,
                                  modalidad: oc.modalidad,
                                  indicaciones: oc.indicaciones,
                                  videoUrlEmbed: oc.videoUrlEmbed,
                                  videoUrlExterna: oc.videoUrlExterna,
                                })
                              }
                            >
                              {oc.videoUrlEmbed ? 'Video / Info' : 'Info'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {/* Modal para ver info/video en el plan publicado */}
          {modalInfoEjercicio && (
            <div
              className="plan-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-modal-info-pub"
              onClick={() => setModalInfoEjercicio(null)}
            >
              <div className="plan-modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="plan-modal-header">
                  <h3 id="titulo-modal-info-pub">
                    {modalInfoEjercicio.nombre}{' '}
                    <span
                      className="plan-badge plan-badge-muscle"
                      style={{ verticalAlign: 'middle' }}
                    >
                      {modalInfoEjercicio.grupoMuscular}
                    </span>
                  </h3>
                  <button
                    type="button"
                    className="plan-btn-mini"
                    onClick={() => setModalInfoEjercicio(null)}
                  >
                    ✕
                  </button>
                </div>
                <div className="plan-modal-body">
                  {modalInfoEjercicio.indicaciones && (
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: '#475569' }}>
                        Indicaciones técnicas:
                      </strong>
                      <p
                        style={{
                          marginTop: '0.25rem',
                          fontSize: '0.9rem',
                          color: '#0f172a',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {modalInfoEjercicio.indicaciones}
                      </p>
                    </div>
                  )}
                  {modalInfoEjercicio.videoUrlEmbed && (
                    <div
                      style={{
                        borderRadius: '0.5rem',
                        overflow: 'hidden',
                        background: '#000000',
                        marginTop: '0.5rem',
                      }}
                    >
                      <iframe
                        title={`Video de ${modalInfoEjercicio.nombre}`}
                        src={modalInfoEjercicio.videoUrlEmbed}
                        width="100%"
                        height="320"
                        style={{ border: 0, display: 'block' }}
                        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}
                  {modalInfoEjercicio.videoUrlExterna && (
                    <p className="card-helper" style={{ marginTop: '0.25rem' }}>
                      <a
                        href={modalInfoEjercicio.videoUrlExterna}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#2563eb', fontWeight: 600 }}
                      >
                        Abrir video en YouTube
                      </a>
                    </p>
                  )}
                </div>
                <div className="plan-modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setModalInfoEjercicio(null)}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
