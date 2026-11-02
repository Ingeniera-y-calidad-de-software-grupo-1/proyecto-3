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
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2>Configuración de consulta</h2>

        {cargandoEjercicios ? (
          <p className="status-loading">Cargando ejercicios disponibles...</p>
        ) : ejercicios.length === 0 ? (
          <div className="alert alert-info" role="status" data-testid="sin-ejercicios-disponibles">
            No hay ejercicios registrados en el catálogo.
          </div>
        ) : (
          <form onSubmit={aplicarFiltro} noValidate data-testid="form-consulta-evolucion">
            <div className="form-field">
              <label htmlFor="selector-ejercicio-evolucion">Ejercicio</label>
              <select
                id="selector-ejercicio-evolucion"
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

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.75rem',
                alignItems: 'flex-end',
                marginTop: '1rem',
              }}
            >
              <div className="form-field" style={{ margin: 0 }}>
                <label htmlFor="filtro-inicio-cargas">Desde</label>
                <input
                  id="filtro-inicio-cargas"
                  type="date"
                  value={filtroInicio}
                  onChange={(e) => setFiltroInicio(e.target.value)}
                  data-testid="filtro-inicio-cargas"
                />
              </div>
              <div className="form-field" style={{ margin: 0 }}>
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
          <p className="status-loading">Calculando evolución de cargas...</p>
        </div>
      ) : resultado ? (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <div>
              <h2>{resultado.nombreEjercicio}</h2>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                <span className="badge-system">
                  {resultado.admiteCarga
                    ? formatearConvencion(resultado.convencionCarga)
                    : 'Sin carga externa'}
                </span>
                {resultado.admiteCarga && (
                  <span
                    className="badge-system"
                    style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}
                  >
                    Unidad: kg
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Caso NO APLICA */}
          {resultado.estado === 'NO_APLICA' && (
            <div
              className="alert alert-info"
              role="status"
              style={{ marginTop: '1rem' }}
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
              style={{ marginTop: '1rem' }}
              data-testid="estado-sin-registros-cargas"
            >
              <strong>Sin registros:</strong> No se encontraron sesiones finalizadas con series
              realizadas para este ejercicio en el período indicado.
            </div>
          )}

          {/* Caso UNICO PUNTO */}
          {resultado.estado === 'UN_PUNTO' && resultado.puntos.length === 1 && (
            <div
              data-testid="estado-unico-punto-cargas"
              style={{
                marginTop: '1rem',
                padding: '1.5rem',
                textAlign: 'center',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
              }}
            >
              <div style={{ fontSize: '1.15rem', fontWeight: 600, color: '#1e293b' }}>
                Un único registro finalizado
              </div>
              <p style={{ marginTop: '0.5rem', color: '#334155' }}>
                Sesión: <strong>{resultado.puntos[0].nombreDia}</strong> (
                {resultado.puntos[0].fecha} {resultado.puntos[0].hora})
                <br />
                Carga máxima registrada por sesión:{' '}
                <strong>{resultado.puntos[0].cargaMaximaKg.toFixed(2)} kg</strong>
              </p>
              <div style={{ marginTop: '1rem' }}>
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
            <div style={{ marginTop: '1.5rem' }}>
              <div
                data-testid="contenedor-grafico-cargas"
                style={{ overflowX: 'auto', padding: '0.5rem 0' }}
              >
                <svg
                  viewBox="0 0 600 240"
                  style={{ width: '100%', maxHeight: '260px', overflow: 'visible' }}
                  role="img"
                  aria-label={`Gráfico de evolución de cargas para ${resultado.nombreEjercicio}`}
                  data-testid="svg-grafico-cargas"
                >
                  {/* Líneas horizontales de referencia */}
                  <line x1="50" y1="20" x2="570" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="50" y1="110" x2="570" y2="110" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="50" y1="200" x2="570" y2="200" stroke="#cbd5e1" />

                  {/* Etiquetas Y */}
                  <text x="40" y="25" textAnchor="end" fontSize="11" fill="#64748b">
                    {datosGrafico.yMax.toFixed(1)} kg
                  </text>
                  <text x="40" y="115" textAnchor="end" fontSize="11" fill="#64748b">
                    {((datosGrafico.yMax + datosGrafico.yMin) / 2).toFixed(1)} kg
                  </text>
                  <text x="40" y="205" textAnchor="end" fontSize="11" fill="#64748b">
                    {datosGrafico.yMin.toFixed(1)} kg
                  </text>

                  {/* Polilínea */}
                  {(() => {
                    const total = resultado.puntos.length;
                    const anchoUtil = 520;
                    const altoUtil = 180;
                    const rangoY = datosGrafico.yMax - datosGrafico.yMin || 1;

                    const puntosCoord = resultado.puntos.map((p, idx) => {
                      const x = 50 + (idx / (total - 1)) * anchoUtil;
                      const y = 200 - ((p.cargaMaximaKg - datosGrafico.yMin) / rangoY) * altoUtil;
                      return { x, y, p };
                    });

                    const polylineStr = puntosCoord.map((c) => `${c.x},${c.y}`).join(' ');

                    return (
                      <>
                        <polyline
                          fill="none"
                          stroke="#059669"
                          strokeWidth="2.5"
                          points={polylineStr}
                        />
                        {puntosCoord.map((c) => (
                          <g key={c.p.sesionId}>
                            <circle
                              cx={c.x}
                              cy={c.y}
                              r="5"
                              fill="#059669"
                              stroke="#ffffff"
                              strokeWidth="2"
                            />
                            <text
                              x={c.x}
                              y={c.y - 8}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="600"
                              fill="#1e293b"
                            >
                              {c.p.cargaMaximaKg.toFixed(2)}
                            </text>
                            <text x={c.x} y="218" textAnchor="middle" fontSize="10" fill="#64748b">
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
              <div style={{ marginTop: '1.5rem' }}>
                <h3>Puntos registrados</h3>
                <div style={{ overflowX: 'auto' }}>
                  <table
                    className="data-table"
                    style={{ width: '100%' }}
                    data-testid="tabla-puntos-cargas"
                  >
                    <thead>
                      <tr>
                        <th scope="col">Fecha y hora</th>
                        <th scope="col">Sesión / Día</th>
                        <th scope="col">Carga máxima registrada</th>
                        <th scope="col" style={{ textAlign: 'right' }}>
                          Detalle
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {resultado.puntos.map((p: PuntoEvolucionCargaDto) => (
                        <tr key={p.sesionId} data-testid={`fila-punto-${p.sesionId}`}>
                          <td>
                            <strong>{p.fecha}</strong>{' '}
                            <span style={{ color: '#64748b' }}>({p.hora})</span>
                          </td>
                          <td>
                            {p.nombreDia}
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                              {p.nombrePlan}
                            </div>
                          </td>
                          <td>
                            <strong>{p.cargaMaximaKg.toFixed(2)} kg</strong>
                            <span
                              style={{
                                fontSize: '0.8rem',
                                color: '#64748b',
                                marginLeft: '0.35rem',
                              }}
                            >
                              ({formatearConvencion(p.convencionCarga)})
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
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
          className="card"
          style={{ marginTop: '1.5rem', border: '2px solid #059669' }}
          data-testid="panel-detalle-sesion-cargas"
        >
          <div
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
          >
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

          <div style={{ marginTop: '1rem' }}>
            {sesionDetalle.ejercicios.map((ej) => (
              <div
                key={ej.id}
                className="card"
                style={{ marginBottom: '0.75rem', padding: '0.75rem' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{ej.nombreEjercicio}</strong>
                  <span>{ej.semaforo?.texto ?? ''}</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>
                  {ej.series.map((s) => (
                    <span key={s.ordinal} style={{ marginRight: '0.75rem' }}>
                      S{s.ordinal}:{' '}
                      {s.estado === 'REALIZADA'
                        ? `${s.cargaTexto ?? '0 kg'} (${s.cumplioObjetivo ? 'Cumplió' : 'No cumplió'})`
                        : 'Omitida'}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
