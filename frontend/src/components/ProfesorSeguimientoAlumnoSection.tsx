import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  apiEvolucion,
  apiIdentidad,
  apiMediciones,
  ConvencionCarga,
  EjercicioEvolucionDto,
  MedicionCorporalDto,
  PuntoEvolucionCargaDto,
  RespuestaEvolucionCargasDto,
  VistaAlumnoProfesor,
  VistaResumenSesionDto,
} from '../services/api';
import { formatearNivelAlerta } from './EncuestaWellnessCard';

interface ProfesorSeguimientoAlumnoSectionProps {
  alumno: VistaAlumnoProfesor;
  onVolver: () => void;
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

export const ProfesorSeguimientoAlumnoSection: React.FC<ProfesorSeguimientoAlumnoSectionProps> = ({
  alumno,
  onVolver,
}) => {
  const [subpestaña, setSubpestaña] = useState<'peso' | 'cargas' | 'wellness'>('peso');

  // Estado Wellness
  const [sesionesWellness, setSesionesWellness] = useState<VistaResumenSesionDto[]>([]);
  const [cargandoWellness, setCargandoWellness] = useState<boolean>(false);

  // Estado Peso
  const [mediciones, setMediciones] = useState<MedicionCorporalDto[]>([]);
  const [cargandoMediciones, setCargandoMediciones] = useState<boolean>(true);
  const [filtroInicioPeso, setFiltroInicioPeso] = useState<string>('');
  const [filtroFinPeso, setFiltroFinPeso] = useState<string>('');
  const [errorFiltroPeso, setErrorFiltroPeso] = useState<string | null>(null);

  // Estado Cargas
  const [ejercicios, setEjercicios] = useState<EjercicioEvolucionDto[]>([]);
  const [ejercicioSeleccionadoId, setEjercicioSeleccionadoId] = useState<string>('');
  const [cargandoEjercicios, setCargandoEjercicios] = useState<boolean>(true);
  const [filtroInicioCargas, setFiltroInicioCargas] = useState<string>('');
  const [filtroFinCargas, setFiltroFinCargas] = useState<string>('');
  const [filtroAplicadoCargas, setFiltroAplicadoCargas] = useState<{
    inicio?: string;
    fin?: string;
  }>({});
  const [errorFiltroCargas, setErrorFiltroCargas] = useState<string | null>(null);
  const [resultadoCargas, setResultadoCargas] = useState<RespuestaEvolucionCargasDto | null>(null);
  const [cargandoCargas, setCargandoCargas] = useState<boolean>(false);

  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);

  // Cargar mediciones de peso
  const cargarMediciones = useCallback(
    async (inicio?: string, fin?: string) => {
      setCargandoMediciones(true);
      setErrorGlobal(null);
      try {
        const datos = await apiMediciones.listarMedicionesAlumno(alumno.id, inicio, fin);
        setMediciones(datos);
      } catch (err) {
        setErrorGlobal(
          err instanceof Error ? err.message : 'Error al cargar mediciones del alumno.',
        );
      } finally {
        setCargandoMediciones(false);
      }
    },
    [alumno.id],
  );

  // Cargar lista de ejercicios
  const cargarEjercicios = useCallback(async () => {
    setCargandoEjercicios(true);
    setErrorGlobal(null);
    try {
      const lista = await apiEvolucion.obtenerEjerciciosEvolucionAlumno(alumno.id);
      setEjercicios(lista);
      if (lista.length > 0 && !ejercicioSeleccionadoId) {
        setEjercicioSeleccionadoId(lista[0].id);
      }
    } catch (err) {
      setErrorGlobal(err instanceof Error ? err.message : 'Error al cargar ejercicios del alumno.');
    } finally {
      setCargandoEjercicios(false);
    }
  }, [alumno.id, ejercicioSeleccionadoId]);

  // Cargar evolución de cargas
  const consultarEvolucionCargas = useCallback(
    async (ejId: string, inicio?: string, fin?: string) => {
      if (!ejId) return;
      setCargandoCargas(true);
      setErrorGlobal(null);
      try {
        const datos = await apiEvolucion.obtenerEvolucionCargasAlumno(alumno.id, ejId, inicio, fin);
        setResultadoCargas(datos);
      } catch (err) {
        setErrorGlobal(
          err instanceof Error ? err.message : 'Error al consultar evolución de cargas.',
        );
      } finally {
        setCargandoCargas(false);
      }
    },
    [alumno.id],
  );

  const cargarSesionesWellness = useCallback(async () => {
    setCargandoWellness(true);
    setErrorGlobal(null);
    try {
      const res = await apiIdentidad.listarSesionesAlumnoProfesor(alumno.id, 1);
      const conWellness = res.items.filter(
        (item) => item.wellness !== null && item.wellness !== undefined,
      );
      setSesionesWellness(conWellness);
    } catch (err) {
      setErrorGlobal(
        err instanceof Error ? err.message : 'Error al cargar historial de bienestar.',
      );
    } finally {
      setCargandoWellness(false);
    }
  }, [alumno.id]);

  useEffect(() => {
    cargarMediciones();
    cargarEjercicios();
  }, [cargarMediciones, cargarEjercicios]);

  useEffect(() => {
    if (ejercicioSeleccionadoId) {
      consultarEvolucionCargas(
        ejercicioSeleccionadoId,
        filtroAplicadoCargas.inicio,
        filtroAplicadoCargas.fin,
      );
    }
  }, [ejercicioSeleccionadoId, filtroAplicadoCargas, consultarEvolucionCargas]);

  const aplicarFiltroPeso = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFiltroPeso(null);
    const ini = filtroInicioPeso.trim();
    const fi = filtroFinPeso.trim();
    if (ini && fi && ini > fi) {
      setErrorFiltroPeso('La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }
    cargarMediciones(ini || undefined, fi || undefined);
  };

  const aplicarFiltroCargas = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFiltroCargas(null);
    const ini = filtroInicioCargas.trim();
    const fi = filtroFinCargas.trim();
    if (ini && fi && ini > fi) {
      setErrorFiltroCargas('La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }
    setFiltroAplicadoCargas({
      inicio: ini || undefined,
      fin: fi || undefined,
    });
  };

  // Gráfico peso
  const medicionesOrdenadas = useMemo(() => {
    return Array.isArray(mediciones)
      ? [...mediciones].sort((a, b) => a.fecha.localeCompare(b.fecha))
      : [];
  }, [mediciones]);

  const datosGraficoPeso = useMemo(() => {
    if (medicionesOrdenadas.length === 0) return null;
    const pesos = medicionesOrdenadas.map((m) => m.pesoKg);
    const minPeso = Math.min(...pesos);
    const maxPeso = Math.max(...pesos);
    const margen = minPeso === maxPeso ? 5 : (maxPeso - minPeso) * 0.15;
    const yMin = Math.max(0, minPeso - margen);
    const yMax = maxPeso + margen;
    return { minPeso, maxPeso, yMin, yMax };
  }, [medicionesOrdenadas]);

  // Gráfico cargas
  const datosGraficoCargas = useMemo(() => {
    if (!resultadoCargas || resultadoCargas.puntos.length < 2) return null;
    const cargas = resultadoCargas.puntos.map((p) => p.cargaMaximaKg);
    const minCarga = Math.min(...cargas);
    const maxCarga = Math.max(...cargas);
    const margen = minCarga === maxCarga ? 5 : (maxCarga - minCarga) * 0.15;
    const yMin = Math.max(0, minCarga - margen);
    const yMax = maxCarga + margen;
    return { minCarga, maxCarga, yMin, yMax };
  }, [resultadoCargas]);

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-seguimiento-alumno"
      data-testid="seccion-profesor-seguimiento-alumno"
    >
      <header className="section-header">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <div className="badge-system">Profesor • Seguimiento de Alumno</div>
            <h1 id="titulo-seguimiento-alumno">Evolución de {alumno.nombre}</h1>
            <p className="subtitle">
              Correo: <strong>{alumno.correo}</strong> — Modo consulta (solo lectura).
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onVolver}
            data-testid="btn-volver-mis-alumnos"
          >
            ← Volver a Mis Alumnos
          </button>
        </div>
      </header>

      {errorGlobal && (
        <div className="alert alert-error" role="alert">
          {errorGlobal}
        </div>
      )}

      {/* Selector de subpestaña */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '0.5rem',
        }}
      >
        <button
          type="button"
          className={`btn ${subpestaña === 'peso' ? 'btn-primary' : 'btn-outline'} btn-sm`}
          onClick={() => setSubpestaña('peso')}
          data-testid="tab-profesor-peso"
        >
          Peso corporal
        </button>
        <button
          type="button"
          className={`btn ${subpestaña === 'cargas' ? 'btn-primary' : 'btn-outline'} btn-sm`}
          onClick={() => setSubpestaña('cargas')}
          data-testid="tab-profesor-cargas"
        >
          Evolución de cargas
        </button>
        <button
          type="button"
          className={`btn ${subpestaña === 'wellness' ? 'btn-primary' : 'btn-outline'} btn-sm`}
          onClick={() => {
            setSubpestaña('wellness');
            cargarSesionesWellness();
          }}
          data-testid="tab-profesor-wellness"
        >
          Bienestar / Wellness
        </button>
      </div>

      {/* VISTA 1: PESO CORPORAL (SOLO LECTURA) */}
      {subpestaña === 'peso' && (
        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h2>Filtro de fechas</h2>
            <form
              onSubmit={aplicarFiltroPeso}
              style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}
            >
              <div className="form-field" style={{ margin: 0 }}>
                <label htmlFor="prof-filtro-inicio-peso">Desde</label>
                <input
                  id="prof-filtro-inicio-peso"
                  type="date"
                  value={filtroInicioPeso}
                  onChange={(e) => setFiltroInicioPeso(e.target.value)}
                />
              </div>
              <div className="form-field" style={{ margin: 0 }}>
                <label htmlFor="prof-filtro-fin-peso">Hasta</label>
                <input
                  id="prof-filtro-fin-peso"
                  type="date"
                  value={filtroFinPeso}
                  onChange={(e) => setFiltroFinPeso(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-secondary btn-sm">
                Filtrar
              </button>
            </form>
            {errorFiltroPeso && (
              <div className="alert alert-error" style={{ marginTop: '0.5rem' }}>
                {errorFiltroPeso}
              </div>
            )}
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h2>Evolución de peso corporal</h2>
            {cargandoMediciones ? (
              <p className="status-loading">Cargando mediciones...</p>
            ) : medicionesOrdenadas.length === 0 ? (
              <div className="alert alert-info">
                Sin registros de peso corporal registrados por el alumno.
              </div>
            ) : medicionesOrdenadas.length === 1 ? (
              <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                <strong>Un único registro disponible:</strong> {medicionesOrdenadas[0].fecha} —{' '}
                {medicionesOrdenadas[0].pesoTexto}
              </div>
            ) : datosGraficoPeso ? (
              <div style={{ overflowX: 'auto', padding: '0.5rem 0' }}>
                <svg
                  viewBox="0 0 600 240"
                  style={{ width: '100%', maxHeight: '260px' }}
                  role="img"
                  aria-label="Gráfico de peso"
                >
                  <line x1="50" y1="20" x2="570" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="50" y1="110" x2="570" y2="110" stroke="#e2e8f0" strokeDasharray="3 3" />
                  <line x1="50" y1="200" x2="570" y2="200" stroke="#cbd5e1" />
                  <text x="40" y="25" textAnchor="end" fontSize="11" fill="#64748b">
                    {datosGraficoPeso.yMax.toFixed(1)} kg
                  </text>
                  <text x="40" y="205" textAnchor="end" fontSize="11" fill="#64748b">
                    {datosGraficoPeso.yMin.toFixed(1)} kg
                  </text>
                  {(() => {
                    const total = medicionesOrdenadas.length;
                    const anchoUtil = 520;
                    const altoUtil = 180;
                    const rangoY = datosGraficoPeso.yMax - datosGraficoPeso.yMin || 1;
                    const puntosCoord = medicionesOrdenadas.map((m, idx) => ({
                      x: 50 + (idx / (total - 1)) * anchoUtil,
                      y: 200 - ((m.pesoKg - datosGraficoPeso.yMin) / rangoY) * altoUtil,
                      m,
                    }));
                    const polylineStr = puntosCoord.map((p) => `${p.x},${p.y}`).join(' ');
                    return (
                      <>
                        <polyline
                          fill="none"
                          stroke="#2563eb"
                          strokeWidth="2.5"
                          points={polylineStr}
                        />
                        {puntosCoord.map((p) => (
                          <g key={p.m.id}>
                            <circle cx={p.x} cy={p.y} r="4" fill="#2563eb" />
                            <text
                              x={p.x}
                              y={p.y - 7}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#1e293b"
                            >
                              {p.m.pesoKg.toFixed(2)}
                            </text>
                            <text x={p.x} y="218" textAnchor="middle" fontSize="10" fill="#64748b">
                              {(p.m.fecha || '').slice(5)}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>
            ) : null}
          </div>

          <div className="card">
            <h2>Historial de registros</h2>
            {medicionesOrdenadas.length === 0 ? (
              <p className="card-helper">El alumno no tiene mediciones registradas.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th scope="col">Fecha</th>
                      <th scope="col">Peso registrado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {medicionesOrdenadas.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <strong>{m.fecha}</strong>
                        </td>
                        <td>{m.pesoTexto}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VISTA 2: EVOLUCIÓN DE CARGAS */}
      {subpestaña === 'cargas' && (
        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h2>Seleccionar ejercicio</h2>
            {cargandoEjercicios ? (
              <p className="status-loading">Cargando ejercicios...</p>
            ) : ejercicios.length === 0 ? (
              <div className="alert alert-info">No hay ejercicios registrados en el catálogo.</div>
            ) : (
              <form onSubmit={aplicarFiltroCargas}>
                <div className="form-field">
                  <label htmlFor="prof-selector-ejercicio">Ejercicio</label>
                  <select
                    id="prof-selector-ejercicio"
                    value={ejercicioSeleccionadoId}
                    onChange={(e) => setEjercicioSeleccionadoId(e.target.value)}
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
                    <label htmlFor="prof-filtro-inicio-cargas">Desde</label>
                    <input
                      id="prof-filtro-inicio-cargas"
                      type="date"
                      value={filtroInicioCargas}
                      onChange={(e) => setFiltroInicioCargas(e.target.value)}
                    />
                  </div>
                  <div className="form-field" style={{ margin: 0 }}>
                    <label htmlFor="prof-filtro-fin-cargas">Hasta</label>
                    <input
                      id="prof-filtro-fin-cargas"
                      type="date"
                      value={filtroFinCargas}
                      onChange={(e) => setFiltroFinCargas(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-secondary btn-sm">
                    Filtrar
                  </button>
                </div>
                {errorFiltroCargas && (
                  <div className="alert alert-error" style={{ marginTop: '0.5rem' }}>
                    {errorFiltroCargas}
                  </div>
                )}
              </form>
            )}
          </div>

          {cargandoCargas ? (
            <div className="card">
              <p className="status-loading">Consultando cargas...</p>
            </div>
          ) : resultadoCargas ? (
            <div className="card">
              <h2>{resultadoCargas.nombreEjercicio}</h2>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <span className="badge-system">
                  {formatearConvencion(resultadoCargas.convencionCarga)}
                </span>
                {resultadoCargas.admiteCarga && (
                  <span
                    className="badge-system"
                    style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}
                  >
                    Unidad: kg
                  </span>
                )}
              </div>

              {resultadoCargas.estado === 'NO_APLICA' && (
                <div className="alert alert-info">
                  <strong>No aplica evolución de cargas:</strong> Ejercicio sin carga externa.
                </div>
              )}

              {resultadoCargas.estado === 'SIN_REGISTROS' && (
                <div className="alert alert-info">
                  <strong>Sin registros:</strong> No se encontraron sesiones finalizadas con series
                  realizadas.
                </div>
              )}

              {resultadoCargas.estado === 'UN_PUNTO' && resultadoCargas.puntos.length === 1 && (
                <div
                  style={{
                    padding: '1rem',
                    textAlign: 'center',
                    backgroundColor: '#f8fafc',
                    borderRadius: '6px',
                  }}
                >
                  Un único punto registrado:{' '}
                  <strong>{resultadoCargas.puntos[0].cargaMaximaKg.toFixed(2)} kg</strong> (
                  {resultadoCargas.puntos[0].fecha} - {resultadoCargas.puntos[0].nombreDia})
                </div>
              )}

              {resultadoCargas.estado === 'HISTORIAL' && datosGraficoCargas && (
                <div>
                  <div style={{ overflowX: 'auto', padding: '0.5rem 0' }}>
                    <svg
                      viewBox="0 0 600 240"
                      style={{ width: '100%', maxHeight: '260px' }}
                      role="img"
                      aria-label="Gráfico de cargas"
                    >
                      <line
                        x1="50"
                        y1="20"
                        x2="570"
                        y2="20"
                        stroke="#e2e8f0"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1="50"
                        y1="110"
                        x2="570"
                        y2="110"
                        stroke="#e2e8f0"
                        strokeDasharray="3 3"
                      />
                      <line x1="50" y1="200" x2="570" y2="200" stroke="#cbd5e1" />
                      <text x="40" y="25" textAnchor="end" fontSize="11" fill="#64748b">
                        {datosGraficoCargas.yMax.toFixed(1)} kg
                      </text>
                      <text x="40" y="205" textAnchor="end" fontSize="11" fill="#64748b">
                        {datosGraficoCargas.yMin.toFixed(1)} kg
                      </text>
                      {(() => {
                        const total = resultadoCargas.puntos.length;
                        const anchoUtil = 520;
                        const altoUtil = 180;
                        const rangoY = datosGraficoCargas.yMax - datosGraficoCargas.yMin || 1;
                        const puntosCoord = resultadoCargas.puntos.map((p, idx) => ({
                          x: 50 + (idx / (total - 1)) * anchoUtil,
                          y:
                            200 - ((p.cargaMaximaKg - datosGraficoCargas.yMin) / rangoY) * altoUtil,
                          p,
                        }));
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
                                <circle cx={c.x} cy={c.y} r="4.5" fill="#059669" />
                                <text
                                  x={c.x}
                                  y={c.y - 7}
                                  textAnchor="middle"
                                  fontSize="10"
                                  fill="#1e293b"
                                >
                                  {c.p.cargaMaximaKg.toFixed(2)}
                                </text>
                                <text
                                  x={c.x}
                                  y="218"
                                  textAnchor="middle"
                                  fontSize="10"
                                  fill="#64748b"
                                >
                                  {(c.p.fecha || '').slice(5)}
                                </text>
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>

                  <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
                    <table className="data-table" style={{ width: '100%' }}>
                      <thead>
                        <tr>
                          <th>Fecha y hora</th>
                          <th>Sesión</th>
                          <th>Carga máxima registrada</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resultadoCargas.puntos.map((p: PuntoEvolucionCargaDto) => (
                          <tr key={p.sesionId}>
                            <td>
                              <strong>{p.fecha}</strong> ({p.hora})
                            </td>
                            <td>{p.nombreDia}</td>
                            <td>
                              <strong>{p.cargaMaximaKg.toFixed(2)} kg</strong> (
                              {formatearConvencion(p.convencionCarga)})
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* VISTA 3: BIENESTAR / WELLNESS (MCLEAN ET AL. 2010) */}
      {subpestaña === 'wellness' && (
        <div data-testid="profesor-seguimiento-wellness-section">
          {cargandoWellness ? (
            <p className="empty-state">Cargando registros de bienestar...</p>
          ) : sesionesWellness.length === 0 ? (
            <div className="card empty-state" data-testid="wellness-sin-registros">
              <p>El alumno aún no ha completado encuestas Wellness previas a sus entrenamientos.</p>
            </div>
          ) : (
            <div className="form-stack">
              {/* Tarjetas resumen de bienestar */}
              {(() => {
                const promedioTotal = Number(
                  (
                    sesionesWellness.reduce((acc, s) => acc + (s.wellness?.promedio ?? 0), 0) /
                    sesionesWellness.length
                  ).toFixed(2),
                );
                const ultimo = sesionesWellness[0]?.wellness;
                const alertaUltimo = ultimo ? formatearNivelAlerta(ultimo.nivelAlerta) : null;

                return (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '1rem',
                      marginBottom: '1rem',
                    }}
                  >
                    <div className="card" style={{ padding: '1rem' }}>
                      <span className="card-helper">Total de entrenamientos monitoreados</span>
                      <h3 style={{ margin: '0.25rem 0 0 0', color: '#1e293b' }}>
                        {sesionesWellness.length} registro(s)
                      </h3>
                    </div>

                    <div className="card" style={{ padding: '1rem' }}>
                      <span className="card-helper">Promedio histórico de bienestar</span>
                      <h3 style={{ margin: '0.25rem 0 0 0', color: '#1e293b' }}>
                        {promedioTotal.toFixed(2)} / 5.00
                      </h3>
                    </div>

                    {alertaUltimo && ultimo && (
                      <div
                        className="card"
                        style={{
                          padding: '1rem',
                          backgroundColor: alertaUltimo.bgColor,
                          borderColor: alertaUltimo.color,
                        }}
                      >
                        <span className="card-helper">
                          Último estado ({ultimo.promedio.toFixed(2)} / 5)
                        </span>
                        <h3 style={{ margin: '0.25rem 0 0 0', color: alertaUltimo.color }}>
                          {alertaUltimo.icono} {alertaUltimo.etiqueta}
                        </h3>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Tabla detallada de encuestas Wellness */}
              <div className="card" style={{ overflowX: 'auto' }}>
                <h3>Historial de Monitoreo Wellness</h3>
                <p className="card-helper">
                  Resultados del cuestionario de 5 dimensiones completado por el alumno antes de
                  cada entrenamiento.
                </p>

                <table
                  className="data-table"
                  style={{ width: '100%' }}
                  data-testid="tabla-wellness-profesor"
                >
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Sesión</th>
                      <th>Fatiga</th>
                      <th>Sueño</th>
                      <th>Dolor</th>
                      <th>Estrés</th>
                      <th>Ánimo</th>
                      <th>Promedio</th>
                      <th>Semáforo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sesionesWellness.map((s) => {
                      const w = s.wellness!;
                      const alerta = formatearNivelAlerta(w.nivelAlerta);
                      return (
                        <tr key={s.id} data-testid={`fila-wellness-${s.id}`}>
                          <td>{new Date(w.registradaEn).toLocaleString('es-AR')}</td>
                          <td>
                            <strong>{s.nombreDia}</strong>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              {s.nombrePlan}
                            </div>
                          </td>
                          <td title={w.fatigaTexto}>
                            <strong>{w.fatiga}</strong> ({w.fatigaTexto})
                          </td>
                          <td title={w.calidadSuenoTexto}>
                            <strong>{w.calidadSueno}</strong> ({w.calidadSuenoTexto})
                          </td>
                          <td title={w.dolorMuscularTexto}>
                            <strong>{w.dolorMuscular}</strong> ({w.dolorMuscularTexto})
                          </td>
                          <td title={w.nivelEstresTexto}>
                            <strong>{w.nivelEstres}</strong> ({w.nivelEstresTexto})
                          </td>
                          <td title={w.estadoAnimicoTexto}>
                            <strong>{w.estadoAnimico}</strong> ({w.estadoAnimicoTexto})
                          </td>
                          <td>
                            <strong>{w.promedio.toFixed(2)}</strong> / 5
                          </td>
                          <td>
                            <span
                              className="status-pill"
                              style={{
                                backgroundColor: alerta.bgColor,
                                color: alerta.color,
                                border: `1px solid ${alerta.color}`,
                                fontWeight: 700,
                              }}
                            >
                              {alerta.icono} {w.nivelAlerta}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
