import React, { useState, useEffect, useCallback } from 'react';
import {
  apiIdentidad,
  ConvencionCarga,
  EjercicioCatalogoDto,
  ErrorApi,
  ModalidadEjercicio,
} from '../services/api';

interface ProfesorCatalogoEjerciciosSectionProps {
  onSesionExpirada: (mensaje?: string) => void;
}

export function formatearModalidad(modalidad: ModalidadEjercicio): string {
  return modalidad === 'REPETICIONES' ? 'Repeticiones' : 'Tiempo';
}

export function formatearConvencionCarga(
  admiteCarga: boolean,
  convencion: ConvencionCarga | null,
): string {
  if (!admiteCarga || !convencion) {
    return 'Sin carga externa';
  }
  switch (convencion) {
    case 'TOTAL':
      return 'Carga total';
    case 'POR_MANCUERNA':
      return 'Por mancuerna';
    case 'MAQUINA':
      return 'Máquina / polea';
  }
}

export const ProfesorCatalogoEjerciciosSection: React.FC<
  ProfesorCatalogoEjerciciosSectionProps
> = ({ onSesionExpirada }) => {
  const [ejercicios, setEjercicios] = useState<EjercicioCatalogoDto[]>([]);
  const [gruposMusculares, setGruposMusculares] = useState<string[]>([]);
  const [cargandoLista, setCargandoLista] = useState<boolean>(true);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [avisoOperacion, setAvisoOperacion] = useState<{
    tipo: 'exito' | 'error' | 'info';
    texto: string;
  } | null>(null);

  // Filtros de búsqueda (HU-03 / MCA-03.2)
  const [busquedaInput, setBusquedaInput] = useState<string>('');
  const [busquedaAplicada, setBusquedaAplicada] = useState<string>('');
  const [grupoFiltro, setGrupoFiltro] = useState<string>('');

  // Estado formulario creación (HU-03 / MCA-03.1)
  const [nombreNuevo, setNombreNuevo] = useState<string>('');
  const [grupoNuevo, setGrupoNuevo] = useState<string>('');
  const [modalidadNueva, setModalidadNueva] = useState<ModalidadEjercicio>('REPETICIONES');
  const [admiteCargaNueva, setAdmiteCargaNueva] = useState<boolean>(true);
  const [convencionCargaNueva, setConvencionCargaNueva] = useState<ConvencionCarga>('TOTAL');
  const [indicacionesNuevas, setIndicacionesNuevas] = useState<string>('');
  const [urlVideoNueva, setUrlVideoNueva] = useState<string>('');
  const [creandoEjercicio, setCreandoEjercicio] = useState<boolean>(false);

  // Estado edición (HU-03 / MCA-03.3 / MCA-03.4 / MR-05)
  const [ejercicioEditando, setEjercicioEditando] = useState<EjercicioCatalogoDto | null>(null);
  const [nombreEdicion, setNombreEdicion] = useState<string>('');
  const [grupoEdicion, setGrupoEdicion] = useState<string>('');
  const [modalidadEdicion, setModalidadEdicion] = useState<ModalidadEjercicio>('REPETICIONES');
  const [admiteCargaEdicion, setAdmiteCargaEdicion] = useState<boolean>(true);
  const [convencionCargaEdicion, setConvencionCargaEdicion] = useState<ConvencionCarga>('TOTAL');
  const [indicacionesEdicion, setIndicacionesEdicion] = useState<string>('');
  const [urlVideoEdicion, setUrlVideoEdicion] = useState<string>('');
  const [guardandoEdicion, setGuardandoEdicion] = useState<boolean>(false);
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);

  // Vista de detalle y previsualización de video bajo demanda (MCA-03.1 / MR-06)
  const [ejercicioDetalle, setEjercicioDetalle] = useState<EjercicioCatalogoDto | null>(null);
  const [reproductorVisible, setReproductorVisible] = useState<boolean>(false);

  // Confirmación antes de desactivar (MCA-03.5 / MR-05)
  const [confirmandoDesactivarId, setConfirmandoDesactivarId] = useState<string | null>(null);
  const [procesandoDesactivarId, setProcesandoDesactivarId] = useState<string | null>(null);

  const cargarCatalogo = useCallback(
    async (busqueda: string, grupo: string) => {
      setCargandoLista(true);
      setErrorLista(null);
      try {
        const res = await apiIdentidad.listarEjercicios({
          busqueda,
          grupoMuscular: grupo,
        });
        setEjercicios(res.ejercicios);
        setGruposMusculares(res.gruposMusculares);
      } catch (err) {
        if (err instanceof ErrorApi && err.status === 401) {
          onSesionExpirada('Su sesión ha expirado o su cuenta fue desactivada.');
          return;
        }
        setErrorLista(
          err instanceof Error ? err.message : 'No se pudo cargar el catálogo de ejercicios.',
        );
      } finally {
        setCargandoLista(false);
      }
    },
    [onSesionExpirada],
  );

  useEffect(() => {
    cargarCatalogo(busquedaAplicada, grupoFiltro);
  }, [cargarCatalogo, busquedaAplicada, grupoFiltro]);

  const manejarBuscarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusquedaAplicada(busquedaInput);
  };

  const limpiarFiltros = () => {
    setBusquedaInput('');
    setBusquedaAplicada('');
    setGrupoFiltro('');
  };

  const abrirDetalle = (ejercicio: EjercicioCatalogoDto) => {
    // Al abrir detalle, el reproductor comienza cerrado (carga bajo demanda)
    setReproductorVisible(false);
    setEjercicioDetalle(ejercicio);
  };

  const cerrarDetalle = () => {
    // Desmonta el reproductor inmediatamente deteniendo cualquier reproducción activa
    setReproductorVisible(false);
    setEjercicioDetalle(null);
  };

  const iniciarEdicion = (ejercicio: EjercicioCatalogoDto) => {
    setAvisoOperacion(null);
    setErrorEdicion(null);
    setReproductorVisible(false);
    setEjercicioEditando(ejercicio);
    setNombreEdicion(ejercicio.nombre);
    setGrupoEdicion(ejercicio.grupoMuscular);
    setModalidadEdicion(ejercicio.modalidad);
    setAdmiteCargaEdicion(ejercicio.admiteCarga);
    setConvencionCargaEdicion(ejercicio.convencionCarga ?? 'TOTAL');
    setIndicacionesEdicion(ejercicio.indicaciones ?? '');
    setUrlVideoEdicion(ejercicio.videoUrlExterna ?? '');
  };

  const cancelarEdicion = () => {
    setEjercicioEditando(null);
    setErrorEdicion(null);
    setNombreEdicion('');
    setGrupoEdicion('');
    setIndicacionesEdicion('');
    setUrlVideoEdicion('');
  };

  // Cierre accesible de modales con tecla Escape
  useEffect(() => {
    const manejarKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (ejercicioDetalle) {
          cerrarDetalle();
        } else if (ejercicioEditando && !guardandoEdicion) {
          cancelarEdicion();
        }
      }
    };
    window.addEventListener('keydown', manejarKeyDown);
    return () => window.removeEventListener('keydown', manejarKeyDown);
  }, [ejercicioDetalle, ejercicioEditando, guardandoEdicion]);

  const manejarCrearEjercicio = async (e: React.FormEvent) => {
    e.preventDefault();
    setAvisoOperacion(null);
    setCreandoEjercicio(true);

    try {
      const creado = await apiIdentidad.crearEjercicio({
        nombre: nombreNuevo,
        grupoMuscular: grupoNuevo,
        modalidad: modalidadNueva,
        admiteCarga: admiteCargaNueva,
        convencionCarga: admiteCargaNueva ? convencionCargaNueva : null,
        indicaciones: indicacionesNuevas,
        urlVideo: urlVideoNueva,
      });

      setNombreNuevo('');
      setGrupoNuevo('');
      setModalidadNueva('REPETICIONES');
      setAdmiteCargaNueva(true);
      setConvencionCargaNueva('TOTAL');
      setIndicacionesNuevas('');
      setUrlVideoNueva('');

      setAvisoOperacion({
        tipo: 'exito',
        texto: `Ejercicio "${creado.nombre}" registrado en el catálogo compartido.`,
      });

      await cargarCatalogo(busquedaAplicada, grupoFiltro);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado o su cuenta fue desactivada.');
        return;
      }
      setAvisoOperacion({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo crear el ejercicio.',
      });
    } finally {
      setCreandoEjercicio(false);
    }
  };

  const manejarGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ejercicioEditando) return;

    setAvisoOperacion(null);
    setErrorEdicion(null);
    setGuardandoEdicion(true);

    try {
      const actualizado = await apiIdentidad.editarEjercicio(ejercicioEditando.id, {
        nombre: nombreEdicion,
        grupoMuscular: grupoEdicion,
        modalidad: modalidadEdicion,
        admiteCarga: admiteCargaEdicion,
        convencionCarga: admiteCargaEdicion ? convencionCargaEdicion : null,
        indicaciones: indicacionesEdicion,
        urlVideo: urlVideoEdicion,
      });

      // 1. Actualización inmediata in-place en la lista local de ejercicios (sin recargar toda la página)
      setEjercicios((prev) =>
        prev.map((item) => (item.id === actualizado.id ? actualizado : item)),
      );

      // 2. Si el detalle del mismo ejercicio estaba abierto, actualizarlo in-place
      if (ejercicioDetalle?.id === actualizado.id) {
        setReproductorVisible(false);
        setEjercicioDetalle(actualizado);
      }

      // 3. Cerrar el modal de edición
      setEjercicioEditando(null);
      setErrorEdicion(null);

      // 4. Notificación de éxito
      setAvisoOperacion({
        tipo: 'exito',
        texto: `Ejercicio "${actualizado.nombre}" actualizado correctamente.`,
      });

      // 5. Mantener los grupos musculares sincronizados
      setGruposMusculares((prev) =>
        Array.from(new Set([...prev, actualizado.grupoMuscular])).sort(),
      );
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado o su cuenta fue desactivada.');
        return;
      }
      const mensaje =
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el ejercicio. Se conservaron los datos previos.';
      // Al fallar, se muestra el error dentro del modal y se preservan todos los cambios ingresados
      setErrorEdicion(mensaje);
      setAvisoOperacion({
        tipo: 'error',
        texto: mensaje,
      });
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const confirmarDesactivacion = async (ejercicio: EjercicioCatalogoDto) => {
    setAvisoOperacion(null);
    setProcesandoDesactivarId(ejercicio.id);

    try {
      const actualizado = await apiIdentidad.desactivarEjercicio(ejercicio.id);
      setConfirmandoDesactivarId(null);

      if (ejercicioDetalle?.id === actualizado.id) {
        setEjercicioDetalle(actualizado);
      }
      if (ejercicioEditando?.id === actualizado.id) {
        setEjercicioEditando(actualizado);
      }

      setAvisoOperacion({
        tipo: 'info',
        texto: `El ejercicio "${actualizado.nombre}" fue desactivado para nuevas selecciones en planes.`,
      });

      await cargarCatalogo(busquedaAplicada, grupoFiltro);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado o su cuenta fue desactivada.');
        return;
      }
      setConfirmandoDesactivarId(null);
      setAvisoOperacion({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo desactivar el ejercicio.',
      });
    } finally {
      setProcesandoDesactivarId(null);
    }
  };

  const hayFiltroActivo = busquedaAplicada.trim().length > 0 || grupoFiltro.trim().length > 0;
  const ejerciciosActivosCount = ejercicios.filter((e) => e.activo).length;
  const ejerciciosConVideoCount = ejercicios.filter((e) => Boolean(e.videoId)).length;

  return (
    <div className="section-container" data-testid="profesor-catalogo-ejercicios-section">
      <div className="section-header">
        <div className="badge-system">Catálogo Compartido • HU-03</div>
        <h1>Catálogo de Ejercicios</h1>
        <p className="subtitle">
          Administrá ejercicios reutilizables entre los profesores activos del gimnasio, con
          modalidad, convención de carga y videos demostrativos de YouTube.
        </p>
      </div>

      <div className="admin-kpi-grid" aria-label="Resumen del catálogo de ejercicios">
        <div className="kpi-card">
          <span className="kpi-label">Ejercicios visibles</span>
          <strong className="kpi-value">{ejercicios.length}</strong>
        </div>
        <div className="kpi-card kpi-card-ok">
          <span className="kpi-label">Activos</span>
          <strong className="kpi-value">{ejerciciosActivosCount}</strong>
        </div>
        <div className="kpi-card kpi-card-info">
          <span className="kpi-label">Con video</span>
          <strong className="kpi-value">{ejerciciosConVideoCount}</strong>
        </div>
      </div>

      {avisoOperacion && (
        <div
          className={`alert alert-${avisoOperacion.tipo}`}
          role="status"
          data-testid="catalogo-operation-alert"
        >
          {avisoOperacion.texto}
        </div>
      )}

      <div className="admin-grid">
        <div className="admin-forms-col">
          <section
            className="card form-stack admin-form-card"
            aria-labelledby="heading-crear-ejercicio"
          >
            <div className="card-heading-group">
              <h2 id="heading-crear-ejercicio">Registrar Ejercicio</h2>
              <p className="card-helper">
                Definí las características del ejercicio para el catálogo compartido. Las series,
                repeticiones objetivo y descansos se prescribirán luego en cada plan.
              </p>
            </div>

            <form
              onSubmit={manejarCrearEjercicio}
              className="form-stack"
              noValidate
              data-testid="crear-ejercicio-form"
            >
              <div className="form-field">
                <label htmlFor="nuevo-ejercicio-nombre">Nombre del ejercicio</label>
                <input
                  id="nuevo-ejercicio-nombre"
                  type="text"
                  maxLength={100}
                  placeholder="Ej. Sentadilla búlgara"
                  value={nombreNuevo}
                  onChange={(e) => setNombreNuevo(e.target.value)}
                  disabled={creandoEjercicio}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="nuevo-ejercicio-grupo">Grupo muscular principal</label>
                <input
                  id="nuevo-ejercicio-grupo"
                  type="text"
                  maxLength={100}
                  placeholder="Ej. Cuádriceps"
                  value={grupoNuevo}
                  onChange={(e) => setGrupoNuevo(e.target.value)}
                  disabled={creandoEjercicio}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="nuevo-ejercicio-modalidad">Modalidad</label>
                <select
                  id="nuevo-ejercicio-modalidad"
                  className="select-input"
                  value={modalidadNueva}
                  onChange={(e) => setModalidadNueva(e.target.value as ModalidadEjercicio)}
                  disabled={creandoEjercicio}
                >
                  <option value="REPETICIONES">Repeticiones</option>
                  <option value="TIEMPO">Tiempo</option>
                </select>
              </div>

              <div className="form-field checkbox-field">
                <label htmlFor="nuevo-ejercicio-admite-carga" className="checkbox-label">
                  <input
                    id="nuevo-ejercicio-admite-carga"
                    type="checkbox"
                    checked={admiteCargaNueva}
                    onChange={(e) => setAdmiteCargaNueva(e.target.checked)}
                    disabled={creandoEjercicio}
                  />
                  <span>Admite carga externa</span>
                </label>
              </div>

              {admiteCargaNueva && (
                <div className="form-field">
                  <label htmlFor="nuevo-ejercicio-convencion">Convención de carga</label>
                  <select
                    id="nuevo-ejercicio-convencion"
                    className="select-input"
                    value={convencionCargaNueva}
                    onChange={(e) => setConvencionCargaNueva(e.target.value as ConvencionCarga)}
                    disabled={creandoEjercicio}
                  >
                    <option value="TOTAL">Carga total (barra / peso integrado)</option>
                    <option value="POR_MANCUERNA">Por mancuerna</option>
                    <option value="MAQUINA">Máquina / polea</option>
                  </select>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="nuevo-ejercicio-indicaciones">
                  Indicaciones (opcional, hasta 1000 caracteres)
                </label>
                <textarea
                  id="nuevo-ejercicio-indicaciones"
                  className="textarea-input"
                  rows={3}
                  maxLength={1000}
                  placeholder="Técnica, postura o recomendaciones de ejecución"
                  value={indicacionesNuevas}
                  onChange={(e) => setIndicacionesNuevas(e.target.value)}
                  disabled={creandoEjercicio}
                />
              </div>

              <div className="form-field">
                <label htmlFor="nuevo-ejercicio-video">
                  Enlace de YouTube (opcional, video o Short)
                </label>
                <input
                  id="nuevo-ejercicio-video"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..., https://youtu.be/... o https://youtube.com/shorts/..."
                  value={urlVideoNueva}
                  onChange={(e) => setUrlVideoNueva(e.target.value)}
                  disabled={creandoEjercicio}
                />
                <p className="card-helper">
                  Admite videos estándar (watch?v=...), YouTube Shorts (shorts/...) y enlaces cortos
                  youtu.be.
                </p>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={creandoEjercicio}
                data-testid="crear-ejercicio-submit"
              >
                {creandoEjercicio ? 'Guardando ejercicio...' : 'Crear ejercicio'}
              </button>
            </form>
          </section>
        </div>

        <section className="card list-card" aria-labelledby="heading-listado-ejercicios">
          <div className="list-header">
            <div>
              <h2 id="heading-listado-ejercicios">Ejercicios del Catálogo</h2>
              <p className="card-helper">
                Buscá por parte del nombre (sin distinguir mayúsculas ni acentos) o filtrá por grupo
                muscular.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => cargarCatalogo(busquedaAplicada, grupoFiltro)}
              disabled={cargandoLista}
              data-testid="recargar-ejercicios"
            >
              Actualizar
            </button>
          </div>

          <form
            onSubmit={manejarBuscarSubmit}
            className="filter-bar"
            data-testid="filtro-ejercicios-form"
          >
            <div className="form-field filter-search-field">
              <label htmlFor="filtro-busqueda-nombre">Buscar por nombre</label>
              <input
                id="filtro-busqueda-nombre"
                type="search"
                placeholder="Ej. sentadilla, plancha..."
                value={busquedaInput}
                onChange={(e) => setBusquedaInput(e.target.value)}
                data-testid="input-busqueda-ejercicio"
              />
            </div>

            <div className="form-field filter-select-field">
              <label htmlFor="filtro-grupo-muscular">Grupo muscular</label>
              <select
                id="filtro-grupo-muscular"
                className="select-input"
                value={grupoFiltro}
                onChange={(e) => setGrupoFiltro(e.target.value)}
                data-testid="select-grupo-muscular"
              >
                <option value="">Todos los grupos</option>
                {gruposMusculares.map((grupo) => (
                  <option key={grupo} value={grupo}>
                    {grupo}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-actions">
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                data-testid="btn-buscar-ejercicios"
              >
                Buscar
              </button>
              {(hayFiltroActivo || busquedaInput.length > 0) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={limpiarFiltros}
                  data-testid="btn-limpiar-filtros"
                >
                  Limpiar
                </button>
              )}
            </div>
          </form>

          {cargandoLista && (
            <div className="empty-state" aria-live="polite" data-testid="ejercicios-loading">
              <div className="status-indicator">
                <span className="spinner" aria-hidden="true"></span>
                <span>Consultando catálogo de ejercicios...</span>
              </div>
            </div>
          )}

          {!cargandoLista && errorLista && (
            <div className="alert alert-error" role="alert" data-testid="ejercicios-error">
              <p>{errorLista}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => cargarCatalogo(busquedaAplicada, grupoFiltro)}
              >
                Reintentar
              </button>
            </div>
          )}

          {!cargandoLista && !errorLista && ejercicios.length === 0 && (
            <div className="empty-state" data-testid="ejercicios-empty">
              {hayFiltroActivo ? (
                <>
                  <p>
                    <strong>Sin resultados</strong>
                  </p>
                  <p className="card-helper">
                    No se encontraron ejercicios que coincidan con la búsqueda o el grupo muscular
                    seleccionado.
                  </p>
                </>
              ) : (
                <>
                  <p>Todavía no hay ejercicios registrados en el catálogo.</p>
                  <p className="card-helper">
                    Utilizá el formulario lateral para crear el primer ejercicio compartido.
                  </p>
                </>
              )}
            </div>
          )}

          {!cargandoLista && !errorLista && ejercicios.length > 0 && (
            <ul className="profesor-list" data-testid="ejercicios-list">
              {ejercicios.map((ej) => {
                const pidiendoConfirmacion = confirmandoDesactivarId === ej.id;
                const procesando = procesandoDesactivarId === ej.id;

                return (
                  <li
                    key={ej.id}
                    className={`profesor-item catalogo-item ${
                      ejercicioDetalle?.id === ej.id || ejercicioEditando?.id === ej.id
                        ? 'item-active'
                        : ''
                    } ${!ej.activo ? 'catalogo-item-inactive' : ''}`}
                    data-testid={`ejercicio-item-${ej.id}`}
                  >
                    <div className="profesor-info catalogo-item-info">
                      <div className="profesor-title-row">
                        <span className="profesor-name">{ej.nombre}</span>
                        <span
                          className={`status-pill ${ej.activo ? 'pill-active' : 'pill-inactive'}`}
                          data-testid={`ejercicio-estado-${ej.id}`}
                        >
                          {ej.activo ? 'Activo' : 'Inactivo'}
                        </span>
                        {ej.usadoEnPlanPublicado && (
                          <span className="status-pill pill-frozen">Congelado (en plan)</span>
                        )}
                        {ej.videoId && <span className="status-pill pill-info">Con video</span>}
                      </div>
                      <div className="catalogo-meta-row">
                        <span className="plan-badge plan-badge-muscle">{ej.grupoMuscular}</span>
                        <span className="plan-badge plan-badge-modality">
                          {formatearModalidad(ej.modalidad)}
                        </span>
                        <span
                          className={`plan-badge ${ej.admiteCarga ? 'plan-badge-load' : 'plan-badge-neutral'}`}
                        >
                          {formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)}
                        </span>
                      </div>
                    </div>

                    <div className="profesor-actions catalogo-item-actions">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          ejercicioDetalle?.id === ej.id ? 'btn-primary' : 'btn-outline'
                        }`}
                        onClick={() => abrirDetalle(ej)}
                        data-testid={`ver-detalle-ejercicio-${ej.id}`}
                        aria-pressed={ejercicioDetalle?.id === ej.id}
                      >
                        Ver detalle
                      </button>

                      <button
                        type="button"
                        className={`btn btn-sm ${
                          ejercicioEditando?.id === ej.id ? 'btn-primary' : 'btn-secondary'
                        }`}
                        onClick={() => iniciarEdicion(ej)}
                        disabled={procesando}
                        data-testid={`editar-ejercicio-${ej.id}`}
                        aria-pressed={ejercicioEditando?.id === ej.id}
                      >
                        Editar
                      </button>

                      {ej.activo && !pidiendoConfirmacion && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setConfirmandoDesactivarId(ej.id)}
                          disabled={procesando}
                          data-testid={`solicitar-desactivar-ejercicio-${ej.id}`}
                        >
                          Desactivar
                        </button>
                      )}
                    </div>

                    {pidiendoConfirmacion && (
                      <div
                        className="confirm-banner confirm-banner-warning"
                        role="region"
                        aria-label={`Confirmar desactivación de ${ej.nombre}`}
                        data-testid={`confirmacion-desactivar-${ej.id}`}
                      >
                        <p>
                          ¿Confirmás desactivar <strong>{ej.nombre}</strong>? Dejará de ofrecerse en
                          nuevas selecciones de planes y conservará su historial.
                        </p>
                        <div className="form-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => confirmarDesactivacion(ej)}
                            disabled={procesando}
                            data-testid={`confirmar-desactivar-ejercicio-${ej.id}`}
                          >
                            {procesando ? 'Desactivando...' : 'Confirmar desactivación'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmandoDesactivarId(null)}
                            disabled={procesando}
                            data-testid={`cancelar-desactivar-ejercicio-${ej.id}`}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Modal de Detalle de Ejercicio con video bajo demanda (HU-03 / MCA-03.1 / MR-06) */}
      {ejercicioDetalle && (
        <div
          className="catalog-modal-backdrop plan-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="heading-detalle-ejercicio"
          onClick={cerrarDetalle}
          data-testid="modal-backdrop-detalle"
        >
          <section
            className="catalog-modal-card card detail-card"
            onClick={(e) => e.stopPropagation()}
            aria-labelledby="heading-detalle-ejercicio"
            data-testid="detalle-ejercicio-panel"
          >
            <div className="list-header catalog-modal-header">
              <div>
                <div className="profesor-title-row">
                  <h2 id="heading-detalle-ejercicio">{ejercicioDetalle.nombre}</h2>
                  <span
                    className={`status-pill ${
                      ejercicioDetalle.activo ? 'pill-active' : 'pill-inactive'
                    }`}
                  >
                    {ejercicioDetalle.activo ? 'Activo' : 'Inactivo'}
                  </span>
                  {ejercicioDetalle.usadoEnPlanPublicado && (
                    <span className="status-pill pill-frozen">Usado en plan publicado</span>
                  )}
                </div>
                <p className="card-helper modal-meta-helper">
                  Grupo muscular: <strong>{ejercicioDetalle.grupoMuscular}</strong> • Modalidad:{' '}
                  <strong>{formatearModalidad(ejercicioDetalle.modalidad)}</strong> • Carga:{' '}
                  <strong>
                    {formatearConvencionCarga(
                      ejercicioDetalle.admiteCarga,
                      ejercicioDetalle.convencionCarga,
                    )}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={cerrarDetalle}
                data-testid="btn-cerrar-detalle"
                aria-label="Cerrar detalle"
              >
                ✕ Cerrar
              </button>
            </div>

            <div className="detail-body">
              <div className="detail-block">
                <h3>Indicaciones de ejecución</h3>
                <p className="detail-text" data-testid="detalle-ejercicio-indicaciones">
                  {ejercicioDetalle.indicaciones
                    ? ejercicioDetalle.indicaciones
                    : 'Sin indicaciones específicas registradas.'}
                </p>
              </div>

              <div className="detail-block">
                <h3>Video demostrativo (YouTube)</h3>
                {!ejercicioDetalle.videoId ? (
                  <p className="card-helper" data-testid="detalle-sin-video">
                    Este ejercicio no tiene un video demostrativo asociado.
                  </p>
                ) : (
                  <div className="video-section" data-testid="detalle-con-video">
                    <p className="card-helper">
                      ID de referencia: <code>{ejercicioDetalle.videoId}</code>. Si el video fue
                      eliminado, es privado o el autor deshabilitó la inserción, el ejercicio sigue
                      disponible y podés intentar abrir el enlace directamente en YouTube.
                    </p>
                    <div className="form-actions modal-video-actions">
                      {!reproductorVisible ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setReproductorVisible(true)}
                          data-testid="btn-ver-demostracion"
                        >
                          Ver demostración
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setReproductorVisible(false)}
                          data-testid="btn-ocultar-demostracion"
                        >
                          Ocultar reproductor
                        </button>
                      )}

                      {ejercicioDetalle.videoUrlExterna && (
                        <a
                          href={ejercicioDetalle.videoUrlExterna}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline btn-sm"
                          data-testid="link-abrir-youtube"
                        >
                          Abrir en YouTube
                        </a>
                      )}
                    </div>

                    {reproductorVisible && ejercicioDetalle.videoUrlEmbed && (
                      <div
                        className="video-embed-container modal-video-wrapper"
                        data-testid="youtube-embed-wrapper"
                      >
                        <iframe
                          src={ejercicioDetalle.videoUrlEmbed}
                          title={`Demostración de ${ejercicioDetalle.nombre}`}
                          className="video-embed-iframe"
                          loading="lazy"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          data-testid="youtube-embed-iframe"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="catalog-modal-footer form-actions modal-footer-between">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const ej = ejercicioDetalle;
                  cerrarDetalle();
                  iniciarEdicion(ej);
                }}
                data-testid="btn-editar-desde-detalle"
              >
                Editar este ejercicio
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={cerrarDetalle}>
                Cerrar
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Modal de Edición de Ejercicio (HU-03 / MCA-03.3 / MCA-03.4 / MR-05) */}
      {ejercicioEditando && (
        <div
          className="catalog-modal-backdrop plan-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="heading-editar-ejercicio"
          onClick={cancelarEdicion}
          data-testid="modal-backdrop-editar"
        >
          <section
            className="catalog-modal-card card form-stack edit-card"
            onClick={(e) => e.stopPropagation()}
            aria-labelledby="heading-editar-ejercicio"
            data-testid="editar-ejercicio-card"
          >
            <div className="list-header catalog-modal-header">
              <div>
                <h2 id="heading-editar-ejercicio">Editar Ejercicio</h2>
                {ejercicioEditando.usadoEnPlanPublicado ? (
                  <p
                    className="modal-frozen-notice"
                    data-testid="aviso-congelamiento-edicion"
                  >
                    Este ejercicio ya fue publicado en al menos un plan: sus características
                    estructurales están congeladas y solo podés actualizar sus indicaciones o su
                    video demostrativo.
                  </p>
                ) : (
                  <p className="card-helper modal-header-helper">
                    Antes de su primera publicación en un plan podés modificar todas sus
                    características válidas. Dejá vacío el enlace de video si deseás quitarlo.
                  </p>
                )}
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={cancelarEdicion}
                disabled={guardandoEdicion}
                data-testid="btn-cerrar-modal-edicion"
                aria-label="Cerrar edición"
              >
                ✕
              </button>
            </div>

            {errorEdicion && (
              <div className="alert alert-error" role="alert" data-testid="editar-ejercicio-error">
                {errorEdicion}
              </div>
            )}

            <form
              onSubmit={manejarGuardarEdicion}
              className="form-stack"
              noValidate
              data-testid="editar-ejercicio-form"
            >
              <div className="form-field">
                <label htmlFor="editar-ejercicio-nombre">Nombre del ejercicio</label>
                <input
                  id="editar-ejercicio-nombre"
                  type="text"
                  maxLength={100}
                  value={nombreEdicion}
                  onChange={(e) => setNombreEdicion(e.target.value)}
                  disabled={guardandoEdicion || ejercicioEditando.usadoEnPlanPublicado}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="editar-ejercicio-grupo">Grupo muscular principal</label>
                <input
                  id="editar-ejercicio-grupo"
                  type="text"
                  maxLength={100}
                  value={grupoEdicion}
                  onChange={(e) => setGrupoEdicion(e.target.value)}
                  disabled={guardandoEdicion || ejercicioEditando.usadoEnPlanPublicado}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="editar-ejercicio-modalidad">Modalidad</label>
                <select
                  id="editar-ejercicio-modalidad"
                  className="select-input"
                  value={modalidadEdicion}
                  onChange={(e) => setModalidadEdicion(e.target.value as ModalidadEjercicio)}
                  disabled={guardandoEdicion || ejercicioEditando.usadoEnPlanPublicado}
                >
                  <option value="REPETICIONES">Repeticiones</option>
                  <option value="TIEMPO">Tiempo</option>
                </select>
              </div>

              <div className="form-field checkbox-field">
                <label htmlFor="editar-ejercicio-admite-carga" className="checkbox-label">
                  <input
                    id="editar-ejercicio-admite-carga"
                    type="checkbox"
                    checked={admiteCargaEdicion}
                    onChange={(e) => setAdmiteCargaEdicion(e.target.checked)}
                    disabled={guardandoEdicion || ejercicioEditando.usadoEnPlanPublicado}
                  />
                  <span>Admite carga externa</span>
                </label>
              </div>

              {admiteCargaEdicion && (
                <div className="form-field">
                  <label htmlFor="editar-ejercicio-convencion">Convención de carga</label>
                  <select
                    id="editar-ejercicio-convencion"
                    className="select-input"
                    value={convencionCargaEdicion}
                    onChange={(e) => setConvencionCargaEdicion(e.target.value as ConvencionCarga)}
                    disabled={guardandoEdicion || ejercicioEditando.usadoEnPlanPublicado}
                  >
                    <option value="TOTAL">Carga total (barra / peso integrado)</option>
                    <option value="POR_MANCUERNA">Por mancuerna</option>
                    <option value="MAQUINA">Máquina / polea</option>
                  </select>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="editar-ejercicio-indicaciones">
                  Indicaciones (opcional, hasta 1000 caracteres)
                </label>
                <textarea
                  id="editar-ejercicio-indicaciones"
                  className="textarea-input"
                  rows={3}
                  maxLength={1000}
                  value={indicacionesEdicion}
                  onChange={(e) => setIndicacionesEdicion(e.target.value)}
                  disabled={guardandoEdicion}
                />
              </div>

              <div className="form-field">
                <label htmlFor="editar-ejercicio-video">
                  Enlace de YouTube (opcional, video o Short; vacío para quitar)
                </label>
                <input
                  id="editar-ejercicio-video"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..., https://youtu.be/... o https://youtube.com/shorts/..."
                  value={urlVideoEdicion}
                  onChange={(e) => setUrlVideoEdicion(e.target.value)}
                  disabled={guardandoEdicion}
                />
                <p className="card-helper">
                  Admite videos estándar, YouTube Shorts y enlaces cortos youtu.be. Dejá el campo
                  vacío si deseás quitar el video.
                </p>
              </div>

              <div className="catalog-modal-footer form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cancelarEdicion}
                  disabled={guardandoEdicion}
                  data-testid="cancelar-edicion-ejercicio"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={guardandoEdicion}
                  data-testid="guardar-edicion-ejercicio"
                >
                  {guardandoEdicion ? 'Guardando cambios...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
