import React, { useState, useEffect, useCallback } from 'react';
import {
  apiIdentidad,
  BloqueEstructura,
  CondicionVigenciaPlan,
  ConvencionCarga,
  CuentaAutenticada,
  ErrorApi,
  PaginaHistorialSesionesDto,
  ResultadoEstadoDiasPlanAlumnoDto,
  VistaDetallePlanDto,
  VistaDetalleSesionDto,
  VistaDiaPlanDto,
  VistaEstadoDiaPlanAlumnoDto,
  VistaOcurrenciaPlanDto,
  VistaResumenPlanDto,
  VistaResumenSesionDto,
} from '../services/api';
import { AlumnoEntrenamientoSection } from './AlumnoEntrenamientoSection';
import { VolverButton } from './VolverButton';

interface AlumnoMisPlanesSectionProps {
  cuentaAlumno: CuentaAutenticada;
  onSesionExpirada: (mensaje: string) => void;
}

function formatearVigencia(condicion: CondicionVigenciaPlan | null): string {
  switch (condicion) {
    case 'VIGENTE':
      return 'Vigente';
    case 'FUTURO':
      return 'Futuro';
    case 'VENCIDO':
      return 'Vencido';
    default:
      return 'Publicado';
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

function formatearEstadoSesion(estado: VistaDetalleSesionDto['estado']): string {
  switch (estado) {
    case 'EN_CURSO':
      return 'En curso';
    case 'FINALIZADA':
      return 'Finalizada';
    case 'CANCELADA':
      return 'Cancelada';
  }
}

export const AlumnoMisPlanesSection: React.FC<AlumnoMisPlanesSectionProps> = ({
  cuentaAlumno,
  onSesionExpirada,
}) => {
  const [planes, setPlanes] = useState<VistaResumenPlanDto[]>([]);
  const [cargandoPlanes, setCargandoPlanes] = useState(false);
  const [errorPlanes, setErrorPlanes] = useState<string | null>(null);

  const [planDetalle, setPlanDetalle] = useState<VistaDetallePlanDto | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [semanaSeleccionada, setSemanaSeleccionada] = useState<number>(1);

  // Vista ampliada de un día (MCA-06.2)
  const [diaAmpliadoId, setDiaAmpliadoId] = useState<string | null>(null);
  // Acordeón por día en "Estructura completa del plan" (comprimido por defecto)
  const [diasExpandidos, setDiasExpandidos] = useState<Record<string, boolean>>({});

  // Detalle de ocurrencia y reproductor de video bajo demanda (MCA-06.3)
  const [ocurrenciaDetalleAbiertaId, setOcurrenciaDetalleAbiertaId] = useState<string | null>(null);
  const [ocurrenciaVideoReproduciendoId, setOcurrenciaVideoReproduciendoId] = useState<
    string | null
  >(null);

  // Sesión de entrenamiento abierta o consultada (HU-06 / HU-07 / MCA-09.1)
  const [sesionEnCurso, setSesionEnCurso] = useState<VistaDetalleSesionDto | null>(null);
  const [sesionActivaVista, setSesionActivaVista] = useState<{
    sesion: VistaDetalleSesionDto;
    retomada: boolean;
  } | null>(null);
  const [iniciandoDiaId, setIniciandoDiaId] = useState<string | null>(null);

  // Historial paginado de sesiones del alumno (MCA-09.1)
  const [historialSesiones, setHistorialSesiones] = useState<PaginaHistorialSesionesDto | null>(
    null,
  );
  const [paginaSesiones, setPaginaSesiones] = useState(1);
  const [cargandoSesiones, setCargandoSesiones] = useState(false);

  // Estado derivado por día y sesiones del plan+semana seleccionados (desde backend)
  const [estadoDiasPlan, setEstadoDiasPlan] = useState<ResultadoEstadoDiasPlanAlumnoDto | null>(
    null,
  );
  const [cargandoEstadoDias, setCargandoEstadoDias] = useState(false);
  const [errorEstadoDias, setErrorEstadoDias] = useState<string | null>(null);
  const [mostrarTodasSesiones, setMostrarTodasSesiones] = useState(false);

  const cargarEstadoDiasPlan = useCallback(
    async (planId: string, semana: number | null) => {
      if (typeof apiIdentidad.obtenerEstadoDiasPlan !== 'function') {
        return;
      }
      setCargandoEstadoDias(true);
      setErrorEstadoDias(null);
      try {
        const res = await apiIdentidad.obtenerEstadoDiasPlan(planId, semana);
        if (res && Array.isArray(res.dias) && Array.isArray(res.sesiones)) {
          setEstadoDiasPlan(res);
        } else {
          setEstadoDiasPlan(null);
        }
      } catch (err) {
        if (err instanceof ErrorApi && err.status === 401) {
          onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
          return;
        }
        setEstadoDiasPlan(null);
        setErrorEstadoDias(
          err instanceof Error
            ? err.message
            : 'No se pudo consultar el estado de los días del plan.',
        );
      } finally {
        setCargandoEstadoDias(false);
      }
    },
    [onSesionExpirada],
  );

  useEffect(() => {
    if (!planDetalle) {
      setEstadoDiasPlan(null);
      setErrorEstadoDias(null);
      return;
    }
    const semanaParam = planDetalle.modalidad === 'CIRCUITO_SEMANAL' ? semanaSeleccionada : null;
    setMostrarTodasSesiones(false);
    cargarEstadoDiasPlan(planDetalle.id, semanaParam);
  }, [planDetalle, semanaSeleccionada, cargarEstadoDiasPlan]);

  const cambiarSemanaSeleccionada = (planId: string, sem: number) => {
    setSemanaSeleccionada(sem);
    try {
      localStorage.setItem(`gym_semana_seleccionada_${planId}`, String(sem));
    } catch {
      // ignorar error de localStorage
    }
  };

  const cargarMisSesiones = useCallback(
    async (pagina = 1) => {
      setCargandoSesiones(true);
      try {
        const [enCursoRes, listadoRes] = await Promise.all([
          typeof apiIdentidad.obtenerMiSesionEnCurso === 'function'
            ? apiIdentidad.obtenerMiSesionEnCurso()
            : Promise.resolve(null),
          typeof apiIdentidad.listarMisSesiones === 'function'
            ? apiIdentidad.listarMisSesiones(pagina)
            : Promise.resolve({
                items: [],
                pagina: 1,
                tamanoPagina: 20,
                totalItems: 0,
                totalPaginas: 0,
              }),
        ]);
        setSesionEnCurso(enCursoRes ?? null);
        if (listadoRes) {
          setHistorialSesiones(listadoRes);
          setPaginaSesiones(listadoRes.pagina);
        }
      } catch (err) {
        if (err instanceof ErrorApi && err.status === 401) {
          onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        }
      } finally {
        setCargandoSesiones(false);
      }
    },
    [onSesionExpirada],
  );

  const abrirPlanPublicado = useCallback(
    async (planId: string) => {
      setCargandoDetalle(true);
      setErrorPlanes(null);
      setDiaAmpliadoId(null);
      setDiasExpandidos({});
      setOcurrenciaDetalleAbiertaId(null);
      setOcurrenciaVideoReproduciendoId(null);

      try {
        const detalle = await apiIdentidad.obtenerMiPlanPublicado(planId);
        setPlanDetalle(detalle);

        try {
          const guardada = localStorage.getItem(`gym_semana_seleccionada_${detalle.id}`);
          const numGuardado = guardada ? Number(guardada) : 1;
          const semanaValida =
            Number.isInteger(numGuardado) &&
            numGuardado >= 1 &&
            numGuardado <= (detalle.semanas ?? 4)
              ? numGuardado
              : 1;
          setSemanaSeleccionada(semanaValida);
        } catch {
          setSemanaSeleccionada(1);
        }
      } catch (err) {
        if (err instanceof ErrorApi && err.status === 401) {
          onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
          return;
        }
        setErrorPlanes(
          err instanceof Error ? err.message : 'No se pudo cargar el detalle del plan.',
        );
      } finally {
        setCargandoDetalle(false);
      }
    },
    [onSesionExpirada],
  );

  const cargarMisPlanes = useCallback(async () => {
    setCargandoPlanes(true);
    setErrorPlanes(null);
    try {
      const data = await apiIdentidad.listarMisPlanes();
      setPlanes(data.planes);

      if (data.planes.length > 0 && !planDetalle) {
        const preferido =
          data.planes.find((p) => p.condicionVigencia === 'VIGENTE') ?? data.planes[0];
        await abrirPlanPublicado(preferido.id);
      }
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorPlanes(
        err instanceof Error ? err.message : 'No se pudieron consultar tus planes publicados.',
      );
    } finally {
      setCargandoPlanes(false);
    }
  }, [abrirPlanPublicado, onSesionExpirada, planDetalle]);

  useEffect(() => {
    cargarMisPlanes();
    cargarMisSesiones(1);
  }, [cargarMisPlanes, cargarMisSesiones]);

  const abrirDiaAmpliado = (dia: VistaDiaPlanDto) => {
    setDiaAmpliadoId(dia.id);
    setOcurrenciaDetalleAbiertaId(null);
    setOcurrenciaVideoReproduciendoId(null);
  };

  const alternarDiaAcordeon = (diaId: string) => {
    setDiasExpandidos((prev) => ({
      ...prev,
      [diaId]: !prev[diaId],
    }));
  };

  const volverVistaCompletaPlan = () => {
    setDiaAmpliadoId(null);
    setOcurrenciaDetalleAbiertaId(null);
    setOcurrenciaVideoReproduciendoId(null);
  };

  const alternarDetalleOcurrencia = (oc: VistaOcurrenciaPlanDto) => {
    if (ocurrenciaDetalleAbiertaId === oc.id) {
      setOcurrenciaDetalleAbiertaId(null);
      setOcurrenciaVideoReproduciendoId(null);
    } else {
      setOcurrenciaDetalleAbiertaId(oc.id);
      setOcurrenciaVideoReproduciendoId(null);
    }
  };

  const manejarIniciarEntrenamiento = async (
    planId: string,
    diaPlanId: string,
    semana?: number,
  ) => {
    setIniciandoDiaId(diaPlanId);
    setErrorPlanes(null);
    try {
      const res = await apiIdentidad.iniciarEntrenamiento({ planId, diaPlanId, semana });
      setSesionEnCurso(res.sesion.estado === 'EN_CURSO' ? res.sesion : null);
      setSesionActivaVista({ sesion: res.sesion, retomada: res.retomada });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorPlanes(
        err instanceof Error ? err.message : 'No se pudo iniciar la sesión de entrenamiento.',
      );
    } finally {
      setIniciandoDiaId(null);
    }
  };

  const manejarAbrirSesionHistorial = async (sesionId: string) => {
    setErrorPlanes(null);
    try {
      const detalle = await apiIdentidad.obtenerMiSesion(sesionId);
      setSesionActivaVista({ sesion: detalle, retomada: false });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorPlanes(
        err instanceof Error ? err.message : 'No se pudo abrir la sesión seleccionada.',
      );
    }
  };

  const manejarActualizarSesionDesdeEntrenamiento = (actualizada: VistaDetalleSesionDto) => {
    setSesionActivaVista((prev) =>
      prev ? { sesion: actualizada, retomada: false } : { sesion: actualizada, retomada: false },
    );
    setSesionEnCurso(actualizada.estado === 'EN_CURSO' ? actualizada : null);
    cargarMisSesiones(paginaSesiones);
  };

  if (sesionActivaVista) {
    return (
      <section
        className="section-container"
        aria-labelledby="titulo-entrenamiento-alumno"
        data-testid="alumno-mis-planes-section"
      >
        <AlumnoEntrenamientoSection
          sesionInicial={sesionActivaVista.sesion}
          retomadaInicial={sesionActivaVista.retomada}
          onActualizarSesion={manejarActualizarSesionDesdeEntrenamiento}
          onVolver={() => {
            setSesionActivaVista(null);
            setDiaAmpliadoId(null);
            cargarMisSesiones(paginaSesiones);
            if (planDetalle) {
              const semanaParam =
                planDetalle.modalidad === 'CIRCUITO_SEMANAL' ? semanaSeleccionada : null;
              cargarEstadoDiasPlan(planDetalle.id, semanaParam);
            }
          }}
          onSesionExpirada={onSesionExpirada}
        />
      </section>
    );
  }

  const diaAmpliadoActual = planDetalle?.dias.find((d) => d.id === diaAmpliadoId) ?? null;
  const planEsVersionAnterior = Boolean(
    planDetalle?.esVersionAnterior || planDetalle?.reemplazadoPorPlanId,
  );
  const planEsVigente =
    planDetalle?.condicionVigencia === 'VIGENTE' && !planEsVersionAnterior;
  const esCircuito = planDetalle?.modalidad === 'CIRCUITO_SEMANAL';

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-mis-planes-alumno"
      data-testid="alumno-mis-planes-section"
    >
      <div className="section-header">
        <div className="badge-system">Panel del Alumno • {cuentaAlumno.nombre}</div>
        <h1 id="titulo-mis-planes-alumno">Mis Planes de Entrenamiento</h1>
        <p className="subtitle">
          Consultá tu plan publicado, iniciá un entrenamiento sobre un día de tu plan vigente y
          registrá tus series, percepción y semáforo.
        </p>
      </div>

      {errorPlanes && (
        <div className="alert alert-error" role="alert" data-testid="alumno-planes-error">
          {errorPlanes}
        </div>
      )}

      {/* Banner de sesión en curso para retomarla directamente (MCA-06.4, MR-11) */}
      {sesionEnCurso && (
        <div
          className="card confirm-banner confirm-banner-accent sesion-en-curso-banner"
          data-testid="sesion-en-curso-banner"
        >
          <div className="confirm-banner-body">
            <strong className="confirm-banner-title">
              Tenés una sesión de entrenamiento en curso: {sesionEnCurso.nombreDia}
              {sesionEnCurso.semanaSeleccionada
                ? ` • Semana ${sesionEnCurso.semanaSeleccionada}`
                : ''}
            </strong>
            <p className="card-helper">
              Plan: {sesionEnCurso.nombrePlan} (v{sesionEnCurso.versionPlan}) • Iniciada:{' '}
              {new Date(sesionEnCurso.iniciadaEn).toLocaleString('es-AR')}
            </p>
            {sesionEnCurso.planActualizadoDisponible && (
              <p
                className="banner-plan-actualizado-aviso"
                data-testid="banner-sesion-plan-actualizado"
              >
                Tu profesor publicó la versión v
                {sesionEnCurso.planActualizadoDisponible.versionVigente} del plan. Esta sesión
                conserva la v{sesionEnCurso.versionPlan}; para usar la actualización de inmediato,
                cancelá esta sesión e iniciá una nueva.
              </p>
            )}
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setSesionActivaVista({ sesion: sesionEnCurso, retomada: true })}
              data-testid="retomar-entrenamiento-banner-btn"
            >
              Retomar entrenamiento en curso
            </button>
          </div>
        </div>
      )}

      {/* Listado de planes publicados del alumno */}
      <div className="card list-card">
        <div className="list-header">
          <h2>Planes publicados ({planes.length})</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={cargarMisPlanes}
            disabled={cargandoPlanes}
            data-testid="refresh-mis-planes-alumno"
          >
            Actualizar
          </button>
        </div>

        {cargandoPlanes && planes.length === 0 ? (
          <p className="empty-state" data-testid="alumno-planes-loading">
            Cargando tus planes...
          </p>
        ) : planes.length === 0 ? (
          <div className="empty-state" data-testid="alumno-planes-empty">
            <p>Todavía no tenés planes de entrenamiento publicados.</p>
            <p className="card-helper">
              Cuando tu profesor responsable publique un plan para vos, aparecerá aquí.
            </p>
          </div>
        ) : (
          <ul className="profesor-list" data-testid="alumno-planes-list">
            {planes.map((plan) => {
              const esAnterior = Boolean(plan.esVersionAnterior || plan.reemplazadoPorPlanId);
              const versionLabel = `v${plan.versionNumero ?? 1}`;
              const claseEstado = esAnterior
                ? 'plan-item-anterior'
                : plan.condicionVigencia === 'VIGENTE'
                  ? 'plan-item-vigente'
                  : plan.condicionVigencia === 'FUTURO'
                    ? 'plan-item-futuro'
                    : 'plan-item-anterior';
              return (
                <li
                  key={plan.id}
                  className={`profesor-item plan-resumen-item ${claseEstado} ${planDetalle?.id === plan.id ? 'item-active' : ''}`}
                  data-testid={`alumno-plan-item-${plan.id}`}
                >
                  <div className="profesor-info">
                    <div className="profesor-title-row">
                      <span className="profesor-name">{plan.nombre}</span>
                      <span className="status-pill pill-info">{versionLabel}</span>
                      {esAnterior ? (
                        <span
                          className="status-pill pill-inactive"
                          data-testid={`alumno-plan-vigencia-${plan.id}`}
                        >
                          Versión anterior
                        </span>
                      ) : (
                        <span
                          className={`status-pill ${clasePillVigencia(plan.condicionVigencia)}`}
                          data-testid={`alumno-plan-vigencia-${plan.id}`}
                        >
                          {plan.condicionVigencia === 'VIGENTE'
                            ? 'Versión vigente'
                            : formatearVigencia(plan.condicionVigencia)}
                        </span>
                      )}
                    </div>
                    <span className="profesor-email">
                      Vigencia: {plan.fechaInicio} al {plan.fechaFin} ({plan.semanas} semana(s)) •{' '}
                      {plan.cantidadDias} día(s) • Profesor autor: {plan.autorNombre}
                      {plan.motivoActualizacion
                        ? ` • Motivo: ${plan.motivoActualizacion}`
                        : ''}
                    </span>
                  </div>
                  <div className="profesor-actions">
                    <button
                      type="button"
                      className={`btn btn-sm ${planDetalle?.id === plan.id ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => abrirPlanPublicado(plan.id)}
                      data-testid={`alumno-ver-plan-${plan.id}`}
                    >
                      {planDetalle?.id === plan.id
                        ? 'Plan abierto'
                        : esAnterior
                          ? 'Ver versión anterior'
                          : 'Ver plan completo'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Detalle del plan seleccionado */}
      {cargandoDetalle && (
        <p className="empty-state">Cargando detalle del plan de entrenamiento...</p>
      )}

      {planDetalle && !cargandoDetalle && (
        <div
          className="card form-stack"
          data-testid="alumno-plan-detalle"
        >
          <div className="list-header">
            <div>
              <div className="badge-system">
                {planEsVersionAnterior
                  ? `Versión anterior (v${planDetalle.versionNumero ?? 1}) • Solo consulta`
                  : `Plan Publicado (v${planDetalle.versionNumero ?? 1})`}
                {' • '}Profesor autor: {planDetalle.autorNombre}
              </div>
              <h2 data-testid="alumno-plan-detalle-nombre">{planDetalle.nombre}</h2>
              {planDetalle.motivoActualizacion && (
                <p className="card-helper" style={{ marginTop: '0.2rem' }}>
                  <strong>Motivo de la actualización:</strong> {planDetalle.motivoActualizacion}
                </p>
              )}
              {planEsVersionAnterior && (
                <div
                  className="alert alert-info"
                  style={{ marginTop: '0.5rem' }}
                  data-testid="alumno-plan-version-anterior-aviso"
                >
                  Esta versión fue reemplazada por una actualización más reciente. Solo está
                  disponible para consulta histórica; iniciá nuevos entrenamientos desde la versión
                  vigente.
                </div>
              )}
              <p className="card-helper">
                Período de vigencia: <strong>{planDetalle.fechaInicio}</strong> al{' '}
                <strong>{planDetalle.fechaFin}</strong> ({planDetalle.semanas} semana(s)).
              </p>
            </div>
            <span
              className={`status-pill ${clasePillVigencia(planDetalle.condicionVigencia)}`}
              data-testid="alumno-plan-detalle-condicion"
            >
              {formatearVigencia(planDetalle.condicionVigencia)}
            </span>
          </div>

          <div className="account-summary">
            <div className="summary-row">
              <span className="summary-label">Objetivo de entrenamiento:</span>
              <span className="summary-value" data-testid="alumno-plan-detalle-objetivo">
                {planDetalle.objetivoEntrenamiento}
              </span>
            </div>
            {planDetalle.preparacionFisica && (
              <div className="summary-row">
                <span className="summary-label">Preparación física / entrada en calor:</span>
                <span className="summary-value" data-testid="alumno-plan-detalle-preparacion">
                  {planDetalle.preparacionFisica}
                </span>
              </div>
            )}
            <div className="summary-row">
              <span className="summary-label">Modalidad:</span>
              <span className="summary-value">
                {esCircuito ? 'Circuito por bloques semanal' : 'Prescripción individual'}
              </span>
            </div>
          </div>

          {/* Selector de semana cuando el plan es de modalidad CIRCUITO_SEMANAL */}
          {esCircuito && (
            <div
              className="alumno-semana-selector"
              data-testid="semana-selector-container"
            >
              <div className="list-header alumno-semana-header">
                <div>
                  <strong className="alumno-semana-titulo">
                    Semana de prescripción a previsualizar: Semana {semanaSeleccionada} de{' '}
                    {planDetalle.semanas}
                  </strong>
                  <p className="card-helper">
                    Las vueltas, repeticiones/tiempo y RIR objetivo se adaptan según la semana
                    seleccionada.
                  </p>
                </div>
              </div>
              <div className="form-actions alumno-semana-buttons">
                {Array.from({ length: planDetalle.semanas ?? 4 }, (_, i) => i + 1).map(
                  (sem: number) => (
                    <button
                      key={sem}
                      type="button"
                      className={`btn btn-sm ${semanaSeleccionada === sem ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => cambiarSemanaSeleccionada(planDetalle.id, sem)}
                      data-testid={`btn-semana-${sem}`}
                    >
                      Semana {sem} {semanaSeleccionada === sem ? '✓' : ''}
                    </button>
                  ),
                )}
              </div>
            </div>
          )}

          {/* Si no hay un día ampliado seleccionado, se muestra el selector compacto de días y debajo la vista completa del plan */}
          {!diaAmpliadoActual ? (
            <div className="form-stack" data-testid="alumno-vista-completa-plan">
              {/* Selector compacto de días de entrenamiento */}
              <div
                className="card alumno-dias-selector"
                data-testid="selector-dias-entrenamiento"
              >
                <div className="list-header" style={{ marginBottom: '0.6rem' }}>
                  <div>
                    <h3 style={{ margin: 0 }}>Elegí qué día vas a entrenar</h3>
                    <p
                      className="card-helper"
                      style={{ margin: '0.2rem 0 0 0' }}
                      data-testid="selector-dias-subtitulo"
                    >
                      {esCircuito
                        ? `El entrenamiento usará la prescripción de la Semana ${semanaSeleccionada} seleccionada.`
                        : 'Seleccioná cualquier día del plan para iniciar tu entrenamiento.'}
                    </p>
                  </div>
                </div>

                {planEsVigente && sesionEnCurso && (
                  <div
                    className="alert alert-info alert-row-between"
                    data-testid="selector-dias-sesion-abierta-aviso"
                  >
                    <div>
                      <strong>
                        Sesión en curso: {sesionEnCurso.nombreDia}
                        {sesionEnCurso.semanaSeleccionada
                          ? ` • Semana ${sesionEnCurso.semanaSeleccionada}`
                          : ''}
                      </strong>
                      <p className="card-helper">
                        Para iniciar otro día, primero finalizá o cancelá la sesión abierta.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        setSesionActivaVista({ sesion: sesionEnCurso, retomada: true })
                      }
                      data-testid="selector-retomar-entrenamiento-btn"
                    >
                      Retomar entrenamiento
                    </button>
                  </div>
                )}

                {!planEsVigente && !planEsVersionAnterior && (
                  <p className="card-helper" style={{ marginBottom: '0.75rem' }}>
                    {planDetalle.condicionVigencia === 'FUTURO'
                      ? 'Este plan todavía no está vigente. Podés consultar sus ejercicios pero aún no iniciar entrenamientos.'
                      : 'Este plan se encuentra vencido. Solo está disponible para consulta.'}
                  </p>
                )}

                {cargandoEstadoDias && (
                  <p className="card-helper" data-testid="estado-dias-cargando">
                    Consultando estado de tus días de entrenamiento...
                  </p>
                )}

                {errorEstadoDias && (
                  <div
                    className="alert alert-error"
                    role="alert"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                      marginBottom: '0.75rem',
                    }}
                    data-testid="estado-dias-error"
                  >
                    <span>{errorEstadoDias}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        cargarEstadoDiasPlan(
                          planDetalle.id,
                          esCircuito ? semanaSeleccionada : null,
                        )
                      }
                    >
                      Reintentar
                    </button>
                  </div>
                )}

                <div className="plan-table-wrapper">
                  <table className="plan-spreadsheet-table alumno-dias-table">
                    <thead>
                      <tr>
                        <th style={{ minWidth: '120px' }}>Día</th>
                        <th style={{ minWidth: '150px' }}>Ejercicios</th>
                        <th style={{ minWidth: '135px' }}>Estado</th>
                        <th style={{ minWidth: '260px', textAlign: 'right' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {planDetalle.dias.map((dia) => {
                        const estadoDiaInfo: VistaEstadoDiaPlanAlumnoDto | null =
                          estadoDiasPlan &&
                          estadoDiasPlan.planId === planDetalle.id &&
                          estadoDiasPlan.semana === (esCircuito ? semanaSeleccionada : null)
                            ? (estadoDiasPlan.dias.find((d) => d.diaPlanId === dia.id) ?? null)
                            : null;

                        const esDiaEnCurso = Boolean(
                          (sesionEnCurso &&
                            sesionEnCurso.planId === planDetalle.id &&
                            sesionEnCurso.diaPlanId === dia.id &&
                            (!esCircuito ||
                              sesionEnCurso.semanaSeleccionada === semanaSeleccionada)) ||
                            estadoDiaInfo?.estado === 'EN_CURSO',
                        );
                        const hayOtraSesionAbierta = Boolean(sesionEnCurso && !esDiaEnCurso);
                        const esDiaRealizado =
                          !esDiaEnCurso && estadoDiaInfo?.estado === 'REALIZADO';
                        const cantidadPrevias = estadoDiaInfo?.cantidadFinalizadas ?? 0;
                        const cantCalentamiento = dia.calentamiento?.length ?? 0;

                        return (
                          <tr key={dia.id} data-testid={`selector-dia-fila-${dia.orden}`}>
                            <td data-label="Día">
                              <strong>{dia.etiqueta}</strong>
                            </td>
                            <td data-label="Ejercicios">
                              <div className="alumno-dia-conteo">
                                <span>{dia.ocurrencias.length} ejercicio(s)</span>
                                {cantCalentamiento > 0 && (
                                  <span
                                    className="status-pill pill-warmup"
                                    data-testid={`selector-dia-calentamiento-${dia.orden}`}
                                  >
                                    + {cantCalentamiento} de calentamiento
                                  </span>
                                )}
                              </div>
                            </td>
                            <td data-label="Estado">
                              <div
                                className="alumno-dia-estado-wrap"
                                data-testid={`estado-dia-${dia.orden}`}
                              >
                                {cargandoEstadoDias ? (
                                  <span className="card-helper">Cargando...</span>
                                ) : errorEstadoDias ? (
                                  <span className="card-helper">No disponible</span>
                                ) : esDiaEnCurso ? (
                                  <>
                                    <span className="status-pill estado-dia-en-curso">
                                      ● En curso
                                    </span>
                                    {cantidadPrevias > 0 && (
                                      <span
                                        className="card-helper"
                                        style={{ fontSize: '0.76rem', margin: 0 }}
                                        data-testid={`estado-dia-previas-${dia.orden}`}
                                      >
                                        {cantidadPrevias} sesión(es) anterior(es)
                                      </span>
                                    )}
                                  </>
                                ) : esDiaRealizado ? (
                                  <>
                                    <span className="status-pill estado-dia-realizado">
                                      ✓ Realizado
                                    </span>
                                    {cantidadPrevias > 1 && (
                                      <span
                                        className="card-helper"
                                        style={{ fontSize: '0.76rem', margin: 0 }}
                                      >
                                        {cantidadPrevias} sesiones
                                      </span>
                                    )}
                                  </>
                                ) : estadoDiaInfo ? (
                                  <span className="status-pill estado-dia-sin-realizar">
                                    ○ Sin realizar
                                  </span>
                                ) : (
                                  <span className="card-helper">—</span>
                                )}
                              </div>
                            </td>
                            <td data-label="Acciones">
                              <div className="alumno-dia-acciones">
                                {planEsVigente && esDiaEnCurso && sesionEnCurso && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() =>
                                      setSesionActivaVista({
                                        sesion: sesionEnCurso,
                                        retomada: true,
                                      })
                                    }
                                    data-testid={`retomar-dia-${dia.orden}`}
                                  >
                                    Retomar entrenamiento
                                  </button>
                                )}
                                {planEsVigente &&
                                  !esDiaEnCurso &&
                                  esDiaRealizado &&
                                  estadoDiaInfo?.ultimaSesionFinalizadaId && (
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      onClick={() =>
                                        manejarAbrirSesionHistorial(
                                          estadoDiaInfo.ultimaSesionFinalizadaId!,
                                        )
                                      }
                                      data-testid={`ver-ultimo-resultado-dia-${dia.orden}`}
                                    >
                                      Ver último resultado
                                    </button>
                                  )}
                                {planEsVigente &&
                                  !esDiaEnCurso &&
                                  !hayOtraSesionAbierta &&
                                  esDiaRealizado && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      onClick={() =>
                                        manejarIniciarEntrenamiento(
                                          planDetalle.id,
                                          dia.id,
                                          esCircuito ? semanaSeleccionada : undefined,
                                        )
                                      }
                                      disabled={iniciandoDiaId === dia.id}
                                      data-testid={`iniciar-entrenamiento-dia-${dia.orden}`}
                                    >
                                      {iniciandoDiaId === dia.id
                                        ? 'Iniciando...'
                                        : 'Volver a entrenar'}
                                    </button>
                                  )}
                                {planEsVigente &&
                                  !esDiaEnCurso &&
                                  !hayOtraSesionAbierta &&
                                  !esDiaRealizado && (
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      onClick={() =>
                                        manejarIniciarEntrenamiento(
                                          planDetalle.id,
                                          dia.id,
                                          esCircuito ? semanaSeleccionada : undefined,
                                        )
                                      }
                                      disabled={iniciandoDiaId === dia.id}
                                      data-testid={`iniciar-entrenamiento-dia-${dia.orden}`}
                                    >
                                      {iniciandoDiaId === dia.id
                                        ? 'Iniciando...'
                                        : `Iniciar ${dia.etiqueta}`}
                                    </button>
                                  )}
                                {planEsVigente && hayOtraSesionAbierta && (
                                  <span
                                    className="card-helper alumno-dia-bloqueo-texto"
                                    data-testid={`bloqueo-otra-sesion-dia-${dia.orden}`}
                                  >
                                    Finalizá o cancelá la sesión abierta primero
                                  </span>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => abrirDiaAmpliado(dia)}
                                  data-testid={`ver-ejercicios-dia-${dia.orden}`}
                                >
                                  Ver ejercicios
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sesiones de entrenamiento cerca del selector de días (plan y semana seleccionados + acceso a historial completo) */}
              <div
                className="card list-card"
                data-testid="alumno-historial-sesiones-card"
              >
                <div className="list-header">
                  <div>
                    <h3 style={{ margin: 0 }}>
                      {mostrarTodasSesiones
                        ? `Todas mis sesiones de entrenamiento (${historialSesiones ? historialSesiones.totalItems : 0})`
                        : esCircuito
                          ? `Sesiones de este plan • Semana ${semanaSeleccionada} (${estadoDiasPlan?.sesiones?.length ?? 0})`
                          : `Sesiones de este plan (${estadoDiasPlan?.sesiones?.length ?? 0})`}
                    </h3>
                    <p className="card-helper" style={{ margin: '0.2rem 0 0 0' }}>
                      {mostrarTodasSesiones
                        ? 'Historial completo incluyendo versiones anteriores y otros planes.'
                        : `Plan ${planDetalle.nombre} (v${planDetalle.versionNumero ?? 1})${esCircuito ? ` • Semana ${semanaSeleccionada}` : ''}.`}
                    </p>
                  </div>
                  <div className="form-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setMostrarTodasSesiones((prev) => !prev)}
                      data-testid="ver-todas-mis-sesiones-btn"
                    >
                      {mostrarTodasSesiones
                        ? 'Ver solo este plan y semana'
                        : 'Ver todas mis sesiones'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        cargarMisSesiones(paginaSesiones);
                        cargarEstadoDiasPlan(
                          planDetalle.id,
                          esCircuito ? semanaSeleccionada : null,
                        );
                      }}
                      disabled={cargandoSesiones || cargandoEstadoDias}
                      data-testid="refresh-mis-sesiones-alumno"
                    >
                      Actualizar
                    </button>
                  </div>
                </div>

                {!mostrarTodasSesiones ? (
                  cargandoEstadoDias ? (
                    <p className="empty-state">Cargando sesiones...</p>
                  ) : errorEstadoDias ? (
                    <p className="empty-state">{errorEstadoDias}</p>
                  ) : !estadoDiasPlan || estadoDiasPlan.sesiones.length === 0 ? (
                    <p className="empty-state" data-testid="alumno-sesiones-empty">
                      Todavía no registraste sesiones para este plan
                      {esCircuito ? ` en la Semana ${semanaSeleccionada}` : ''}.
                    </p>
                  ) : (
                    <ul className="profesor-list" data-testid="alumno-sesiones-list">
                      {estadoDiasPlan.sesiones.map((s: VistaResumenSesionDto) => (
                        <li
                          key={s.id}
                          className={`profesor-item sesion-list-item ${
                            s.estado === 'FINALIZADA'
                              ? 'sesion-item-finalizada'
                              : s.estado === 'EN_CURSO'
                                ? 'sesion-item-en-curso'
                                : 'sesion-item-cancelada'
                          }`}
                          data-testid={`alumno-sesion-item-${s.id}`}
                        >
                          <div className="profesor-info">
                            <div className="profesor-title-row">
                              <span className="profesor-name">
                                {s.nombreDia}
                                {s.semanaSeleccionada ? ` • Semana ${s.semanaSeleccionada}` : ''} •{' '}
                                {s.nombrePlan} (v{s.versionPlan})
                              </span>
                              <span
                                className={`status-pill ${
                                  s.estado === 'FINALIZADA'
                                    ? 'pill-active'
                                    : s.estado === 'EN_CURSO'
                                      ? 'pill-info'
                                      : 'pill-inactive'
                                }`}
                              >
                                {formatearEstadoSesion(s.estado)}
                              </span>
                            </div>
                            <span className="profesor-email">
                              Iniciada: {new Date(s.iniciadaEn).toLocaleString('es-AR')}
                              {s.cerradaEn
                                ? ` • Cerrada: ${new Date(s.cerradaEn).toLocaleString('es-AR')}`
                                : ''}{' '}
                              • {s.cantidadEjercicios} ejercicio(s)
                              {s.estado === 'FINALIZADA'
                                ? ` • Semáforo: 🟢 ${s.resumenSemaforo.verdes} / 🟡 ${s.resumenSemaforo.amarillos} / 🔴 ${s.resumenSemaforo.rojos}`
                                : ''}
                            </span>
                          </div>
                          <div className="profesor-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => manejarAbrirSesionHistorial(s.id)}
                              data-testid={`alumno-ver-sesion-${s.id}`}
                            >
                              {s.estado === 'EN_CURSO'
                                ? 'Retomar sesión'
                                : 'Ver semáforo y detalle'}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )
                ) : !historialSesiones || historialSesiones.items.length === 0 ? (
                  <p className="empty-state" data-testid="alumno-sesiones-empty">
                    Todavía no tenés sesiones de entrenamiento registradas.
                  </p>
                ) : (
                  <>
                    <ul className="profesor-list" data-testid="alumno-sesiones-list">
                      {historialSesiones.items.map((s: VistaResumenSesionDto) => (
                        <li
                          key={s.id}
                          className={`profesor-item sesion-list-item ${
                            s.estado === 'FINALIZADA'
                              ? 'sesion-item-finalizada'
                              : s.estado === 'EN_CURSO'
                                ? 'sesion-item-en-curso'
                                : 'sesion-item-cancelada'
                          }`}
                          data-testid={`alumno-sesion-item-${s.id}`}
                        >
                          <div className="profesor-info">
                            <div className="profesor-title-row">
                              <span className="profesor-name">
                                {s.nombreDia}
                                {s.semanaSeleccionada ? ` • Semana ${s.semanaSeleccionada}` : ''} •{' '}
                                {s.nombrePlan} (v{s.versionPlan})
                              </span>
                              <span
                                className={`status-pill ${
                                  s.estado === 'FINALIZADA'
                                    ? 'pill-active'
                                    : s.estado === 'EN_CURSO'
                                      ? 'pill-info'
                                      : 'pill-inactive'
                                }`}
                              >
                                {formatearEstadoSesion(s.estado)}
                              </span>
                            </div>
                            <span className="profesor-email">
                              Iniciada: {new Date(s.iniciadaEn).toLocaleString('es-AR')}
                              {s.cerradaEn
                                ? ` • Cerrada: ${new Date(s.cerradaEn).toLocaleString('es-AR')}`
                                : ''}{' '}
                              • {s.cantidadEjercicios} ejercicio(s)
                              {s.estado === 'FINALIZADA'
                                ? ` • Semáforo: 🟢 ${s.resumenSemaforo.verdes} / 🟡 ${s.resumenSemaforo.amarillos} / 🔴 ${s.resumenSemaforo.rojos}`
                                : ''}
                            </span>
                          </div>
                          <div className="profesor-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => manejarAbrirSesionHistorial(s.id)}
                              data-testid={`alumno-ver-sesion-${s.id}`}
                            >
                              {s.estado === 'EN_CURSO'
                                ? 'Retomar sesión'
                                : 'Ver semáforo y detalle'}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>

                    {historialSesiones.totalPaginas > 1 && (
                      <div
                        className="list-header"
                        style={{ marginTop: '1rem' }}
                        data-testid="alumno-sesiones-paginacion"
                      >
                        <span className="card-helper">
                          Página {historialSesiones.pagina} de {historialSesiones.totalPaginas}
                        </span>
                        <div className="form-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={historialSesiones.pagina <= 1 || cargandoSesiones}
                            onClick={() => cargarMisSesiones(historialSesiones.pagina - 1)}
                            data-testid="alumno-sesiones-pagina-anterior"
                          >
                            ← Anterior
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={
                              historialSesiones.pagina >= historialSesiones.totalPaginas ||
                              cargandoSesiones
                            }
                            onClick={() => cargarMisSesiones(historialSesiones.pagina + 1)}
                            data-testid="alumno-sesiones-pagina-siguiente"
                          >
                            Siguiente →
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="list-header">
                <h3>Estructura completa del plan ({planDetalle.dias.length} día(s))</h3>
                <span className="card-helper">
                  Hacé clic en un día para desplegar sus ejercicios o abrí su vista ampliada.
                </span>
              </div>

              <div className="form-stack plan-dias-accordion-list">
                {planDetalle.dias.map((dia) => {
                  const bloquesPresentes = (['E1', 'E2', 'E3'] as BloqueEstructura[]).filter((b) =>
                    dia.ocurrencias.some((oc) => (oc.bloque ?? 'E1') === b),
                  );
                  const estaAbierto = Boolean(diasExpandidos[dia.id]);
                  const cantCalentamiento = dia.calentamiento?.length ?? 0;

                  return (
                    <div
                      key={dia.id}
                      className={`card plan-dia-accordion-card ${estaAbierto ? 'is-open' : ''}`}
                      data-testid={`alumno-card-dia-${dia.orden}`}
                    >
                      <div className="plan-dia-accordion-header">
                        <button
                          type="button"
                          className="plan-dia-accordion-trigger"
                          onClick={() => alternarDiaAcordeon(dia.id)}
                          aria-expanded={estaAbierto}
                          aria-controls={`dia-acordeon-panel-${dia.id}`}
                          data-testid={`toggle-acordeon-dia-${dia.orden}`}
                        >
                          <span className="plan-dia-accordion-chevron-wrap" aria-hidden="true">
                            <svg
                              className="plan-dia-accordion-chevron"
                              viewBox="0 0 20 20"
                              width="18"
                              height="18"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              focusable="false"
                            >
                              <polyline points="6 8 10 12 14 8" />
                            </svg>
                          </span>
                          <span className="plan-dia-accordion-title-group">
                            <span className="plan-dia-accordion-title-row">
                              <h4>{dia.etiqueta}</h4>
                              <span className="status-pill pill-info">
                                {dia.ocurrencias.length} ejercicio(s)
                              </span>
                              {cantCalentamiento > 0 && (
                                <span className="status-pill pill-warmup">
                                  + {cantCalentamiento} calentamiento
                                </span>
                              )}
                            </span>
                            <span className="card-helper plan-dia-accordion-hint">
                              {estaAbierto
                                ? 'Hacé clic para contraer el detalle'
                                : 'Hacé clic para ver los ejercicios del día'}
                            </span>
                          </span>
                        </button>
                        <div className="plan-dia-accordion-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              abrirDiaAmpliado(dia);
                            }}
                            data-testid={`abrir-dia-ampliado-${dia.orden}`}
                          >
                            Abrir {dia.etiqueta}
                          </button>
                        </div>
                      </div>

                      {estaAbierto && (
                        <div
                          id={`dia-acordeon-panel-${dia.id}`}
                          className="plan-dia-accordion-body"
                          data-testid={`contenido-acordeon-dia-${dia.orden}`}
                        >
                          {/* Sección opcional de Calentamiento antes de los ejercicios principales */}
                          {cantCalentamiento > 0 && (
                            <div
                              className="plan-warmup-box"
                              data-testid={`alumno-calentamiento-dia-${dia.orden}`}
                            >
                              <div className="plan-warmup-header" style={{ marginBottom: '0.45rem' }}>
                                <strong style={{ color: '#92400e', fontSize: '0.92rem' }}>
                                  Calentamiento ({dia.calentamiento!.length})
                                </strong>
                                <span style={{ fontSize: '0.78rem', color: '#b45309' }}>
                                  Fijo para todas las semanas • Referencia previa a los bloques
                                </span>
                              </div>
                              <ul className="profesor-list" style={{ gap: '0.45rem' }}>
                                {dia.calentamiento!.map((cal) => (
                                  <li
                                    key={cal.id}
                                    className="profesor-item"
                                    style={{
                                      padding: '0.55rem 0.75rem',
                                      background: '#ffffff',
                                      borderColor: '#fde68a',
                                    }}
                                    data-testid={`alumno-calentamiento-item-${dia.orden}-${cal.orden}`}
                                  >
                                    <div className="profesor-info">
                                      <div className="profesor-title-row">
                                        <span className="profesor-name" style={{ fontSize: '0.9rem' }}>
                                          {cal.orden}. {cal.nombreEjercicio}
                                        </span>
                                        <span className="status-pill pill-info">
                                          {cal.grupoMuscular}
                                        </span>
                                      </div>
                                      <span className="profesor-email" style={{ color: '#334155' }}>
                                        {cal.cantidadSeries} serie(s) ×{' '}
                                        {cal.modalidad === 'REPETICIONES'
                                          ? `${cal.repeticionesPrescritas} reps`
                                          : `${cal.segundosPrescritos} seg`}
                                        {cal.notaCalentamiento ? ` • ${cal.notaCalentamiento}` : ''}
                                      </span>
                                      {cal.indicaciones && (
                                        <span
                                          className="card-helper"
                                          style={{ fontSize: '0.78rem', marginTop: '0.15rem' }}
                                        >
                                          Indicaciones: {cal.indicaciones}
                                        </span>
                                      )}
                                    </div>
                                    {cal.videoUrlExterna && (
                                      <a
                                        href={cal.videoUrlExterna}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-outline btn-sm"
                                      >
                                        Ver video ↗
                                      </a>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {esCircuito ? (
                            <div className="form-stack plan-dia-accordion-bloques">
                              {bloquesPresentes.map((bloque, bIdx) => {
                                const ocsBloque = dia.ocurrencias.filter(
                                  (oc) => (oc.bloque ?? 'E1') === bloque,
                                );
                                const cfg = planDetalle.configuracionEstructuras?.find(
                                  (c) => c.estructura === bloque,
                                );
                                const presc = cfg?.semanas?.find(
                                  (p) => p.semana === semanaSeleccionada,
                                );
                                const esUltimoBloque = bIdx === bloquesPresentes.length - 1;

                                return (
                                  <div
                                    key={bloque}
                                    className="card plan-dia-accordion-bloque-card"
                                  >
                                    <div className="list-header" style={{ marginBottom: '0.5rem' }}>
                                      <div>
                                        <strong>
                                          Estructura {bloque} ({ocsBloque.length} ejercicio(s))
                                        </strong>
                                        <p className="card-helper" style={{ margin: 0 }}>
                                          Micropausa entre vueltas:{' '}
                                          {cfg ? `${cfg.micropausaSegundos} seg` : '0 seg'}
                                          {!esUltimoBloque && cfg
                                            ? ` • Macropausa: ${cfg.macropausaSegundos} seg`
                                            : ' • (Último bloque del día)'}
                                        </p>
                                      </div>
                                      {presc && (
                                        <span className="status-pill pill-info">
                                          Semana {semanaSeleccionada}: {presc.vueltas} vueltas
                                          {presc.repeticiones !== null
                                            ? ` × ${presc.repeticiones} reps`
                                            : ''}
                                          {presc.segundos !== null ? ` × ${presc.segundos} seg` : ''}
                                          {presc.rirObjetivo !== null
                                            ? ` • RIR obj: ${presc.rirObjetivo}`
                                            : ''}
                                        </span>
                                      )}
                                    </div>

                                    <ul className="profesor-list">
                                      {ocsBloque.map((oc) => (
                                        <li key={oc.id} className="profesor-item">
                                          <div className="profesor-info">
                                            <span className="profesor-name">
                                              #{oc.orden} • {oc.nombreEjercicio}
                                            </span>
                                            <span className="profesor-email">
                                              {oc.grupoMuscular} •{' '}
                                              {presc
                                                ? `${presc.vueltas} vueltas (series) × ${presc.repeticiones !== null ? `${presc.repeticiones} reps` : `${presc.segundos} seg`}`
                                                : `${oc.cantidadSeries} series`}{' '}
                                              {oc.admiteCarga && oc.cargaKg !== null
                                                ? ` • Carga objetivo: ${oc.cargaKg} kg (${formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)})`
                                                : oc.admiteCarga
                                                  ? ` • ${formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)} (sin carga fijada)`
                                                  : ' • Sin carga externa'}
                                            </span>
                                          </div>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <ul className="profesor-list">
                              {dia.ocurrencias.map((oc) => (
                                <li key={oc.id} className="profesor-item">
                                  <div className="profesor-info">
                                    <span className="profesor-name">
                                      #{oc.orden} • {oc.nombreEjercicio}
                                    </span>
                                    <span className="profesor-email">
                                      {oc.grupoMuscular} • {oc.cantidadSeries} series ×{' '}
                                      {oc.modalidad === 'REPETICIONES'
                                        ? `${oc.repeticionesPrescritas} reps`
                                        : `${oc.segundosPrescritos} seg`}{' '}
                                      • Descanso: {oc.descansoSegundos} seg
                                      {oc.admiteCarga && oc.cargaKg !== null
                                        ? ` • ${oc.cargaKg} kg (${formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)})`
                                        : ''}
                                    </span>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Vista ampliada de un día individual (MCA-06.2, MCA-06.3 y MCA-06.4) */
            <div
              className="form-stack"
              data-testid={`alumno-vista-dia-ampliado-${diaAmpliadoActual.orden}`}
            >
              <VolverButton
                etiqueta="Volver al plan completo"
                onClick={volverVistaCompletaPlan}
                testId="volver-plan-completo-button"
              />
              <div className="list-header">
                <div>
                  <div className="badge-system">Vista ampliada del día</div>
                  <h3>
                    {diaAmpliadoActual.etiqueta} ({diaAmpliadoActual.ocurrencias.length}{' '}
                    ejercicio(s))
                  </h3>
                </div>
                <div className="form-actions">
                  {planEsVigente && !sesionEnCurso && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() =>
                        manejarIniciarEntrenamiento(
                          planDetalle.id,
                          diaAmpliadoActual.id,
                          esCircuito ? semanaSeleccionada : undefined,
                        )
                      }
                      disabled={iniciandoDiaId === diaAmpliadoActual.id}
                      data-testid={`iniciar-entrenamiento-dia-ampliado-${diaAmpliadoActual.orden}`}
                    >
                      {iniciandoDiaId === diaAmpliadoActual.id
                        ? 'Iniciando...'
                        : `Iniciar ${diaAmpliadoActual.etiqueta}`}
                    </button>
                  )}
                  {planEsVigente &&
                    sesionEnCurso &&
                    sesionEnCurso.planId === planDetalle.id &&
                    sesionEnCurso.diaPlanId === diaAmpliadoActual.id && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          setSesionActivaVista({ sesion: sesionEnCurso, retomada: true })
                        }
                        data-testid={`retomar-dia-ampliado-${diaAmpliadoActual.orden}`}
                      >
                        Retomar entrenamiento
                      </button>
                    )}
                  {planEsVigente &&
                    sesionEnCurso &&
                    !(
                      sesionEnCurso.planId === planDetalle.id &&
                      sesionEnCurso.diaPlanId === diaAmpliadoActual.id
                    ) && (
                      <span className="card-helper">
                        Tenés una sesión abierta ({sesionEnCurso.nombreDia}). Finalizala o cancelala
                        primero para iniciar este día.
                      </span>
                    )}
                </div>
              </div>

              {/* Calentamiento en la vista ampliada del día */}
              {(diaAmpliadoActual.calentamiento?.length ?? 0) > 0 && (
                <div
                  className="plan-warmup-box"
                  data-testid={`alumno-calentamiento-ampliado-${diaAmpliadoActual.orden}`}
                >
                  <div className="plan-warmup-header">
                    <strong style={{ color: '#92400e', fontSize: '0.98rem' }}>
                      Calentamiento ({diaAmpliadoActual.calentamiento!.length} ejercicio(s))
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#b45309' }}>
                      Prescripción fija previa a los bloques principales
                    </span>
                  </div>
                  <div className="form-stack" style={{ gap: '0.55rem' }}>
                    {diaAmpliadoActual.calentamiento!.map((cal) => (
                      <div
                        key={cal.id}
                        className="profesor-item"
                        style={{
                          background: '#ffffff',
                          borderColor: '#fde68a',
                          padding: '0.65rem 0.85rem',
                        }}
                      >
                        <div className="profesor-info">
                          <div className="profesor-title-row">
                            <span className="profesor-name">
                              {cal.orden}. {cal.nombreEjercicio}
                            </span>
                            <span className="status-pill pill-info">{cal.grupoMuscular}</span>
                          </div>
                          <p
                            className="card-helper"
                            style={{ margin: '0.2rem 0 0 0', color: '#1e293b', fontWeight: 600 }}
                          >
                            {cal.cantidadSeries} serie(s) ×{' '}
                            {cal.modalidad === 'REPETICIONES'
                              ? `${cal.repeticionesPrescritas} repeticiones`
                              : `${cal.segundosPrescritos} segundos`}
                            {cal.notaCalentamiento ? ` • ${cal.notaCalentamiento}` : ''}
                          </p>
                          {cal.indicaciones && (
                            <p className="card-helper" style={{ margin: '0.2rem 0 0 0' }}>
                              <strong>Indicaciones:</strong> {cal.indicaciones}
                            </p>
                          )}
                        </div>
                        {cal.videoUrlExterna && (
                          <a
                            href={cal.videoUrlExterna}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline btn-sm"
                          >
                            Abrir video en YouTube ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {esCircuito ? (
                <div className="form-stack" style={{ gap: '1rem' }}>
                  {(['E1', 'E2', 'E3'] as BloqueEstructura[])
                    .filter((b) =>
                      diaAmpliadoActual.ocurrencias.some((oc) => (oc.bloque ?? 'E1') === b),
                    )
                    .map((bloque, bIdx, arrBloques) => {
                      const ocsBloque = diaAmpliadoActual.ocurrencias.filter(
                        (oc) => (oc.bloque ?? 'E1') === bloque,
                      );
                      const cfg = planDetalle.configuracionEstructuras?.find(
                        (c) => c.estructura === bloque,
                      );
                      const presc = cfg?.semanas?.find((p) => p.semana === semanaSeleccionada);
                      const esUltimoBloque = bIdx === arrBloques.length - 1;

                      return (
                        <div
                          key={bloque}
                          className="card form-stack"
                          style={{
                            background: '#f8fafc',
                            padding: '1rem',
                            border: '1px solid #cbd5e1',
                          }}
                        >
                          <div className="list-header">
                            <div>
                              <h4>
                                Estructura {bloque} ({ocsBloque.length} ejercicio(s))
                              </h4>
                              <p className="card-helper" style={{ margin: 0 }}>
                                Micropausa: {cfg ? `${cfg.micropausaSegundos} seg` : '0 seg'} entre
                                vueltas
                                {!esUltimoBloque && cfg
                                  ? ` • Macropausa: ${cfg.macropausaSegundos} seg al finalizar el bloque`
                                  : ' • Bloque final del día'}
                              </p>
                            </div>
                            {presc && (
                              <span className="status-pill pill-info">
                                Semana {semanaSeleccionada}: {presc.vueltas} vueltas
                                {presc.repeticiones !== null ? ` × ${presc.repeticiones} reps` : ''}
                                {presc.segundos !== null ? ` × ${presc.segundos} seg` : ''}
                                {presc.rirObjetivo !== null
                                  ? ` • RIR obj: ${presc.rirObjetivo}`
                                  : ''}
                              </span>
                            )}
                          </div>

                          <ul className="profesor-list">
                            {ocsBloque.map((oc) => {
                              const detalleAbierto = ocurrenciaDetalleAbiertaId === oc.id;
                              const reproduciendoVideo = ocurrenciaVideoReproduciendoId === oc.id;

                              return (
                                <li
                                  key={oc.id}
                                  className="profesor-item"
                                  style={{
                                    flexDirection: 'column',
                                    alignItems: 'stretch',
                                    gap: '0.75rem',
                                  }}
                                  data-testid={`alumno-ocurrencia-dia-${diaAmpliadoActual.orden}-${oc.orden}`}
                                >
                                  <div className="list-header">
                                    <div>
                                      <div className="profesor-title-row">
                                        <span className="profesor-name">
                                          #{oc.orden} • {oc.nombreEjercicio}
                                        </span>
                                        <span className="status-pill pill-info">
                                          {oc.grupoMuscular}
                                        </span>
                                        <span className="status-pill pill-secondary">
                                          Bloque {bloque}
                                        </span>
                                      </div>
                                      <p className="card-helper" style={{ marginTop: '0.25rem' }}>
                                        <strong>Prescripción (Semana {semanaSeleccionada}):</strong>{' '}
                                        {presc
                                          ? `${presc.vueltas} vueltas × ${
                                              oc.modalidad === 'REPETICIONES'
                                                ? `${presc.repeticiones} reps`
                                                : `${presc.segundos} seg`
                                            }`
                                          : `${oc.cantidadSeries} series`}{' '}
                                        {presc &&
                                        presc.rirObjetivo !== null &&
                                        oc.modalidad === 'REPETICIONES'
                                          ? ` • RIR objetivo: ${presc.rirObjetivo}`
                                          : ''}
                                        {oc.admiteCarga
                                          ? oc.cargaKg !== null
                                            ? ` • Carga objetivo: ${oc.cargaKg} kg (${formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)})`
                                            : ` • ${formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)} (sin carga objetivo fijada)`
                                          : ' • Sin carga externa'}
                                      </p>
                                    </div>

                                    <div className="form-actions">
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => alternarDetalleOcurrencia(oc)}
                                        data-testid={`alumno-abrir-ejercicio-${diaAmpliadoActual.orden}-${oc.orden}`}
                                      >
                                        {detalleAbierto
                                          ? 'Ocultar detalle'
                                          : 'Consultar ejercicio y video'}
                                      </button>
                                    </div>
                                  </div>

                                  {detalleAbierto && (
                                    <div
                                      className="alumno-detalle-ejercicio-box form-stack"
                                      data-testid={`alumno-detalle-ejercicio-${diaAmpliadoActual.orden}-${oc.orden}`}
                                    >
                                      <div className="account-summary">
                                        <div className="summary-row">
                                          <span className="summary-label">
                                            Estructura / Bloque:
                                          </span>
                                          <span className="summary-value">Bloque {bloque}</span>
                                        </div>
                                        <div className="summary-row">
                                          <span className="summary-label">Modalidad:</span>
                                          <span className="summary-value">{oc.modalidad}</span>
                                        </div>
                                        <div className="summary-row">
                                          <span className="summary-label">
                                            Convención de carga:
                                          </span>
                                          <span className="summary-value">
                                            {formatearConvencionCarga(
                                              oc.admiteCarga,
                                              oc.convencionCarga,
                                            )}
                                          </span>
                                        </div>
                                        <div className="summary-row">
                                          <span className="summary-label">
                                            Indicaciones del ejercicio:
                                          </span>
                                          <span
                                            className="summary-value"
                                            data-testid={`alumno-indicaciones-ejercicio-${diaAmpliadoActual.orden}-${oc.orden}`}
                                          >
                                            {oc.indicaciones ||
                                              'Sin indicaciones adicionales registradas.'}
                                          </span>
                                        </div>
                                      </div>

                                      {oc.videoUrlEmbed ? (
                                        <div>
                                          <div className="form-actions">
                                            <button
                                              type="button"
                                              className="btn btn-primary btn-sm"
                                              onClick={() =>
                                                setOcurrenciaVideoReproduciendoId(
                                                  reproduciendoVideo ? null : oc.id,
                                                )
                                              }
                                              data-testid={`alumno-reproducir-video-${diaAmpliadoActual.orden}-${oc.orden}`}
                                            >
                                              {reproduciendoVideo
                                                ? 'Cerrar reproductor de video'
                                                : 'Reproducir video demostrativo'}
                                            </button>
                                            {oc.videoUrlExterna && (
                                              <a
                                                href={oc.videoUrlExterna}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-outline btn-sm"
                                                data-testid={`alumno-link-externo-video-${diaAmpliadoActual.orden}-${oc.orden}`}
                                              >
                                                Abrir en YouTube ↗
                                              </a>
                                            )}
                                          </div>

                                          {reproduciendoVideo && (
                                            <div
                                              className="video-embed-container modal-video-wrapper"
                                              data-testid={`alumno-iframe-video-${diaAmpliadoActual.orden}-${oc.orden}`}
                                            >
                                              <iframe
                                                title={`Video demostrativo de ${oc.nombreEjercicio}`}
                                                src={oc.videoUrlEmbed}
                                                className="video-embed-iframe"
                                                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                              />
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <p className="card-helper">
                                          Este ejercicio no tiene video demostrativo asociado.
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <ul className="profesor-list">
                  {diaAmpliadoActual.ocurrencias.map((oc) => {
                    const detalleAbierto = ocurrenciaDetalleAbiertaId === oc.id;
                    const reproduciendoVideo = ocurrenciaVideoReproduciendoId === oc.id;

                    return (
                      <li
                        key={oc.id}
                        className="profesor-item"
                        style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.75rem' }}
                        data-testid={`alumno-ocurrencia-dia-${diaAmpliadoActual.orden}-${oc.orden}`}
                      >
                        <div className="list-header">
                          <div>
                            <div className="profesor-title-row">
                              <span className="profesor-name">
                                #{oc.orden} • {oc.nombreEjercicio}
                              </span>
                              <span className="status-pill pill-info">{oc.grupoMuscular}</span>
                            </div>
                            <p className="card-helper" style={{ marginTop: '0.25rem' }}>
                              <strong>Prescripción:</strong> {oc.cantidadSeries} series ×{' '}
                              {oc.modalidad === 'REPETICIONES'
                                ? `${oc.repeticionesPrescritas} repeticiones`
                                : `${oc.segundosPrescritos} segundos`}{' '}
                              • Descanso: {oc.descansoSegundos} seg
                              {oc.admiteCarga
                                ? oc.cargaKg !== null
                                  ? ` • Carga objetivo: ${oc.cargaKg} kg (${formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)})`
                                  : ` • ${formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)} (sin carga objetivo fijada)`
                                : ' • Sin carga externa'}
                            </p>
                          </div>

                          <div className="form-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => alternarDetalleOcurrencia(oc)}
                              data-testid={`alumno-abrir-ejercicio-${diaAmpliadoActual.orden}-${oc.orden}`}
                            >
                              {detalleAbierto ? 'Ocultar detalle' : 'Consultar ejercicio y video'}
                            </button>
                          </div>
                        </div>

                        {detalleAbierto && (
                          <div
                            className="card form-stack"
                            style={{ background: '#f8fafc' }}
                            data-testid={`alumno-detalle-ejercicio-${diaAmpliadoActual.orden}-${oc.orden}`}
                          >
                            <div className="account-summary">
                              <div className="summary-row">
                                <span className="summary-label">Modalidad:</span>
                                <span className="summary-value">{oc.modalidad}</span>
                              </div>
                              <div className="summary-row">
                                <span className="summary-label">Convención de carga:</span>
                                <span className="summary-value">
                                  {formatearConvencionCarga(oc.admiteCarga, oc.convencionCarga)}
                                </span>
                              </div>
                              <div className="summary-row">
                                <span className="summary-label">Indicaciones del ejercicio:</span>
                                <span
                                  className="summary-value"
                                  data-testid={`alumno-indicaciones-ejercicio-${diaAmpliadoActual.orden}-${oc.orden}`}
                                >
                                  {oc.indicaciones || 'Sin indicaciones adicionales registradas.'}
                                </span>
                              </div>
                            </div>

                            {oc.videoUrlEmbed ? (
                              <div>
                                <div className="form-actions">
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() =>
                                      setOcurrenciaVideoReproduciendoId(
                                        reproduciendoVideo ? null : oc.id,
                                      )
                                    }
                                    data-testid={`alumno-reproducir-video-${diaAmpliadoActual.orden}-${oc.orden}`}
                                  >
                                    {reproduciendoVideo
                                      ? 'Cerrar reproductor de video'
                                      : 'Reproducir video demostrativo'}
                                  </button>
                                  {oc.videoUrlExterna && (
                                    <a
                                      href={oc.videoUrlExterna}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn btn-outline btn-sm"
                                      data-testid={`alumno-link-externo-video-${diaAmpliadoActual.orden}-${oc.orden}`}
                                    >
                                      Abrir en YouTube ↗
                                    </a>
                                  )}
                                </div>

                                {reproduciendoVideo && (
                                  <div
                                    className="video-embed-container modal-video-wrapper"
                                    data-testid={`alumno-iframe-video-${diaAmpliadoActual.orden}-${oc.orden}`}
                                  >
                                    <iframe
                                      title={`Video demostrativo de ${oc.nombreEjercicio}`}
                                      src={oc.videoUrlEmbed}
                                      className="video-embed-iframe"
                                      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                                      allowFullScreen
                                    />
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="card-helper">
                                Este ejercicio no tiene video demostrativo asociado.
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Historial paginado de sesiones cuando no hay un plan abierto (o se está en vista ampliada) */}
      {(!planDetalle || Boolean(diaAmpliadoActual)) && (
        <div className="card list-card" data-testid="alumno-historial-sesiones-card">
        <div className="list-header">
          <h2>
            Mis sesiones de entrenamiento ({historialSesiones ? historialSesiones.totalItems : 0})
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => cargarMisSesiones(paginaSesiones)}
            disabled={cargandoSesiones}
            data-testid="refresh-mis-sesiones-alumno"
          >
            Actualizar sesiones
          </button>
        </div>

        {!historialSesiones || historialSesiones.items.length === 0 ? (
          <p className="empty-state" data-testid="alumno-sesiones-empty">
            Todavía no tenés sesiones de entrenamiento registradas.
          </p>
        ) : (
          <>
            <ul className="profesor-list" data-testid="alumno-sesiones-list">
              {historialSesiones.items.map((s: VistaResumenSesionDto) => (
                <li key={s.id} className="profesor-item" data-testid={`alumno-sesion-item-${s.id}`}>
                  <div className="profesor-info">
                    <div className="profesor-title-row">
                      <span className="profesor-name">
                        {s.nombreDia} • {s.nombrePlan} (v{s.versionPlan})
                      </span>
                      <span
                        className={`status-pill ${
                          s.estado === 'FINALIZADA'
                            ? 'pill-active'
                            : s.estado === 'EN_CURSO'
                              ? 'pill-info'
                              : 'pill-inactive'
                        }`}
                      >
                        {formatearEstadoSesion(s.estado)}
                      </span>
                    </div>
                    <span className="profesor-email">
                      Iniciada: {new Date(s.iniciadaEn).toLocaleString('es-AR')}
                      {s.cerradaEn
                        ? ` • Cerrada: ${new Date(s.cerradaEn).toLocaleString('es-AR')}`
                        : ''}{' '}
                      • {s.cantidadEjercicios} ejercicio(s)
                      {s.estado === 'FINALIZADA'
                        ? ` • Semáforo: 🟢 ${s.resumenSemaforo.verdes} / 🟡 ${s.resumenSemaforo.amarillos} / 🔴 ${s.resumenSemaforo.rojos}`
                        : ''}
                    </span>
                  </div>
                  <div className="profesor-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => manejarAbrirSesionHistorial(s.id)}
                      data-testid={`alumno-ver-sesion-${s.id}`}
                    >
                      {s.estado === 'EN_CURSO' ? 'Retomar sesión' : 'Ver semáforo y detalle'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {historialSesiones.totalPaginas > 1 && (
              <div
                className="list-header"
                style={{ marginTop: '1rem' }}
                data-testid="alumno-sesiones-paginacion"
              >
                <span className="card-helper">
                  Página {historialSesiones.pagina} de {historialSesiones.totalPaginas}
                </span>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={historialSesiones.pagina <= 1 || cargandoSesiones}
                    onClick={() => cargarMisSesiones(historialSesiones.pagina - 1)}
                    data-testid="alumno-sesiones-pagina-anterior"
                  >
                    ← Anterior
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={
                      historialSesiones.pagina >= historialSesiones.totalPaginas || cargandoSesiones
                    }
                    onClick={() => cargarMisSesiones(historialSesiones.pagina + 1)}
                    data-testid="alumno-sesiones-pagina-siguiente"
                  >
                    Siguiente →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      )}
    </section>
  );
};
