import React, { useState, useEffect, useCallback } from 'react';
import {
  AlumnoPropioDto,
  apiIdentidad,
  BloqueEstructura,
  ColorSemaforo,
  ConvencionCarga,
  ErrorApi,
  PaginaHistorialSesionesDto,
  PercepcionEsfuerzo,
  ResultadoSeguimientoPlanProfesorDto,
  VistaDetalleSesionDto,
  VistaEjercicioEnSesionDto,
  VistaResumenPlanDto,
  VistaResumenSesionDto,
} from '../services/api';
import { EncuestaWellnessResumen } from './EncuestaWellnessCard';
import { VolverButton } from './VolverButton';

interface ProfesorSesionesAlumnoSectionProps {
  alumno: AlumnoPropioDto;
  planInicialId?: string | null;
  etiquetaVolver?: string;
  onVolverAlumnos: () => void;
  onModificarPlan?: (planId: string) => void;
  onSesionExpirada: (mensaje: string) => void;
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

function formatearPercepcion(percepcion: PercepcionEsfuerzo | null): string {
  switch (percepcion) {
    case 'FACIL':
      return 'Fácil';
    case 'ADECUADA':
      return 'Adecuada';
    case 'DIFICIL':
      return 'Difícil';
    case 'NO_COMPLETADO':
      return 'No completado';
    default:
      return 'Sin registro';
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

function estilosBadgeSemaforo(color: ColorSemaforo | null): React.CSSProperties {
  if (color === 'VERDE') {
    return {
      backgroundColor: '#dcfce7',
      color: '#166534',
      border: '1px solid #86efac',
      fontWeight: 700,
    };
  }
  if (color === 'AMARILLO') {
    return {
      backgroundColor: '#fef9c3',
      color: '#854d0e',
      border: '1px solid #fde047',
      fontWeight: 700,
    };
  }
  if (color === 'ROJO') {
    return {
      backgroundColor: '#fee2e2',
      color: '#991b1b',
      border: '1px solid #fca5a5',
      fontWeight: 700,
    };
  }
  return {
    backgroundColor: '#f1f5f9',
    color: '#334155',
    border: '1px solid #cbd5e1',
    fontWeight: 600,
  };
}

function iconoSemaforo(color: ColorSemaforo | null): string {
  if (color === 'VERDE') return '🟢';
  if (color === 'AMARILLO') return '🟡';
  if (color === 'ROJO') return '🔴';
  return '⚪';
}

function estilosCardEjercicioProfesor(
  percepcion: PercepcionEsfuerzo | null,
): React.CSSProperties | undefined {
  if (percepcion === 'NO_COMPLETADO') {
    return {
      border: '2px solid #ef4444',
      background: '#fef2f2',
    };
  }
  if (percepcion === 'DIFICIL') {
    return {
      border: '2px solid #f59e0b',
      background: '#fffbeb',
    };
  }
  return undefined;
}

export const ProfesorSesionesAlumnoSection: React.FC<ProfesorSesionesAlumnoSectionProps> = ({
  alumno,
  planInicialId = null,
  etiquetaVolver = 'Volver a mis alumnos',
  onVolverAlumnos,
  onModificarPlan,
  onSesionExpirada,
}) => {
  // Planes publicados del alumno para selector de plan y versión
  const [planesPublicados, setPlanesPublicados] = useState<VistaResumenPlanDto[]>([]);
  const [cargandoPlanes, setCargandoPlanes] = useState(false);
  const [planSeleccionadoId, setPlanSeleccionadoId] = useState<string>(planInicialId ?? '');
  const [semanaSeleccionada, setSemanaSeleccionada] = useState<number>(1);
  const [diaFiltroId, setDiaFiltroId] = useState<string | null>(null);
  const [verHistorialCompleto, setVerHistorialCompleto] = useState(false);

  // Seguimiento derivado por plan/versión y semana
  const [seguimientoPlan, setSeguimientoPlan] =
    useState<ResultadoSeguimientoPlanProfesorDto | null>(null);
  const [cargandoSeguimiento, setCargandoSeguimiento] = useState(false);
  const [errorSeguimiento, setErrorSeguimiento] = useState<string | null>(null);

  // Historial completo paginado del alumno
  const [listado, setListado] = useState<PaginaHistorialSesionesDto | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargandoListado, setCargandoListado] = useState(false);
  const [errorSesiones, setErrorSesiones] = useState<string | null>(null);

  // Detalle de la sesión seleccionada
  const [sesionDetalle, setSesionDetalle] = useState<VistaDetalleSesionDto | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  const cargarPlanesPublicados = useCallback(async () => {
    setCargandoPlanes(true);
    try {
      const res = await apiIdentidad.listarPlanesAlumno(alumno.id);
      const publicados = (res.planes ?? []).filter((p) => p.estado === 'PUBLICADO');
      setPlanesPublicados(publicados);
      setPlanSeleccionadoId((prev) => {
        if (prev && publicados.some((p) => p.id === prev)) {
          return prev;
        }
        if (planInicialId && publicados.some((p) => p.id === planInicialId)) {
          return planInicialId;
        }
        const vigente = publicados.find(
          (p) =>
            p.condicionVigencia === 'VIGENTE' && !p.esVersionAnterior && !p.reemplazadoPorPlanId,
        );
        return vigente?.id ?? publicados[0]?.id ?? '';
      });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorSeguimiento(
        err instanceof Error ? err.message : 'No se pudieron cargar los planes del alumno.',
      );
    } finally {
      setCargandoPlanes(false);
    }
  }, [alumno.id, planInicialId, onSesionExpirada]);

  const cargarSesiones = useCallback(
    async (pagina: number) => {
      setCargandoListado(true);
      setErrorSesiones(null);
      try {
        const res = await apiIdentidad.listarSesionesAlumnoProfesor(alumno.id, pagina);
        setListado(res);
        setPaginaActual(res.pagina);
      } catch (err) {
        if (err instanceof ErrorApi && err.status === 401) {
          onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
          return;
        }
        setErrorSesiones(
          err instanceof Error
            ? err.message
            : 'No se pudo consultar el historial de sesiones del alumno.',
        );
      } finally {
        setCargandoListado(false);
      }
    },
    [alumno.id, onSesionExpirada],
  );

  const planSeleccionado =
    planesPublicados.find((p) => p.id === planSeleccionadoId) ?? null;
  const esPlanCircuito = planSeleccionado?.modalidad === 'CIRCUITO_SEMANAL';

  const cargarSeguimientoPlan = useCallback(
    async (planId: string, semana: number | null) => {
      if (!planId || typeof apiIdentidad.obtenerSeguimientoPlanProfesor !== 'function') {
        setSeguimientoPlan(null);
        return;
      }
      setCargandoSeguimiento(true);
      setErrorSeguimiento(null);
      try {
        const res = await apiIdentidad.obtenerSeguimientoPlanProfesor(alumno.id, planId, semana);
        if (res && Array.isArray(res.dias) && Array.isArray(res.sesiones)) {
          setSeguimientoPlan(res);
        } else {
          setSeguimientoPlan(null);
        }
      } catch (err) {
        if (err instanceof ErrorApi && err.status === 401) {
          onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
          return;
        }
        setSeguimientoPlan(null);
        setErrorSeguimiento(
          err instanceof Error
            ? err.message
            : 'No se pudo consultar el seguimiento del plan seleccionado.',
        );
      } finally {
        setCargandoSeguimiento(false);
      }
    },
    [alumno.id, onSesionExpirada],
  );

  useEffect(() => {
    cargarPlanesPublicados();
    cargarSesiones(1);
  }, [cargarPlanesPublicados, cargarSesiones]);

  useEffect(() => {
    if (!planSeleccionado) {
      setSeguimientoPlan(null);
      return;
    }
    const maxSem = planSeleccionado.semanas ?? 4;
    const semValida = semanaSeleccionada > maxSem ? 1 : semanaSeleccionada;
    if (semValida !== semanaSeleccionada) {
      setSemanaSeleccionada(semValida);
      return;
    }
    const semanaParam = planSeleccionado.modalidad === 'CIRCUITO_SEMANAL' ? semValida : null;
    cargarSeguimientoPlan(planSeleccionado.id, semanaParam);
  }, [planSeleccionado, semanaSeleccionada, cargarSeguimientoPlan]);

  const abrirDetalleSesion = async (sesionId: string) => {
    setCargandoDetalle(true);
    setErrorSesiones(null);
    try {
      const detalle = await apiIdentidad.obtenerSesionProfesor(sesionId);
      setSesionDetalle(detalle);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorSesiones(
        err instanceof Error ? err.message : 'No se pudo cargar el detalle de la sesión.',
      );
    } finally {
      setCargandoDetalle(false);
    }
  };

  const refrescarTodo = () => {
    cargarPlanesPublicados();
    cargarSesiones(paginaActual);
    if (planSeleccionado) {
      cargarSeguimientoPlan(
        planSeleccionado.id,
        planSeleccionado.modalidad === 'CIRCUITO_SEMANAL' ? semanaSeleccionada : null,
      );
    }
  };

  const sesionesContextoFiltradas: VistaResumenSesionDto[] = (() => {
    const base = seguimientoPlan?.sesiones ?? [];
    if (!diaFiltroId) return base;
    return base.filter((s) => s.diaPlanId === diaFiltroId);
  })();

  const diaFiltroEtiqueta =
    diaFiltroId && seguimientoPlan
      ? (seguimientoPlan.dias.find((d) => d.diaPlanId === diaFiltroId)?.etiqueta ?? null)
      : null;

  const puedeModificarPlanSeleccionado = Boolean(
    onModificarPlan &&
      planSeleccionado &&
      !planSeleccionado.esVersionAnterior &&
      !planSeleccionado.reemplazadoPorPlanId &&
      planSeleccionado.condicionVigencia !== 'VENCIDO',
  );

  const renderTarjetaEjercicio = (ej: VistaEjercicioEnSesionDto) => {
    const requiereRevision = ej.percepcion === 'DIFICIL' || ej.percepcion === 'NO_COMPLETADO';
    return (
      <div
        key={ej.id}
        className="card form-stack"
        style={estilosCardEjercicioProfesor(ej.percepcion)}
        data-testid={`profesor-sesion-ejercicio-${ej.orden}`}
      >
        <div className="list-header sesion-ej-header">
          <div className="sesion-ej-main">
            <div className="profesor-title-row">
              <span className="profesor-name">
                #{ej.orden} • {ej.nombreEjercicio}
              </span>
              <span className="status-pill pill-info">{ej.grupoMuscular}</span>
              {ej.bloque && (
                <span className="status-pill pill-secondary">Estructura {ej.bloque}</span>
              )}
              {ej.rirObjetivo !== null && (
                <span className="status-pill pill-info">RIR objetivo: {ej.rirObjetivo}</span>
              )}
              {requiereRevision && (
                <span
                  className={`status-pill ${ej.percepcion === 'NO_COMPLETADO' ? 'pill-alerta-roja' : 'pill-alerta-amarilla'}`}
                  data-testid={`profesor-destacar-ejercicio-${ej.orden}`}
                >
                  {ej.percepcion === 'NO_COMPLETADO'
                    ? '⚠ No completado'
                    : '⚠ Percibido como difícil'}
                </span>
              )}
            </div>
            <p className="card-helper sesion-ej-meta">
              <strong>Prescripción:</strong> {ej.cantidadSeries}{' '}
              {sesionDetalle?.modalidad === 'CIRCUITO_SEMANAL' ? 'vueltas' : 'series'} ×{' '}
              {ej.modalidad === 'REPETICIONES'
                ? `${ej.repeticionesPrescritas} repeticiones`
                : `${ej.segundosPrescritos} segundos`}{' '}
              • <strong>Carga objetivo:</strong>{' '}
              {ej.admiteCarga
                ? ej.cargaPrescritaKg !== null
                  ? `${ej.cargaPrescritaTexto} (${formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)})`
                  : `Sin definir (${formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)})`
                : 'Sin carga externa'}
            </p>
            <p className="card-helper sesion-ej-meta-sm">
              <strong>Valoración final registrada:</strong> {formatearPercepcion(ej.percepcion)}
            </p>
          </div>
          {sesionDetalle?.estado === 'EN_CURSO' ? (
            <span className="status-pill sesion-semaforo-pill" style={estilosBadgeSemaforo(null)}>
              ⚪ Pendiente de cierre
            </span>
          ) : (
            <span
              className="status-pill sesion-semaforo-pill"
              style={estilosBadgeSemaforo(ej.semaforo.color)}
              data-testid={`profesor-semaforo-badge-ej-${ej.orden}`}
            >
              {iconoSemaforo(ej.semaforo.color)} Semáforo: {ej.semaforo.texto}
            </span>
          )}
        </div>
        {sesionDetalle?.estado !== 'EN_CURSO' && ej.semaforo.explicacion && (
          <p
            className="sesion-semaforo-explicacion"
            data-testid={`profesor-semaforo-explicacion-ej-${ej.orden}`}
          >
            <strong>Semáforo de rendimiento:</strong> {ej.semaforo.explicacion}
          </p>
        )}
      </div>
    );
  };

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-sesiones-alumno-profesor"
      data-testid="profesor-sesiones-alumno-section"
    >
      <div className="section-header">
        <VolverButton
          etiqueta={etiquetaVolver}
          onClick={onVolverAlumnos}
          testId="volver-alumnos-desde-sesiones-btn"
        />
        <div className="list-header">
          <div>
            <div className="badge-system">Seguimiento del Alumno • {alumno.nombre}</div>
            <h1 id="titulo-sesiones-alumno-profesor">Seguimiento de {alumno.nombre}</h1>
            <p className="subtitle">
              Correo: <strong>{alumno.correo}</strong> • Estado:{' '}
              <span
                className={`status-pill ${alumno.estado === 'ACTIVA' ? 'pill-active' : 'pill-inactive'}`}
              >
                {alumno.estado}
              </span>
            </p>
          </div>
          <div className="form-actions">
            {puedeModificarPlanSeleccionado && planSeleccionado && onModificarPlan && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onModificarPlan(planSeleccionado.id)}
                data-testid="seguimiento-modificar-plan-btn"
              >
                Modificar plan
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={refrescarTodo}
              disabled={cargandoListado || cargandoSeguimiento || cargandoPlanes}
              data-testid="refresh-sesiones-profesor"
            >
              Actualizar
            </button>
          </div>
        </div>
      </div>

      {errorSesiones && (
        <div className="alert alert-error" role="alert" data-testid="profesor-sesiones-error">
          {errorSesiones}
        </div>
      )}

      {/* Detalle de sesión abierta (oculta la tabla larga mientras se inspecciona una sesión; conserva filtros al volver) */}
      {cargandoDetalle && <p className="empty-state">Cargando detalle de la sesión...</p>}

      {sesionDetalle && !cargandoDetalle ? (
        <div className="card form-stack" data-testid="profesor-sesion-detalle">
          <div className="list-header">
            <div>
              <VolverButton
                etiqueta="Volver al resumen y listado"
                onClick={() => setSesionDetalle(null)}
                testId="profesor-volver-listado-sesiones-btn"
              />
              <div className="badge-system detail-section-badge">
                Detalle de Sesión • {sesionDetalle.nombrePlan} (v{sesionDetalle.versionPlan})
                {sesionDetalle.modalidad === 'CIRCUITO_SEMANAL' && sesionDetalle.semanaSeleccionada
                  ? ` • Semana ${sesionDetalle.semanaSeleccionada}`
                  : ''}
              </div>
              <h2 data-testid="profesor-sesion-detalle-titulo">
                {sesionDetalle.nombreDia} — {formatearEstadoSesion(sesionDetalle.estado)}
              </h2>
              <p className="card-helper">
                Iniciada: {new Date(sesionDetalle.iniciadaEn).toLocaleString('es-AR')}
                {sesionDetalle.cerradaEn
                  ? ` • Cerrada: ${new Date(sesionDetalle.cerradaEn).toLocaleString('es-AR')}`
                  : ''}
              </p>
            </div>
            <span
              className={`status-pill ${
                sesionDetalle.estado === 'FINALIZADA'
                  ? 'pill-active'
                  : sesionDetalle.estado === 'EN_CURSO'
                    ? 'pill-info'
                    : 'pill-inactive'
              }`}
            >
              {formatearEstadoSesion(sesionDetalle.estado)}
            </span>
          </div>

          {/* A. Encuesta Wellness registrada */}
          {sesionDetalle.wellness ? (
            <EncuestaWellnessResumen
              wellness={sesionDetalle.wellness}
              titulo="A. Monitoreo Wellness del Alumno (Previo al Entrenamiento)"
              dataTestId="profesor-sesion-wellness"
            />
          ) : (
            <div
              className="wellness-empty-box"
              data-testid="profesor-sesion-wellness-sin-registro"
            >
              <strong>A. Encuesta Wellness del Alumno:</strong>{' '}
              <span className="card-helper">Sin registro para esta sesión.</span>
            </div>
          )}

          {/* B. Semáforo de rendimiento y valoración final */}
          {sesionDetalle.estado === 'EN_CURSO' && (
            <div
              className="alert alert-info"
              data-testid="profesor-sesion-en-curso-aviso"
            >
              <strong>Sesión en curso:</strong> esta sesión todavía no fue finalizada, por lo que no
              cuenta con un semáforo de rendimiento definitivo.
            </div>
          )}

          {sesionDetalle.estado === 'FINALIZADA' && (
            <div className="account-summary" data-testid="profesor-sesion-resumen-semaforo">
              <div className="summary-row">
                <span className="summary-label">B. Semáforo de rendimiento de la sesión:</span>
                <span className="summary-value">
                  🟢 Verde: {sesionDetalle.resumenSemaforo.verdes} • 🟡 Amarillo:{' '}
                  {sesionDetalle.resumenSemaforo.amarillos} • 🔴 Rojo:{' '}
                  {sesionDetalle.resumenSemaforo.rojos}
                </span>
              </div>
            </div>
          )}

          {sesionDetalle.estado === 'CANCELADA' && sesionDetalle.motivoCancelacion && (
            <div className="account-summary" data-testid="profesor-sesion-motivo-cancelacion">
              <div className="summary-row">
                <span className="summary-label">Motivo de cancelación informado:</span>
                <span className="summary-value">{sesionDetalle.motivoCancelacion}</span>
              </div>
            </div>
          )}

          {/* Calentamiento separado (sin exigir valoraciones) */}
          {(sesionDetalle.calentamiento?.length ?? 0) > 0 && (
            <div className="plan-warmup-box" data-testid="profesor-sesion-calentamiento">
              <strong className="plan-warmup-title">
                Calentamiento ({sesionDetalle.calentamiento!.length} ejercicio(s) — solo referencia)
              </strong>
              <ul className="profesor-list sesion-warmup-list">
                {sesionDetalle.calentamiento!.map((cal) => (
                  <li key={cal.id} className="profesor-item sesion-warmup-item">
                    <div className="profesor-info">
                      <span className="profesor-name">
                        {cal.orden}. {cal.nombreEjercicio}
                      </span>
                      <span className="profesor-email">
                        {cal.grupoMuscular} • {cal.cantidadSeries} serie(s) ×{' '}
                        {cal.modalidad === 'REPETICIONES'
                          ? `${cal.repeticionesPrescritas} reps`
                          : `${cal.segundosPrescritos} seg`}
                        {cal.notaCalentamiento ? ` • ${cal.notaCalentamiento}` : ''}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Ejercicios principales agrupados por estructura (en circuitos) o en orden (individual) */}
          {sesionDetalle.modalidad === 'CIRCUITO_SEMANAL' ? (
            <div className="form-stack">
              {(['E1', 'E2', 'E3'] as BloqueEstructura[])
                .filter((bloque) =>
                  sesionDetalle.ejercicios.some((e) => (e.bloque ?? 'E1') === bloque),
                )
                .map((bloque) => {
                  const ejsBloque = sesionDetalle.ejercicios.filter(
                    (e) => (e.bloque ?? 'E1') === bloque,
                  );
                  return (
                    <div
                      key={bloque}
                      className="form-stack"
                      data-testid={`profesor-sesion-bloque-${bloque}`}
                    >
                      <h3 className="sesion-bloque-header">
                        Estructura {bloque} ({ejsBloque.length} ejercicio(s))
                      </h3>
                      {ejsBloque.map(renderTarjetaEjercicio)}
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="form-stack">
              {sesionDetalle.ejercicios.map(renderTarjetaEjercicio)}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Resumen por plan/versión y semana */}
          {planesPublicados.length > 0 && (
            <div
              className="card form-stack"
              data-testid="profesor-seguimiento-resumen"
            >
              <div className="card-heading-group">
                <h2>Resumen por plan y semana</h2>
                <p className="card-helper">
                  Progreso derivado directamente de las sesiones registradas por el alumno.
                </p>
              </div>

              <div className="seguimiento-plan-controls">
                <div className="form-field seguimiento-plan-select-field">
                  <label htmlFor="select-plan-seguimiento">Plan y versión</label>
                  <select
                    id="select-plan-seguimiento"
                    className="select-input"
                    value={planSeleccionadoId}
                    onChange={(e) => {
                      setPlanSeleccionadoId(e.target.value);
                      setSemanaSeleccionada(1);
                      setDiaFiltroId(null);
                      setVerHistorialCompleto(false);
                    }}
                    data-testid="select-plan-seguimiento"
                  >
                    {planesPublicados.map((p) => {
                      const etiquetaVer =
                        p.esVersionAnterior || p.reemplazadoPorPlanId
                          ? 'Versión anterior'
                          : p.condicionVigencia === 'VIGENTE'
                            ? 'Versión vigente'
                            : p.condicionVigencia === 'FUTURO'
                              ? 'Futuro'
                              : 'Vencido';
                      return (
                        <option key={p.id} value={p.id}>
                          {p.nombre || '(Sin nombre)'} (v{p.versionNumero ?? 1} — {etiquetaVer}) •{' '}
                          {p.fechaInicio} al {p.fechaFin}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {esPlanCircuito && planSeleccionado && (
                  <div className="form-field seguimiento-semanas-field">
                    <label>Semana del plan</label>
                    <div className="form-actions seguimiento-semanas-buttons">
                      {Array.from({ length: planSeleccionado.semanas ?? 4 }, (_, i) => i + 1).map(
                        (sem) => (
                          <button
                            key={sem}
                            type="button"
                            className={`btn btn-sm ${
                              semanaSeleccionada === sem ? 'btn-primary' : 'btn-secondary'
                            }`}
                            onClick={() => {
                              setSemanaSeleccionada(sem);
                              setDiaFiltroId(null);
                              setVerHistorialCompleto(false);
                            }}
                            data-testid={`btn-semana-seguimiento-${sem}`}
                          >
                            Semana {sem}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>

              {cargandoSeguimiento && (
                <p className="card-helper" data-testid="profesor-seguimiento-cargando">
                  Consultando progreso del alumno...
                </p>
              )}

              {errorSeguimiento && (
                <div
                  className="alert alert-error"
                  role="alert"
                  data-testid="profesor-seguimiento-error"
                >
                  {errorSeguimiento}
                </div>
              )}

              {seguimientoPlan && !cargandoSeguimiento && (
                <>
                  <div
                    className="account-summary seguimiento-progreso-box"
                    data-testid="profesor-progreso-semana"
                  >
                    <div className="summary-row">
                      <span className="summary-label">Progreso de entrenamientos:</span>
                      <span className="summary-value seguimiento-progreso-valor">
                        {seguimientoPlan.semana !== null
                          ? `Semana ${seguimientoPlan.semana}: ${seguimientoPlan.diasRealizados} de ${seguimientoPlan.diasTotales} días realizados`
                          : `Plan individual: ${seguimientoPlan.diasRealizados} de ${seguimientoPlan.diasTotales} días realizados`}
                      </span>
                    </div>
                    <div className="progress-track" aria-hidden="true">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${
                            seguimientoPlan.diasTotales > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (seguimientoPlan.diasRealizados / seguimientoPlan.diasTotales) *
                                      100,
                                  ),
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <p className="card-helper seguimiento-progreso-nota">
                      Se contabilizan días distintos con al menos una sesión finalizada registrada
                      (no mide cumplimiento perfecto ni semáforo verde en todos los ejercicios).
                    </p>
                  </div>

                  <div className="plan-table-wrapper">
                    <table
                      className="plan-spreadsheet-table alumno-dias-table"
                      data-testid="profesor-tabla-dias-seguimiento"
                    >
                      <thead>
                        <tr>
                          <th style={{ minWidth: '120px' }}>Día</th>
                          <th style={{ minWidth: '140px' }}>Estado</th>
                          <th style={{ minWidth: '120px', textAlign: 'center' }}>
                            Sesiones finalizadas
                          </th>
                          <th style={{ minWidth: '170px' }}>Última finalización</th>
                          <th style={{ minWidth: '150px', textAlign: 'right' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {seguimientoPlan.dias.map((dia) => (
                          <tr
                            key={dia.diaPlanId}
                            data-testid={`profesor-seguimiento-dia-${dia.orden}`}
                          >
                            <td data-label="Día">
                              <strong>{dia.etiqueta}</strong>
                            </td>
                            <td data-label="Estado">
                              <div className="alumno-dia-estado-wrap">
                                {dia.estado === 'EN_CURSO' ? (
                                  <>
                                    <span className="status-pill estado-dia-en-curso">
                                      ● En curso
                                    </span>
                                    {dia.cantidadFinalizadas > 0 && (
                                      <span
                                        className="card-helper"
                                        style={{ fontSize: '0.76rem', margin: 0 }}
                                      >
                                        {dia.cantidadFinalizadas} previa(s)
                                      </span>
                                    )}
                                  </>
                                ) : dia.estado === 'REALIZADO' ? (
                                  <span className="status-pill estado-dia-realizado">
                                    ✓ Realizado
                                  </span>
                                ) : (
                                  <span className="status-pill estado-dia-sin-realizar">
                                    ○ Sin realizar
                                  </span>
                                )}
                              </div>
                            </td>
                            <td data-label="Sesiones finalizadas" style={{ textAlign: 'center' }}>
                              <strong>{dia.cantidadFinalizadas}</strong>
                            </td>
                            <td data-label="Última finalización">
                              {dia.ultimaSesionFinalizadaEn
                                ? new Date(dia.ultimaSesionFinalizadaEn).toLocaleString('es-AR')
                                : 'Sin registro'}
                            </td>
                            <td data-label="Acciones">
                              <div className="alumno-dia-acciones">
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    diaFiltroId === dia.diaPlanId ? 'btn-primary' : 'btn-secondary'
                                  }`}
                                  onClick={() => {
                                    setVerHistorialCompleto(false);
                                    setDiaFiltroId((prev) =>
                                      prev === dia.diaPlanId ? null : dia.diaPlanId,
                                    );
                                  }}
                                  data-testid={`profesor-ver-sesiones-dia-${dia.orden}`}
                                >
                                  Ver sesiones
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Historial de sesiones del contexto seleccionado (o historial completo) */}
          <div className="card list-card">
            <div className="list-header">
              <div>
                <h2>
                  {verHistorialCompleto || !seguimientoPlan
                    ? `Historial completo de sesiones (${listado ? listado.totalItems : 0})`
                    : `Sesiones de ${seguimientoPlan.nombrePlan} (v${seguimientoPlan.versionPlan})${seguimientoPlan.semana ? ` • Semana ${seguimientoPlan.semana}` : ''}${diaFiltroEtiqueta ? ` • ${diaFiltroEtiqueta}` : ''} (${sesionesContextoFiltradas.length})`}
                </h2>
                <p className="card-helper">
                  Ordenadas de la más reciente a la más antigua.
                </p>
              </div>
              <div className="form-actions">
                {diaFiltroId && !verHistorialCompleto && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setDiaFiltroId(null)}
                    data-testid="profesor-limpiar-filtro-dia-btn"
                  >
                    Ver todos los días
                  </button>
                )}
                {seguimientoPlan && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setVerHistorialCompleto((prev) => !prev)}
                    data-testid="profesor-toggle-historial-completo-btn"
                  >
                    {verHistorialCompleto
                      ? 'Ver solo plan y semana'
                      : 'Ver historial completo'}
                  </button>
                )}
              </div>
            </div>

            {!verHistorialCompleto && seguimientoPlan ? (
              sesionesContextoFiltradas.length === 0 ? (
                <p className="empty-state" data-testid="profesor-sesiones-empty">
                  No hay sesiones registradas para el filtro seleccionado.
                </p>
              ) : (
                <ul className="profesor-list" data-testid="profesor-sesiones-list">
                  {sesionesContextoFiltradas.map((s: VistaResumenSesionDto) => (
                    <li
                      key={s.id}
                      className={`profesor-item sesion-list-item ${
                        s.estado === 'FINALIZADA'
                          ? 'sesion-item-finalizada'
                          : s.estado === 'EN_CURSO'
                            ? 'sesion-item-en-curso'
                            : 'sesion-item-cancelada'
                      }`}
                      data-testid={`profesor-sesion-item-${s.id}`}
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
                            data-testid={`profesor-sesion-estado-${s.id}`}
                          >
                            {formatearEstadoSesion(s.estado)}
                          </span>
                        </div>
                        <span className="profesor-email">
                          Iniciada: {new Date(s.iniciadaEn).toLocaleString('es-AR')}
                          {s.cerradaEn
                            ? ` • Cerrada: ${new Date(s.cerradaEn).toLocaleString('es-AR')}`
                            : ''}
                          {s.wellness
                            ? ` • Wellness: ${s.wellness.promedio.toFixed(2)} (${s.wellness.nivelAlerta})`
                            : ' • Wellness: Sin registro'}
                          {s.estado === 'FINALIZADA'
                            ? ` • Rendimiento: 🟢 ${s.resumenSemaforo.verdes} / 🟡 ${s.resumenSemaforo.amarillos} / 🔴 ${s.resumenSemaforo.rojos}`
                            : s.estado === 'EN_CURSO'
                              ? ' • Rendimiento: Sin semáforo definitivo'
                              : ' • Rendimiento: Cancelada'}
                        </span>
                      </div>
                      <div className="profesor-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => abrirDetalleSesion(s.id)}
                          data-testid={`profesor-ver-sesion-${s.id}`}
                        >
                          Ver encuestas y resultados
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : cargandoListado && !listado ? (
              <p className="empty-state">Cargando sesiones del alumno...</p>
            ) : !listado || listado.items.length === 0 ? (
              <p className="empty-state" data-testid="profesor-sesiones-empty">
                Este alumno todavía no tiene sesiones de entrenamiento registradas.
              </p>
            ) : (
              <>
                <ul className="profesor-list" data-testid="profesor-sesiones-list">
                  {listado.items.map((s: VistaResumenSesionDto) => (
                    <li
                      key={s.id}
                      className={`profesor-item sesion-list-item ${
                        s.estado === 'FINALIZADA'
                          ? 'sesion-item-finalizada'
                          : s.estado === 'EN_CURSO'
                            ? 'sesion-item-en-curso'
                            : 'sesion-item-cancelada'
                      }`}
                      data-testid={`profesor-sesion-item-${s.id}`}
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
                            data-testid={`profesor-sesion-estado-${s.id}`}
                          >
                            {formatearEstadoSesion(s.estado)}
                          </span>
                        </div>
                        <span className="profesor-email">
                          Iniciada: {new Date(s.iniciadaEn).toLocaleString('es-AR')}
                          {s.cerradaEn
                            ? ` • Cerrada: ${new Date(s.cerradaEn).toLocaleString('es-AR')}`
                            : ''}
                          {s.wellness
                            ? ` • Wellness: ${s.wellness.promedio.toFixed(2)} (${s.wellness.nivelAlerta})`
                            : ' • Wellness: Sin registro'}
                          {s.estado === 'FINALIZADA'
                            ? ` • Rendimiento: 🟢 ${s.resumenSemaforo.verdes} / 🟡 ${s.resumenSemaforo.amarillos} / 🔴 ${s.resumenSemaforo.rojos}`
                            : s.estado === 'EN_CURSO'
                              ? ' • Rendimiento: Sin semáforo definitivo'
                              : ' • Rendimiento: Cancelada'}
                        </span>
                      </div>
                      <div className="profesor-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => abrirDetalleSesion(s.id)}
                          data-testid={`profesor-ver-sesion-${s.id}`}
                        >
                          Ver encuestas y resultados
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                {listado.totalPaginas > 1 && (
                  <div
                    className="list-header"
                    style={{ marginTop: '1rem' }}
                    data-testid="profesor-sesiones-paginacion"
                  >
                    <span className="card-helper">
                      Página {listado.pagina} de {listado.totalPaginas} ({listado.tamanoPagina} por
                      página)
                    </span>
                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={listado.pagina <= 1 || cargandoListado}
                        onClick={() => cargarSesiones(listado.pagina - 1)}
                        data-testid="profesor-sesiones-pagina-anterior"
                      >
                        ← Anterior
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={listado.pagina >= listado.totalPaginas || cargandoListado}
                        onClick={() => cargarSesiones(listado.pagina + 1)}
                        data-testid="profesor-sesiones-pagina-siguiente"
                      >
                        Siguiente →
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
};
