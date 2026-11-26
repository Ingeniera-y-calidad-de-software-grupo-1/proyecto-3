import React, { useState, useEffect, useCallback } from 'react';
import {
  AlumnoPropioDto,
  apiIdentidad,
  ColorSemaforo,
  ConvencionCarga,
  ErrorApi,
  PaginaHistorialSesionesDto,
  PercepcionEsfuerzo,
  VistaDetalleSesionDto,
  VistaResumenSesionDto,
} from '../services/api';
import { EncuestaWellnessResumen } from './EncuestaWellnessCard';
import { VolverButton } from './VolverButton';

interface ProfesorSesionesAlumnoSectionProps {
  alumno: AlumnoPropioDto;
  onVolverAlumnos: () => void;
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
      return 'Sin informar';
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

export const ProfesorSesionesAlumnoSection: React.FC<ProfesorSesionesAlumnoSectionProps> = ({
  alumno,
  onVolverAlumnos,
  onSesionExpirada,
}) => {
  const [listado, setListado] = useState<PaginaHistorialSesionesDto | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [cargandoListado, setCargandoListado] = useState(false);
  const [errorSesiones, setErrorSesiones] = useState<string | null>(null);

  const [sesionDetalle, setSesionDetalle] = useState<VistaDetalleSesionDto | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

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

  useEffect(() => {
    cargarSesiones(1);
  }, [cargarSesiones]);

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

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-sesiones-alumno-profesor"
      data-testid="profesor-sesiones-alumno-section"
    >
      <div className="section-header">
        <VolverButton
          etiqueta="Volver a mis alumnos"
          onClick={onVolverAlumnos}
          testId="volver-alumnos-desde-sesiones-btn"
        />
        <div className="list-header">
          <div>
            <div className="badge-system">Seguimiento del Alumno • {alumno.nombre}</div>
            <h1 id="titulo-sesiones-alumno-profesor">
              Sesiones de Entrenamiento — {alumno.nombre}
            </h1>
            <p className="subtitle">
              Consultá el historial paginado de entrenamientos registrados por{' '}
              <strong>{alumno.correo}</strong> y el resultado del semáforo por ejercicio.
            </p>
          </div>
        </div>
      </div>

      {errorSesiones && (
        <div className="alert alert-error" role="alert" data-testid="profesor-sesiones-error">
          {errorSesiones}
        </div>
      )}

      {/* Listado paginado de sesiones del alumno (MCA-09.1: 20 por página, descendente) */}
      <div className="card list-card" style={{ marginBottom: '1.5rem' }}>
        <div className="list-header">
          <h2>Historial de sesiones ({listado ? listado.totalItems : 0} registrada(s))</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => cargarSesiones(paginaActual)}
            disabled={cargandoListado}
            data-testid="refresh-sesiones-alumno-profesor"
          >
            Actualizar
          </button>
        </div>

        {cargandoListado && !listado ? (
          <p className="empty-state" data-testid="profesor-sesiones-loading">
            Cargando sesiones del alumno...
          </p>
        ) : !listado || listado.items.length === 0 ? (
          <div className="empty-state" data-testid="profesor-sesiones-empty">
            <p>El alumno todavía no ha iniciado sesiones de entrenamiento.</p>
          </div>
        ) : (
          <>
            <ul className="profesor-list" data-testid="profesor-sesiones-list">
              {listado.items.map((s: VistaResumenSesionDto) => (
                <li
                  key={s.id}
                  className="profesor-item"
                  data-testid={`profesor-sesion-item-${s.id}`}
                >
                  <div className="profesor-info">
                    <div className="profesor-title-row">
                      <span className="profesor-name">
                        {s.nombreDia} • {s.nombrePlan} (v{s.versionPlan})
                      </span>
                      {s.modalidad === 'CIRCUITO_SEMANAL' && s.semanaSeleccionada && (
                        <span className="status-pill pill-secondary">
                          Semana {s.semanaSeleccionada} • Circuito
                        </span>
                      )}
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
                        : ''}{' '}
                      • {s.cantidadEjercicios} ejercicio(s)
                      {s.estado === 'FINALIZADA'
                        ? ` • Semáforo: 🟢 ${s.resumenSemaforo.verdes} / 🟡 ${s.resumenSemaforo.amarillos} / 🔴 ${s.resumenSemaforo.rojos}`
                        : ''}
                      {s.wellness
                        ? ` • Wellness: ${s.wellness.promedio.toFixed(2)} (${s.wellness.nivelAlerta})`
                        : ''}
                    </span>
                  </div>
                  <div className="profesor-actions">
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        sesionDetalle?.id === s.id ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => abrirDetalleSesion(s.id)}
                      data-testid={`profesor-ver-sesion-${s.id}`}
                    >
                      {sesionDetalle?.id === s.id ? 'Sesión abierta' : 'Consultar resultado'}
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

      {/* Detalle de la sesión seleccionada por el profesor */}
      {cargandoDetalle && <p className="empty-state">Cargando detalle de la sesión...</p>}

      {sesionDetalle && !cargandoDetalle && (
        <div className="card form-stack" data-testid="profesor-sesion-detalle">
          <div className="list-header">
            <div>
              <div className="badge-system">
                Detalle de Sesión • {sesionDetalle.nombrePlan} (v{sesionDetalle.versionPlan})
                {sesionDetalle.modalidad === 'CIRCUITO_SEMANAL' && sesionDetalle.semanaSeleccionada
                  ? ` • Semana ${sesionDetalle.semanaSeleccionada} (Circuito por bloques)`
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

          {sesionDetalle.estado === 'FINALIZADA' && (
            <div className="account-summary" data-testid="profesor-sesion-resumen-semaforo">
              <div className="summary-row">
                <span className="summary-label">Resumen del semáforo de la sesión:</span>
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

          {sesionDetalle.wellness && (
            <EncuestaWellnessResumen
              wellness={sesionDetalle.wellness}
              titulo="Monitoreo Wellness del Alumno (Previo al Entrenamiento)"
              dataTestId="profesor-sesion-wellness"
            />
          )}

          <div className="form-stack">
            {sesionDetalle.ejercicios.map((ej) => (
              <div
                key={ej.id}
                className="card form-stack"
                data-testid={`profesor-sesion-ejercicio-${ej.orden}`}
              >
                <div className="list-header">
                  <div>
                    <div className="profesor-title-row">
                      <span className="profesor-name">
                        #{ej.orden} • {ej.nombreEjercicio}
                      </span>
                      <span className="status-pill pill-info">{ej.grupoMuscular}</span>
                      {ej.bloque && (
                        <span className="status-pill pill-secondary">Bloque {ej.bloque}</span>
                      )}
                      {ej.rirObjetivo !== null && (
                        <span className="status-pill pill-info">
                          RIR objetivo: {ej.rirObjetivo}
                        </span>
                      )}
                    </div>
                    <p className="card-helper" style={{ marginTop: '0.25rem' }}>
                      <strong>Prescripción:</strong> {ej.cantidadSeries}{' '}
                      {sesionDetalle.modalidad === 'CIRCUITO_SEMANAL'
                        ? 'vueltas (series)'
                        : 'series'}{' '}
                      ×{' '}
                      {ej.modalidad === 'REPETICIONES'
                        ? `${ej.repeticionesPrescritas} repeticiones`
                        : `${ej.segundosPrescritos} segundos`}{' '}
                      {sesionDetalle.modalidad === 'CIRCUITO_SEMANAL' ? (
                        <>
                          • Micropausa: {ej.micropausaSegundos ?? 0} seg
                          {ej.macropausaSegundos !== null
                            ? ` • Macropausa: ${ej.macropausaSegundos} seg`
                            : ''}{' '}
                          • {ej.cargaPrescritaTexto} (
                          {formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)})
                        </>
                      ) : (
                        <>
                          • Descanso: {ej.descansoSegundos} seg • {ej.cargaPrescritaTexto} (
                          {formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)})
                        </>
                      )}
                    </p>
                    <p className="card-helper">
                      <strong>Percepción de esfuerzo:</strong> {formatearPercepcion(ej.percepcion)}
                    </p>
                  </div>

                  <span
                    className="status-pill"
                    style={estilosBadgeSemaforo(ej.semaforo.color)}
                    data-testid={`profesor-semaforo-badge-ej-${ej.orden}`}
                  >
                    {iconoSemaforo(ej.semaforo.color)} Semáforo: {ej.semaforo.texto}
                  </span>
                </div>

                <div
                  className="account-summary"
                  style={estilosBadgeSemaforo(ej.semaforo.color)}
                  data-testid={`profesor-semaforo-explicacion-ej-${ej.orden}`}
                >
                  <strong>Resultado ({ej.semaforo.texto}):</strong> {ej.semaforo.explicacion}
                </div>

                <ul className="profesor-list">
                  {ej.series.map((s) => (
                    <li
                      key={s.ordinal}
                      className="profesor-item"
                      data-testid={`profesor-sesion-ej-${ej.orden}-serie-${s.ordinal}`}
                    >
                      <div className="profesor-info">
                        <div className="profesor-title-row">
                          <span className="profesor-name">Serie #{s.ordinal}</span>
                          <span
                            className={`status-pill ${
                              s.estado === 'REALIZADA'
                                ? 'pill-active'
                                : s.estado === 'OMITIDA'
                                  ? 'pill-inactive'
                                  : 'pill-info'
                            }`}
                          >
                            {s.estado}
                          </span>
                        </div>
                        <span className="profesor-email">
                          {s.estado === 'REALIZADA'
                            ? `${
                                s.cumplioObjetivo
                                  ? 'Cumplió objetivo prescrito'
                                  : 'No alcanzó objetivo prescrito'
                              } • Carga utilizada: ${
                                ej.admiteCarga ? `${s.cargaKg ?? 0} kg` : 'Sin carga externa (0 kg)'
                              }`
                            : s.estado === 'OMITIDA'
                              ? `Motivo de omisión: ${s.motivoOmision}`
                              : 'Serie pendiente de registro'}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
