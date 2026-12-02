import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  apiEvolucion,
  apiSesiones,
  ConvencionCarga,
  EjercicioEvolucionDto,
  PuntoEvolucionCargaDto,
  RespuestaEvolucionCargasDto,
  VistaDetalleSesionDto,
} from '../services/api';

interface AlumnoEvolucionCargasSectionProps {
  onVerDetalleSesion?: (sesion: VistaDetalleSesionDto) => void;
}

function formatearConvencion(convencion: ConvencionCarga | null): string {
  switch (convencion) {
    case 'TOTAL':
      return 'Carga total';
    case 'POR_MANCUERNA':
      return 'Por mancuerna';
    case 'MAQUINA':
      return 'Máquina';
    default:
      return 'Sin convención';
  }
}

export const AlumnoEvolucionCargasSection: React.FC<AlumnoEvolucionCargasSectionProps> = ({
  onVerDetalleSesion,
}) => {
  const [ejercicios, setEjercicios] = useState<EjercicioEvolucionDto[]>([]);
  const [ejercicioSeleccionadoId, setEjercicioSeleccionadoId] = useState<string>('');
  const [cargandoEjercicios, setCargandoEjercicios] = useState<boolean>(true);

  // Filtro de fechas
  const [filtroInicio, setFiltroInicio] = useState<string>('');
  const [filtroFin, setFiltroFin] = useState<string>('');
  const [filtroAplicado, setFiltroAplicado] = useState<{ inicio?: string; fin?: string }>({});
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null);

  // Respuesta de evolución
  const [resultado, setResultado] = useState<RespuestaEvolucionCargasDto | null>(null);
  const [cargandoEvolucion, setCargandoEvolucion] = useState<boolean>(false);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);

  // Detalle de sesión seleccionado bajo demanda
  const [sesionDetalle, setSesionDetalle] = useState<VistaDetalleSesionDto | null>(null);
  const [cargandoDetalleSesion, setCargandoDetalleSesion] = useState<boolean>(false);

  const cargarEjercicios = useCallback(async () => {
    setCargandoEjercicios(true);
    setErrorGlobal(null);
    try {
      const lista = await apiEvolucion.obtenerMisEjerciciosEvolucion();
      setEjercicios(lista);
      if (lista.length > 0 && !ejercicioSeleccionadoId) {
        setEjercicioSeleccionadoId(lista[0].id);
      }
    } catch (err) {
      setErrorGlobal(err instanceof Error ? err.message : 'Error al cargar ejercicios.');
    } finally {
      setCargandoEjercicios(false);
    }
  }, [ejercicioSeleccionadoId]);

  useEffect(() => {
    cargarEjercicios();
  }, [cargarEjercicios]);

  const consultarEvolucion = useCallback(async (ejId: string, inicio?: string, fin?: string) => {
    if (!ejId) return;
    setCargandoEvolucion(true);
    setErrorGlobal(null);
    try {
      const resp = await apiEvolucion.obtenerMiEvolucionCargas(ejId, inicio, fin);
      setResultado(resp);
    } catch (err) {
      setErrorGlobal(err instanceof Error ? err.message : 'Error al consultar evolución.');
    } finally {
      setCargandoEvolucion(false);
    }
  }, []);

  useEffect(() => {
    if (ejercicioSeleccionadoId) {
      consultarEvolucion(ejercicioSeleccionadoId, filtroAplicado.inicio, filtroAplicado.fin);
    }
  }, [ejercicioSeleccionadoId, filtroAplicado, consultarEvolucion]);

  const manejarCambioEjercicio = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nuevoId = e.target.value;
    setEjercicioSeleccionadoId(nuevoId);
    setSesionDetalle(null);
  };

  const aplicarFiltro = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFiltro(null);
    const ini = filtroInicio.trim();
    const fi = filtroFin.trim();

    if (ini && fi && ini > fi) {
      setErrorFiltro('La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }

    setFiltroAplicado({
      inicio: ini || undefined,
      fin: fi || undefined,
    });
  };

  const limpiarFiltro = () => {
    setFiltroInicio('');
    setFiltroFin('');
    setErrorFiltro(null);
    setFiltroAplicado({});
  };

  const abrirDetalleSesion = async (sesionId: string) => {
    setCargandoDetalleSesion(true);
    try {
      const detalle = await apiSesiones.obtenerMiSesion(sesionId);
      if (onVerDetalleSesion) {
        onVerDetalleSesion(detalle);
      } else {
        setSesionDetalle(detalle);
      }
    } catch (err) {
      setErrorGlobal(
        err instanceof Error ? err.message : 'No se pudo cargar el detalle de la sesión.',
      );
    } finally {
      setCargandoDetalleSesion(false);
    }
  };

  const datosGrafico = useMemo(() => {
    if (!resultado || resultado.puntos.length < 2) return null;
    const cargas = resultado.puntos.map((p) => p.cargaMaximaKg);
    const minCarga = Math.min(...cargas);
    const maxCarga = Math.max(...cargas);
    const margen = minCarga === maxCarga ? 5 : (maxCarga - minCarga) * 0.15;
    const yMin = Math.max(0, minCarga - margen);
    const yMax = maxCarga + margen;
    return { minCarga, maxCarga, yMin, yMax };
  }, [resultado]);

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-evolucion-cargas"
      data-testid="seccion-evolucion-cargas"
    >
      <header className="section-header">
        <div className="badge-system">Seguimiento • HU-09</div>
        <h1 id="titulo-evolucion-cargas">Evolución de Cargas</h1>
        <p className="subtitle">
          Consultá el registro de carga máxima por sesión finalizada para cada ejercicio con carga
          externa.
        </p>
      </header>

      {errorGlobal && (
        <div className="alert alert-error" role="alert" data-testid="alerta-error-evolucion">
          {errorGlobal}
        </div>
      )}

      {/* Selector de ejercicio y filtro */}
      <div className="card form-stack">
        <h2>Configuración de consulta</h2>

        {cargandoEjercicios ? (
          <p className="empty-state">Cargando ejercicios disponibles...</p>
        ) : ejercicios.length === 0 ? (
          <div className="alert alert-info" role="status" data-testid="sin-ejercicios-disponibles">
            No hay ejercicios registrados en el catálogo.
          </div>
        ) : (
          <form onSubmit={aplicarFiltro} className="form-stack" noValidate data-testid="form-consulta-evolucion">
            <div className="form-field">
              <label htmlFor="selector-ejercicio-evolucion">Ejercicio</label>
              <select
                id="selector-ejercicio-evolucion"
                className="select-input"
                value={ejercicioSeleccionadoId}
                onChange={manejarCambioEjercicio}
                data-testid="selector-ejercicio-evolucion"
              >
                {ejercicios.map((ej) => (
                  <option key={ej.id} value={ej.id}>
                    {ej.nombre} ({ej.grupoMuscular}){' '}
                    {ej.admiteCarga
                      ? `— ${formatearConvencion(ej.convencionCarga)}`
                      : '— Sin carga externa'}
                  </option>
                ))}
              </select>
            </div>

            {errorFiltro && (
              <div className="alert alert-error" role="alert" data-testid="error-filtro-fechas">
                {errorFiltro}
              </div>
            )}

            <div className="seguimiento-filter-row">
              <div className="form-field seguimiento-date-field">
                <label htmlFor="filtro-inicio-cargas">Desde</label>
                <input
                  id="filtro-inicio-cargas"
                  type="date"
                  value={filtroInicio}
                  onChange={(e) => setFiltroInicio(e.target.value)}
                  data-testid="filtro-inicio-cargas"
                />
              </div>
              <div className="form-field seguimiento-date-field">
                <label htmlFor="filtro-fin-cargas">Hasta</label>
                <input
                  id="filtro-fin-cargas"
                  type="date"
                  value={filtroFin}
                  onChange={(e) => setFiltroFin(e.target.value)}
                  data-testid="filtro-fin-cargas"
                />
              </div>
              <button
                type="submit"
                className="btn btn-secondary btn-sm"
                data-testid="btn-filtrar-cargas"
              >
                Filtrar período
              </button>
              {(filtroInicio || filtroFin) && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={limpiarFiltro}
                  data-testid="btn-limpiar-filtro-cargas"
                >
                  Limpiar filtro
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Resultados de Evolución */}
      {cargandoEvolucion ? (
        <div className="card">
          <p className="empty-state">Calculando evolución de cargas...</p>
        </div>
      ) : resultado ? (
        <div className="card form-stack">
          <div className="card-heading-group">
            <h2>{resultado.nombreEjercicio}</h2>
            <div className="seguimiento-badges-row">
              <span className="badge-system badge-system-inline">
                {resultado.admiteCarga
                  ? formatearConvencion(resultado.convencionCarga)
                  : 'Sin carga externa'}
              </span>
              {resultado.admiteCarga && (
                <span className="status-pill pill-info">Unidad: kg</span>
              )}
            </div>
          </div>

          {/* Caso NO APLICA */}
          {resultado.estado === 'NO_APLICA' && (
            <div
              className="alert alert-info"
              role="status"
              data-testid="estado-no-aplica-cargas"
            >
              <strong>No aplica evolución de cargas:</strong> Este ejercicio se realiza por peso
              corporal o tiempo sin carga externa.
            </div>
          )}

          {/* Caso SIN REGISTROS */}
          {resultado.estado === 'SIN_REGISTROS' && (
            <div
              className="alert alert-info"
              role="status"
              data-testid="estado-sin-registros-cargas"
            >
              <strong>Sin registros:</strong> No se encontraron sesiones finalizadas con series
              realizadas para este ejercicio en el período indicado.
            </div>
          )}

          {/* Caso UNICO PUNTO */}
          {resultado.estado === 'UN_PUNTO' && resultado.puntos.length === 1 && (
            <div
              className="single-point-card"
              data-testid="estado-unico-punto-cargas"
            >
              <div className="single-point-title">Un único registro finalizado</div>
              <p className="single-point-meta">
                Sesión: <strong>{resultado.puntos[0].nombreDia}</strong> (
                {resultado.puntos[0].fecha} {resultado.puntos[0].hora})
                <br />
                Carga máxima registrada por sesión:{' '}
                <strong>{resultado.puntos[0].cargaMaximaKg.toFixed(2)} kg</strong>
              </p>
              <div className="single-point-action">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => abrirDetalleSesion(resultado.puntos[0].sesionId)}
                  disabled={cargandoDetalleSesion}
                  data-testid={`btn-ver-sesion-${resultado.puntos[0].sesionId}`}
                >
                  Ver detalle de la sesión
                </button>
              </div>
            </div>
          )}

          {/* Caso HISTORIAL CON GRÁFICO */}
          {resultado.estado === 'HISTORIAL' && datosGrafico && (
            <div className="form-stack">
              <div
                className="svg-chart-container"
                data-testid="contenedor-grafico-cargas"
              >
                <svg
                  viewBox="0 0 600 240"
                  className="svg-chart"
                  role="img"
                  aria-label={`Gráfico de evolución de cargas para ${resultado.nombreEjercicio}`}
                  data-testid="svg-grafico-cargas"
                >
                  <defs>
                    <linearGradient id="alumnoCargasAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#059669" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  {/* Líneas horizontales de referencia */}
                  <line x1="56" y1="20" x2="572" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="56" y1="110" x2="572" y2="110" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="56" y1="200" x2="572" y2="200" stroke="#cbd5e1" />

                  {/* Etiquetas Y */}
                  <text x="48" y="24" textAnchor="end" fontSize="11" fill="#64748b">
                    {datosGrafico.yMax.toFixed(1)} kg
                  </text>
                  <text x="48" y="114" textAnchor="end" fontSize="11" fill="#94a3b8">
                    {((datosGrafico.yMax + datosGrafico.yMin) / 2).toFixed(1)} kg
                  </text>
                  <text x="48" y="204" textAnchor="end" fontSize="11" fill="#64748b">
                    {datosGrafico.yMin.toFixed(1)} kg
                  </text>

                  {/* Polilínea */}
                  {(() => {
                    const total = resultado.puntos.length;
                    const anchoUtil = 516;
                    const altoUtil = 180;
                    const rangoY = datosGrafico.yMax - datosGrafico.yMin || 1;

                    const puntosCoord = resultado.puntos.map((p, idx) => {
                      const x = 56 + (idx / (total - 1)) * anchoUtil;
                      const y = 200 - ((p.cargaMaximaKg - datosGrafico.yMin) / rangoY) * altoUtil;
                      return { x, y, p };
                    });

                    const polylineStr = puntosCoord.map((c) => `${c.x},${c.y}`).join(' ');
                    const areaStr = `56,200 ${polylineStr} ${puntosCoord[puntosCoord.length - 1].x},200`;

                    return (
                      <>
                        <polygon points={areaStr} fill="url(#alumnoCargasAreaGrad)" />
                        <polyline
                          fill="none"
                          stroke="#059669"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polylineStr}
                        />
                        {puntosCoord.map((c) => (
                          <g key={c.p.sesionId}>
                            <circle
                              cx={c.x}
                              cy={c.y}
                              r="4.5"
                              fill="#059669"
                              stroke="#ffffff"
                              strokeWidth="2"
                            />
                            <text
                              x={c.x}
                              y={c.y - 9}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="600"
                              fill="#0f172a"
                            >
                              {c.p.cargaMaximaKg.toFixed(2)}
                            </text>
                            <text x={c.x} y="220" textAnchor="middle" fontSize="10" fill="#64748b">
                              {(c.p.fecha || '').slice(5)} {c.p.hora || ''}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>

              {/* Listado descriptivo de puntos */}
              <div className="form-stack">
                <h3>Puntos registrados</h3>
                <div className="data-table-wrapper">
                  <table
                    className="data-table"
                    data-testid="tabla-puntos-cargas"
                  >
                    <thead>
                      <tr>
                        <th scope="col">Fecha y hora</th>
                        <th scope="col">Sesión / Día</th>
                        <th scope="col">Carga máxima registrada</th>
                        <th scope="col" className="col-actions-right">
                          Detalle
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {resultado.puntos.map((p: PuntoEvolucionCargaDto) => (
                        <tr key={p.sesionId} data-testid={`fila-punto-${p.sesionId}`}>
                          <td>
                            <strong>{p.fecha}</strong>{' '}
                            <span className="table-inline-muted">({p.hora})</span>
                          </td>
                          <td>
                            {p.nombreDia}
                            <div className="table-subtext">{p.nombrePlan}</div>
                          </td>
                          <td>
                            <strong>{p.cargaMaximaKg.toFixed(2)} kg</strong>{' '}
                            <span className="table-inline-muted">
                              ({formatearConvencion(p.convencionCarga)})
                            </span>
                          </td>
                          <td className="col-actions-right">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => abrirDetalleSesion(p.sesionId)}
                              disabled={cargandoDetalleSesion}
                              data-testid={`btn-ver-sesion-${p.sesionId}`}
                            >
                              Ver sesión
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Modal/panel emergente para ver detalle de la sesión si no se navega */}
      {sesionDetalle && (
        <div
          className="card form-stack evolucion-detalle-panel"
          data-testid="panel-detalle-sesion-cargas"
        >
          <div className="list-header">
            <div>
              <h2>Detalle de la sesión: {sesionDetalle.nombreDia}</h2>
              <p className="subtitle">
                Plan: <strong>{sesionDetalle.nombrePlan}</strong> — Estado:{' '}
                <strong>{sesionDetalle.estado}</strong>
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSesionDetalle(null)}
              data-testid="btn-cerrar-detalle-sesion-cargas"
            >
              Cerrar detalle
            </button>
          </div>

          <div className="form-stack">
            {sesionDetalle.ejercicios.map((ej) => {
              const color = ej.semaforo?.color ?? null;
              const icono =
                color === 'VERDE'
                  ? '🟢'
                  : color === 'AMARILLO'
                    ? '🟡'
                    : color === 'ROJO'
                      ? '🔴'
                      : '⚪';
              const claseSemaforo =
                color === 'VERDE'
                  ? 'pill-active'
                  : color === 'AMARILLO'
                    ? 'pill-alerta-amarilla'
                    : color === 'ROJO'
                      ? 'pill-alerta-roja'
                      : 'pill-secondary';

              return (
                <div key={ej.id} className="evolucion-ej-item">
                  <div className="list-header">
                    <strong>{ej.nombreEjercicio}</strong>
                    {ej.semaforo?.texto && (
                      <span className={`status-pill ${claseSemaforo}`}>
                        {icono} {ej.semaforo.texto}
                      </span>
                    )}
                  </div>
                  {ej.semaforo?.explicacion && (
                    <p className="card-helper evolucion-ej-explicacion">
                      {ej.semaforo.explicacion}
                    </p>
                  )}
                  <div className="evolucion-series-row">
                    {ej.series.map((s) => (
                      <span key={s.ordinal} className="evolucion-serie-chip">
                        S{s.ordinal}:{' '}
                        {s.estado === 'REALIZADA'
                          ? `${s.cargaTexto ?? '0 kg'} (${s.cumplioObjetivo ? 'Cumplió' : 'No cumplió'})`
                          : 'Omitida'}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
