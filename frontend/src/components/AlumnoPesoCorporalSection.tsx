import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { apiMediciones, MedicionCorporalDto } from '../services/api';

function obtenerFechaHoyIsoLocal(): string {
  const d = new Date();
  const anio = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

export const AlumnoPesoCorporalSection: React.FC = () => {
  const [mediciones, setMediciones] = useState<MedicionCorporalDto[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  // Filtro de fechas para el gráfico y listado
  const [filtroInicio, setFiltroInicio] = useState<string>('');
  const [filtroFin, setFiltroFin] = useState<string>('');
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null);

  // Formulario alta
  const [fechaRegistro, setFechaRegistro] = useState<string>(obtenerFechaHoyIsoLocal());
  const [pesoKgRegistro, setPesoKgRegistro] = useState<string>('');
  const [enviandoRegistro, setEnviandoRegistro] = useState<boolean>(false);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [sugerirEdicionId, setSugerirEdicionId] = useState<string | null>(null);

  // Estado de edición
  const [medicionEnEdicion, setMedicionEnEdicion] = useState<MedicionCorporalDto | null>(null);
  const [fechaEdicion, setFechaEdicion] = useState<string>('');
  const [pesoKgEdicion, setPesoKgEdicion] = useState<string>('');
  const [enviandoEdicion, setEnviandoEdicion] = useState<boolean>(false);
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);

  // Estado de confirmación de eliminación
  const [medicionAEliminar, setMedicionAEliminar] = useState<MedicionCorporalDto | null>(null);
  const [eliminando, setEliminando] = useState<boolean>(false);

  const cargarMediciones = useCallback(async (inicio?: string, fin?: string) => {
    setCargando(true);
    setErrorGlobal(null);
    try {
      const datos = await apiMediciones.listarMisMediciones(inicio, fin);
      setMediciones(datos);
    } catch (err) {
      setErrorGlobal(err instanceof Error ? err.message : 'Error al cargar mediciones de peso.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarMediciones();
  }, [cargarMediciones]);

  const aplicarFiltro = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFiltro(null);
    const ini = filtroInicio.trim();
    const fi = filtroFin.trim();

    if (ini && fi && ini > fi) {
      setErrorFiltro('La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }

    cargarMediciones(ini || undefined, fi || undefined);
  };

  const limpiarFiltro = () => {
    setFiltroInicio('');
    setFiltroFin('');
    setErrorFiltro(null);
    cargarMediciones();
  };

  const manejarRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFormulario(null);
    setMensajeExito(null);
    setSugerirEdicionId(null);

    const fecha = fechaRegistro.trim();
    if (!fecha) {
      setErrorFormulario('Debe especificar una fecha.');
      return;
    }

    const pesoNum = Number(pesoKgRegistro);
    if (isNaN(pesoNum) || pesoNum <= 0) {
      setErrorFormulario('El peso corporal debe ser un número positivo mayor a cero.');
      return;
    }

    const partes = pesoKgRegistro.split('.');
    if (partes.length === 2 && partes[1].length > 2) {
      setErrorFormulario('El peso corporal admite como máximo dos decimales sin redondeo.');
      return;
    }

    setEnviandoRegistro(true);
    try {
      await apiMediciones.registrarMiMedicion({
        fecha,
        pesoKg: pesoNum,
      });
      setMensajeExito('Medición de peso corporal registrada exitosamente.');
      setPesoKgRegistro('');
      await cargarMediciones(filtroInicio || undefined, filtroFin || undefined);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar la medición.';
      setErrorFormulario(msg);
      // Si ya existe medición para esa fecha, buscar si la tenemos en lista para ofrecer editarla
      const existente = mediciones.find((m) => m.fecha === fecha);
      if (existente) {
        setSugerirEdicionId(existente.id);
      }
    } finally {
      setEnviandoRegistro(false);
    }
  };

  const iniciarEdicion = (med: MedicionCorporalDto) => {
    setMedicionEnEdicion(med);
    setFechaEdicion(med.fecha);
    setPesoKgEdicion(String(med.pesoKg));
    setErrorEdicion(null);
    setErrorFormulario(null);
    setMensajeExito(null);
  };

  const cancelarEdicion = () => {
    setMedicionEnEdicion(null);
    setErrorEdicion(null);
  };

  const guardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicionEnEdicion) return;

    setErrorEdicion(null);
    const fecha = fechaEdicion.trim();
    if (!fecha) {
      setErrorEdicion('Debe especificar una fecha.');
      return;
    }

    const pesoNum = Number(pesoKgEdicion);
    if (isNaN(pesoNum) || pesoNum <= 0) {
      setErrorEdicion('El peso corporal debe ser un número positivo mayor a cero.');
      return;
    }

    const partes = pesoKgEdicion.split('.');
    if (partes.length === 2 && partes[1].length > 2) {
      setErrorEdicion('El peso corporal admite como máximo dos decimales sin redondeo.');
      return;
    }

    setEnviandoEdicion(true);
    try {
      await apiMediciones.editarMiMedicion(medicionEnEdicion.id, {
        fecha,
        pesoKg: pesoNum,
      });
      setMensajeExito('Medición corregida exitosamente.');
      setMedicionEnEdicion(null);
      await cargarMediciones(filtroInicio || undefined, filtroFin || undefined);
    } catch (err) {
      setErrorEdicion(err instanceof Error ? err.message : 'Error al editar la medición.');
    } finally {
      setEnviandoEdicion(false);
    }
  };

  const confirmarEliminar = async () => {
    if (!medicionAEliminar) return;
    setEliminando(true);
    setErrorGlobal(null);
    try {
      await apiMediciones.eliminarMiMedicion(medicionAEliminar.id);
      setMensajeExito('Medición eliminada correctamente.');
      setMedicionAEliminar(null);
      await cargarMediciones(filtroInicio || undefined, filtroFin || undefined);
    } catch (err) {
      setErrorGlobal(err instanceof Error ? err.message : 'Error al eliminar la medición.');
    } finally {
      setEliminando(false);
    }
  };

  // Calcular puntos para el gráfico SVG
  const medicionesOrdenadas = useMemo(() => {
    return [...mediciones].sort((a, b) => a.fecha.localeCompare(b.fecha));
  }, [mediciones]);

  const datosGrafico = useMemo(() => {
    if (medicionesOrdenadas.length === 0) return null;
    const pesos = medicionesOrdenadas.map((m) => m.pesoKg);
    const minPeso = Math.min(...pesos);
    const maxPeso = Math.max(...pesos);
    const margen = minPeso === maxPeso ? 5 : (maxPeso - minPeso) * 0.15;
    const yMin = Math.max(0, minPeso - margen);
    const yMax = maxPeso + margen;
    return { minPeso, maxPeso, yMin, yMax };
  }, [medicionesOrdenadas]);

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-peso-corporal"
      data-testid="seccion-peso-corporal"
    >
      <header className="section-header">
        <div className="badge-system">Seguimiento • HU-08</div>
        <h1 id="titulo-peso-corporal">Registro de Peso Corporal</h1>
        <p className="subtitle">
          Registrá, consultá y gestioná tus mediciones corporales para evaluar tu evolución en el
          tiempo.
        </p>
      </header>

      {errorGlobal && (
        <div className="alert alert-error" role="alert" data-testid="alerta-error-peso">
          {errorGlobal}
        </div>
      )}

      {mensajeExito && (
        <div className="alert alert-exito" role="status" data-testid="alerta-exito-peso">
          {mensajeExito}
        </div>
      )}

      {/* Formulario de registro */}
      <div className="card form-stack admin-form-card">
        <div className="card-heading-group">
          <h2>Nueva medición</h2>
          <p className="card-helper">
            Podés registrar una medición por fecha (en kilogramos, hasta 2 decimales).
          </p>
        </div>
        <form onSubmit={manejarRegistrar} className="form-stack" noValidate data-testid="form-registrar-peso">
          {errorFormulario && (
            <div className="alert alert-error" role="alert" data-testid="error-form-peso">
              <span>{errorFormulario}</span>
              {sugerirEdicionId && (
                <div className="peso-duplicado-action">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      const m = mediciones.find((x) => x.id === sugerirEdicionId);
                      if (m) iniciarEdicion(m);
                    }}
                    data-testid="btn-sugerir-edicion"
                  >
                    Editar la medición existente de esta fecha
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="peso-form-grid">
            <div className="form-field">
              <label htmlFor="input-fecha-peso">Fecha de la medición</label>
              <input
                id="input-fecha-peso"
                type="date"
                value={fechaRegistro}
                onChange={(e) => setFechaRegistro(e.target.value)}
                disabled={enviandoRegistro}
                required
                data-testid="input-fecha-peso"
              />
            </div>

            <div className="form-field">
              <label htmlFor="input-valor-peso">Peso (kg)</label>
              <input
                id="input-valor-peso"
                type="number"
                step="0.01"
                min="0.01"
                max="999.99"
                placeholder="Ej. 75.50"
                value={pesoKgRegistro}
                onChange={(e) => setPesoKgRegistro(e.target.value)}
                disabled={enviandoRegistro}
                required
                data-testid="input-valor-peso"
              />
            </div>
          </div>

          <div className="form-actions peso-form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={enviandoRegistro}
              data-testid="btn-guardar-peso"
            >
              {enviandoRegistro ? 'Guardando...' : 'Registrar medición'}
            </button>
          </div>
        </form>
      </div>

      {/* Modal / formulario de edición */}
      {medicionEnEdicion && (
        <div
          className="card form-stack edit-card"
          data-testid="card-editar-peso"
        >
          <div className="card-heading-group">
            <div className="list-header">
              <h2>Editar medición</h2>
              <span className="status-pill pill-info">Edición</span>
            </div>
          </div>
          <form onSubmit={guardarEdicion} className="form-stack" noValidate data-testid="form-editar-peso">
            {errorEdicion && (
              <div className="alert alert-error" role="alert" data-testid="error-edicion-peso">
                {errorEdicion}
              </div>
            )}

            <div className="peso-form-grid">
              <div className="form-field">
                <label htmlFor="edit-fecha-peso">Fecha</label>
                <input
                  id="edit-fecha-peso"
                  type="date"
                  value={fechaEdicion}
                  onChange={(e) => setFechaEdicion(e.target.value)}
                  disabled={enviandoEdicion}
                  required
                  data-testid="edit-fecha-peso"
                />
              </div>

              <div className="form-field">
                <label htmlFor="edit-valor-peso">Peso (kg)</label>
                <input
                  id="edit-valor-peso"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="999.99"
                  value={pesoKgEdicion}
                  onChange={(e) => setPesoKgEdicion(e.target.value)}
                  disabled={enviandoEdicion}
                  required
                  data-testid="edit-valor-peso"
                />
              </div>
            </div>

            <div className="form-actions peso-form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={enviandoEdicion}
                data-testid="btn-confirmar-edicion-peso"
              >
                {enviandoEdicion ? 'Guardando...' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={cancelarEdicion}
                disabled={enviandoEdicion}
                data-testid="btn-cancelar-edicion-peso"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Diálogo accesible de confirmación de eliminación */}
      {medicionAEliminar && (
        <div
          className="card confirm-banner confirm-banner-danger"
          role="dialog"
          aria-labelledby="titulo-dialogo-eliminar"
          data-testid="dialogo-eliminar-peso"
        >
          <div className="confirm-banner-body">
            <h2 id="titulo-dialogo-eliminar" className="confirm-danger-title">
              Confirmar eliminación
            </h2>
            <p>
              ¿Estás seguro de que deseás eliminar la medición de{' '}
              <strong>{medicionAEliminar.pesoTexto}</strong> del día{' '}
              <strong>{medicionAEliminar.fecha}</strong>?
            </p>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirmarEliminar}
              disabled={eliminando}
              data-testid="btn-confirmar-eliminar-peso"
            >
              {eliminando ? 'Eliminando...' : 'Eliminar medición'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setMedicionAEliminar(null)}
              disabled={eliminando}
              data-testid="btn-cancelar-eliminar-peso"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Gráfico y Evolución */}
      <div className="card form-stack">
        <h2>Evolución de peso corporal</h2>

        {/* Filtro de intervalo */}
        <form
          onSubmit={aplicarFiltro}
          className="form-stack"
          data-testid="form-filtro-peso"
        >
          {errorFiltro && (
            <div className="alert alert-error" role="alert" data-testid="error-filtro-peso">
              {errorFiltro}
            </div>
          )}
          <div className="seguimiento-filter-row">
            <div className="form-field seguimiento-date-field">
              <label htmlFor="filtro-inicio">Desde</label>
              <input
                id="filtro-inicio"
                type="date"
                value={filtroInicio}
                onChange={(e) => setFiltroInicio(e.target.value)}
                data-testid="filtro-inicio-peso"
              />
            </div>
            <div className="form-field seguimiento-date-field">
              <label htmlFor="filtro-fin">Hasta</label>
              <input
                id="filtro-fin"
                type="date"
                value={filtroFin}
                onChange={(e) => setFiltroFin(e.target.value)}
                data-testid="filtro-fin-peso"
              />
            </div>
            <button
              type="submit"
              className="btn btn-secondary btn-sm"
              data-testid="btn-aplicar-filtro-peso"
            >
              Filtrar
            </button>
            {(filtroInicio || filtroFin) && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={limpiarFiltro}
                data-testid="btn-limpiar-filtro-peso"
              >
                Limpiar filtro
              </button>
            )}
          </div>
        </form>

        {cargando ? (
          <p className="empty-state">Cargando mediciones...</p>
        ) : medicionesOrdenadas.length === 0 ? (
          <div className="alert alert-info" role="status" data-testid="sin-registros-peso">
            Sin registros de peso corporal para el período seleccionado.
          </div>
        ) : medicionesOrdenadas.length === 1 ? (
          <div
            className="single-point-card"
            data-testid="grafico-unico-punto-peso"
          >
            <div className="single-point-title">Un único registro disponible</div>
            <p className="single-point-meta">
              Fecha: <strong>{medicionesOrdenadas[0].fecha}</strong> — Peso:{' '}
              <strong>{medicionesOrdenadas[0].pesoTexto}</strong>
            </p>
          </div>
        ) : datosGrafico ? (
          <div
            className="svg-chart-container"
            data-testid="contenedor-grafico-peso"
          >
            <svg
              viewBox="0 0 600 240"
              className="svg-chart"
              role="img"
              aria-label="Gráfico de evolución de peso corporal"
              data-testid="svg-grafico-peso"
            >
              <defs>
                <linearGradient id="alumnoPesoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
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

              {/* Polilínea de conexión */}
              {(() => {
                const total = medicionesOrdenadas.length;
                const anchoUtil = 516;
                const altoUtil = 180;
                const rangoY = datosGrafico.yMax - datosGrafico.yMin || 1;

                const puntosCoord = medicionesOrdenadas.map((m, idx) => {
                  const x = 56 + (idx / (total - 1)) * anchoUtil;
                  const y = 200 - ((m.pesoKg - datosGrafico.yMin) / rangoY) * altoUtil;
                  return { x, y, m };
                });

                const polylineStr = puntosCoord.map((p) => `${p.x},${p.y}`).join(' ');
                const areaStr = `56,200 ${polylineStr} ${puntosCoord[puntosCoord.length - 1].x},200`;

                return (
                  <>
                    <polygon points={areaStr} fill="url(#alumnoPesoAreaGrad)" />
                    <polyline
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylineStr}
                    />
                    {puntosCoord.map((p) => (
                      <g key={p.m.id}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r="4.5"
                          fill="#2563eb"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                        <text
                          x={p.x}
                          y={p.y - 9}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#0f172a"
                        >
                          {p.m.pesoKg.toFixed(2)}
                        </text>
                        <text x={p.x} y="220" textAnchor="middle" fontSize="10" fill="#64748b">
                          {p.m.fecha.slice(5)}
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

      {/* Tabla listado histórico */}
      <div className="card form-stack">
        <h2>Historial de mediciones</h2>
        {cargando ? (
          <p className="empty-state">Cargando mediciones...</p>
        ) : medicionesOrdenadas.length === 0 ? (
          <p className="card-helper" data-testid="tabla-vacia-peso">
            No hay mediciones registradas.
          </p>
        ) : (
          <div className="data-table-wrapper">
            <table
              className="data-table"
              data-testid="tabla-mediciones-peso"
            >
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Peso registrado</th>
                  <th scope="col" className="col-actions-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {medicionesOrdenadas.map((m) => (
                  <tr key={m.id} data-testid={`fila-medicion-${m.id}`}>
                    <td>
                      <strong>{m.fecha}</strong>
                    </td>
                    <td>{m.pesoTexto}</td>
                    <td className="col-actions-right">
                      <div className="table-actions-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => iniciarEdicion(m)}
                          data-testid={`btn-editar-${m.id}`}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm btn-danger-outline"
                          onClick={() => setMedicionAEliminar(m)}
                          data-testid={`btn-eliminar-${m.id}`}
                        >
                          Eliminar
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
    </section>
  );
};
