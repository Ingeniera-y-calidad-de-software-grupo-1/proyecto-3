import React, { useState, useEffect, useCallback } from 'react';
import { apiIdentidad, CuentaAutenticada, ErrorApi, EstadoCuenta } from '../services/api';

interface AdminProfesoresSectionProps {
  onSesionExpirada: (mensaje: string) => void;
}

function obtenerIniciales(nombre: string): string {
  const partes = nombre
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (partes.length === 0) return 'P';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export const AdminProfesoresSection: React.FC<AdminProfesoresSectionProps> = ({
  onSesionExpirada,
}) => {
  const [profesores, setProfesores] = useState<CuentaAutenticada[]>([]);
  const [cargandoProfesores, setCargandoProfesores] = useState(false);
  const [errorListadoProfesores, setErrorListadoProfesores] = useState<string | null>(null);

  // Crear Profesor
  const [nombreNuevoProfesor, setNombreNuevoProfesor] = useState('');
  const [correoNuevoProfesor, setCorreoNuevoProfesor] = useState('');
  const [contrasenaNuevoProfesor, setContrasenaNuevoProfesor] = useState('');
  const [creandoProfesor, setCreandoProfesor] = useState(false);
  const [mensajeProfesor, setMensajeProfesor] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  // Editar Profesor
  const [profesorEnEdicion, setProfesorEnEdicion] = useState<CuentaAutenticada | null>(null);
  const [nombreEdicionProfesor, setNombreEdicionProfesor] = useState('');
  const [correoEdicionProfesor, setCorreoEdicionProfesor] = useState('');
  const [guardandoEdicionProfesor, setGuardandoEdicionProfesor] = useState(false);
  const [mensajeEditarProfesor, setMensajeEditarProfesor] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  // Confirmación de cambio de estado (Desactivar / Reactivar)
  const [confirmacionEstado, setConfirmacionEstado] = useState<{
    profesor: CuentaAutenticada;
    nuevoEstado: EstadoCuenta;
  } | null>(null);
  const [cambiandoEstadoId, setCambiandoEstadoId] = useState<string | null>(null);

  const cargarListadoProfesores = useCallback(async () => {
    setCargandoProfesores(true);
    setErrorListadoProfesores(null);
    try {
      const lista = await apiIdentidad.listarProfesores();
      setProfesores(lista);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado o fue cerrada. Ingrese nuevamente.');
        return;
      }
      setErrorListadoProfesores(
        err instanceof Error ? err.message : 'No se pudo cargar el listado de profesores.',
      );
    } finally {
      setCargandoProfesores(false);
    }
  }, [onSesionExpirada]);

  useEffect(() => {
    cargarListadoProfesores();
  }, [cargarListadoProfesores]);

  const manejarCrearProfesor = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeProfesor(null);

    const nombreLimpio = nombreNuevoProfesor.trim();
    const correoLimpio = correoNuevoProfesor.trim();

    if (nombreLimpio.length < 1 || nombreLimpio.length > 100) {
      setMensajeProfesor({
        tipo: 'error',
        texto: 'El nombre del profesor debe tener entre 1 y 100 caracteres.',
      });
      return;
    }

    if (correoLimpio.length === 0 || !correoLimpio.includes('@')) {
      setMensajeProfesor({
        tipo: 'error',
        texto: 'Ingrese un correo electrónico con formato válido.',
      });
      return;
    }

    if (contrasenaNuevoProfesor.length < 8 || contrasenaNuevoProfesor.length > 128) {
      setMensajeProfesor({
        tipo: 'error',
        texto: 'La contraseña inicial debe tener entre 8 y 128 caracteres.',
      });
      return;
    }

    setCreandoProfesor(true);
    try {
      const creado = await apiIdentidad.crearProfesor({
        nombre: nombreNuevoProfesor,
        correo: correoNuevoProfesor,
        contrasenaInicial: contrasenaNuevoProfesor,
      });

      setNombreNuevoProfesor('');
      setCorreoNuevoProfesor('');
      setContrasenaNuevoProfesor('');
      setMensajeProfesor({
        tipo: 'exito',
        texto: `Profesor "${creado.nombre}" (${creado.correo}) registrado correctamente.`,
      });
      await cargarListadoProfesores();
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setMensajeProfesor({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo registrar el profesor.',
      });
    } finally {
      setCreandoProfesor(false);
    }
  };

  const iniciarEdicionProfesor = (profesor: CuentaAutenticada) => {
    setProfesorEnEdicion(profesor);
    setNombreEdicionProfesor(profesor.nombre);
    setCorreoEdicionProfesor(profesor.correo);
    setMensajeEditarProfesor(null);
    setConfirmacionEstado(null);
  };

  const cancelarEdicionProfesor = useCallback(() => {
    setProfesorEnEdicion(null);
    setNombreEdicionProfesor('');
    setCorreoEdicionProfesor('');
    setMensajeEditarProfesor(null);
  }, []);

  useEffect(() => {
    if (!profesorEnEdicion) return;
    const manejarKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !guardandoEdicionProfesor) {
        cancelarEdicionProfesor();
      }
    };
    window.addEventListener('keydown', manejarKeyDown);
    return () => window.removeEventListener('keydown', manejarKeyDown);
  }, [profesorEnEdicion, guardandoEdicionProfesor, cancelarEdicionProfesor]);

  const manejarGuardarEdicionProfesor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profesorEnEdicion) {
      return;
    }
    setMensajeEditarProfesor(null);

    const nombreLimpio = nombreEdicionProfesor.trim();
    const correoLimpio = correoEdicionProfesor.trim();

    if (nombreLimpio.length < 1 || nombreLimpio.length > 100) {
      setMensajeEditarProfesor({
        tipo: 'error',
        texto: 'El nombre del profesor debe tener entre 1 y 100 caracteres.',
      });
      return;
    }

    if (correoLimpio.length === 0 || !correoLimpio.includes('@')) {
      setMensajeEditarProfesor({
        tipo: 'error',
        texto: 'Ingrese un correo electrónico con formato válido.',
      });
      return;
    }

    setGuardandoEdicionProfesor(true);
    try {
      const actualizado = await apiIdentidad.editarProfesor(profesorEnEdicion.id, {
        nombre: nombreEdicionProfesor,
        correo: correoEdicionProfesor,
      });

      setProfesorEnEdicion(null);
      setMensajeProfesor({
        tipo: 'exito',
        texto: `Datos de "${actualizado.nombre}" (${actualizado.correo}) actualizados correctamente.`,
      });
      await cargarListadoProfesores();
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setMensajeEditarProfesor({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudieron guardar los cambios.',
      });
    } finally {
      setGuardandoEdicionProfesor(false);
    }
  };

  const confirmarCambioEstadoProfesor = async () => {
    if (!confirmacionEstado) {
      return;
    }
    const { profesor, nuevoEstado } = confirmacionEstado;
    setMensajeProfesor(null);
    setCambiandoEstadoId(profesor.id);

    try {
      const actualizado = await apiIdentidad.cambiarEstadoProfesor(profesor.id, nuevoEstado);
      setConfirmacionEstado(null);
      setMensajeProfesor({
        tipo: 'exito',
        texto:
          actualizado.estado === 'ACTIVA'
            ? `La cuenta de "${actualizado.nombre}" ha sido reactivada.`
            : `La cuenta de "${actualizado.nombre}" ha sido desactivada y sus sesiones previas fueron cerradas.`,
      });
      await cargarListadoProfesores();
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setConfirmacionEstado(null);
      setMensajeProfesor({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo cambiar el estado del profesor.',
      });
    } finally {
      setCambiandoEstadoId(null);
    }
  };

  const profesoresActivosCount = profesores.filter((p) => p.estado === 'ACTIVA').length;
  const profesoresInactivosCount = profesores.length - profesoresActivosCount;

  return (
    <section className="section-container" aria-labelledby="titulo-profesores">
      <div className="section-header">
        <div className="badge-system">Panel de Administración • Profesores</div>
        <h1 id="titulo-profesores">Administración de Profesores</h1>
        <p className="subtitle">
          Registrá, actualizá y administrá el estado de las cuentas de profesores del gimnasio.
        </p>
      </div>

      <div className="admin-kpi-grid" aria-label="Resumen de cuentas de profesores">
        <div className="kpi-card">
          <span className="kpi-label">Total de profesores</span>
          <strong className="kpi-value">{profesores.length}</strong>
        </div>
        <div className="kpi-card kpi-card-ok">
          <span className="kpi-label">Cuentas activas</span>
          <strong className="kpi-value">{profesoresActivosCount}</strong>
        </div>
        <div className="kpi-card kpi-card-muted">
          <span className="kpi-label">Cuentas inactivas</span>
          <strong className="kpi-value">{profesoresInactivosCount}</strong>
        </div>
      </div>

      {mensajeProfesor && (
        <div
          className={`alert alert-${mensajeProfesor.tipo}`}
          role={mensajeProfesor.tipo === 'error' ? 'alert' : 'status'}
          data-testid="profesor-feedback"
        >
          {mensajeProfesor.texto}
        </div>
      )}

      {confirmacionEstado && (
        <div
          className={`card confirm-banner ${confirmacionEstado.nuevoEstado === 'INACTIVA' ? 'confirm-banner-warning' : 'confirm-banner-accent'}`}
          role="region"
          aria-label="Confirmar cambio de estado del profesor"
          data-testid="confirm-profesor-state-banner"
        >
          <div className="confirm-banner-body">
            <strong className="confirm-banner-title">
              {confirmacionEstado.nuevoEstado === 'INACTIVA'
                ? `¿Confirmás desactivar al profesor "${confirmacionEstado.profesor.nombre}"?`
                : `¿Confirmás reactivar al profesor "${confirmacionEstado.profesor.nombre}"?`}
            </strong>
            <p className="card-helper">
              {confirmacionEstado.nuevoEstado === 'INACTIVA'
                ? 'Solo puede desactivarse si tiene cero alumnos asignados (activos o inactivos). Al confirmar, se invalidarán sus sesiones activas.'
                : 'Restituirá el acceso de su cuenta sin recuperar alumnos que hayan sido reasignados a otros profesores.'}
            </p>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={confirmarCambioEstadoProfesor}
              disabled={cambiandoEstadoId === confirmacionEstado.profesor.id}
              data-testid="confirm-profesor-state-button"
            >
              {cambiandoEstadoId === confirmacionEstado.profesor.id ? 'Procesando...' : 'Confirmar'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmacionEstado(null)}
              disabled={cambiandoEstadoId === confirmacionEstado.profesor.id}
              data-testid="cancel-profesor-state-button"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="admin-grid">
        <div className="admin-forms-col">
          <form
            onSubmit={manejarCrearProfesor}
            className="card form-stack admin-form-card"
            noValidate
            data-testid="create-profesor-form"
          >
            <div className="card-heading-group">
              <h2>Registrar nuevo profesor</h2>
              <p className="card-helper">
                La cuenta se creará activa con rol fijo Profesor y contraseña protegida.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="nuevo-profesor-nombre">Nombre completo (1 a 100 caracteres)</label>
              <input
                id="nuevo-profesor-nombre"
                type="text"
                placeholder="Ej. Laura Gómez"
                value={nombreNuevoProfesor}
                onChange={(e) => setNombreNuevoProfesor(e.target.value)}
                disabled={creandoProfesor}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="nuevo-profesor-correo">Correo electrónico</label>
              <input
                id="nuevo-profesor-correo"
                type="email"
                placeholder="laura.gomez@gimnasio.local"
                value={correoNuevoProfesor}
                onChange={(e) => setCorreoNuevoProfesor(e.target.value)}
                disabled={creandoProfesor}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="nuevo-profesor-contrasena">
                Contraseña inicial (8 a 128 caracteres)
              </label>
              <input
                id="nuevo-profesor-contrasena"
                type="password"
                placeholder="Mínimo 8 caracteres"
                value={contrasenaNuevoProfesor}
                onChange={(e) => setContrasenaNuevoProfesor(e.target.value)}
                disabled={creandoProfesor}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={creandoProfesor}
              data-testid="create-profesor-submit"
            >
              {creandoProfesor ? 'Registrando...' : 'Crear profesor'}
            </button>
          </form>
        </div>

        <div className="card list-card">
          <div className="list-header">
            <h2>Listado de profesores ({profesores.length})</h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={cargarListadoProfesores}
              disabled={cargandoProfesores}
              data-testid="refresh-profesores"
            >
              Actualizar
            </button>
          </div>

          {errorListadoProfesores && (
            <div className="alert alert-error" role="alert">
              {errorListadoProfesores}
            </div>
          )}

          {cargandoProfesores ? (
            <p className="empty-state" data-testid="profesores-loading">
              Cargando profesores...
            </p>
          ) : profesores.length === 0 ? (
            <div className="empty-state" data-testid="profesores-empty">
              <p>No hay profesores registrados todavía.</p>
              <p className="card-helper">
                Utilizá el formulario para dar de alta la primera cuenta de profesor.
              </p>
            </div>
          ) : (
            <ul className="profesor-list" data-testid="profesores-list">
              {profesores.map((prof) => {
                const enEdicion = profesorEnEdicion?.id === prof.id;
                return (
                  <li
                    key={prof.id}
                    className={`profesor-item ${enEdicion ? 'item-active' : ''}`}
                    data-testid={`profesor-item-${prof.id}`}
                  >
                    <div className="entity-identity-row">
                      <span
                        className={`entity-avatar ${prof.estado === 'ACTIVA' ? '' : 'entity-avatar-inactive'}`}
                        aria-hidden="true"
                      >
                        {obtenerIniciales(prof.nombre)}
                      </span>
                      <div className="profesor-info">
                        <div className="profesor-title-row">
                          <span className="profesor-name">{prof.nombre}</span>
                          <span
                            className={`status-pill ${prof.estado === 'ACTIVA' ? 'pill-active' : 'pill-inactive'}`}
                            data-testid={`profesor-status-${prof.id}`}
                          >
                            {prof.estado}
                          </span>
                        </div>
                        <span className="profesor-email">{prof.correo}</span>
                      </div>
                    </div>
                    <div className="profesor-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => iniciarEdicionProfesor(prof)}
                        data-testid={`edit-profesor-${prof.id}`}
                      >
                        Editar datos
                      </button>
                      {prof.estado === 'ACTIVA' ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            setConfirmacionEstado({ profesor: prof, nuevoEstado: 'INACTIVA' })
                          }
                          data-testid={`deactivate-profesor-${prof.id}`}
                        >
                          Desactivar
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            setConfirmacionEstado({ profesor: prof, nuevoEstado: 'ACTIVA' })
                          }
                          data-testid={`reactivate-profesor-${prof.id}`}
                        >
                          Reactivar
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {profesorEnEdicion && (
        <div
          className="catalog-modal-backdrop plan-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="heading-editar-profesor"
          onClick={() => {
            if (!guardandoEdicionProfesor) {
              cancelarEdicionProfesor();
            }
          }}
          data-testid="modal-backdrop-editar-profesor"
        >
          <form
            onSubmit={manejarGuardarEdicionProfesor}
            className="catalog-modal-card card form-stack edit-card"
            style={{ maxWidth: '520px' }}
            onClick={(e) => e.stopPropagation()}
            noValidate
            data-testid="edit-profesor-form"
          >
            <div className="list-header catalog-modal-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <h2 id="heading-editar-profesor">Editar identidad del profesor</h2>
                  <span className="status-pill pill-info">Edición</span>
                </div>
                <p className="card-helper">
                  Modificando datos de <strong>{profesorEnEdicion.nombre}</strong>.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={cancelarEdicionProfesor}
                disabled={guardandoEdicionProfesor}
                aria-label="Cerrar ventana de edición"
                data-testid="close-edit-profesor-modal"
              >
                ✕
              </button>
            </div>

            {mensajeEditarProfesor && (
              <div
                className={`alert alert-${mensajeEditarProfesor.tipo}`}
                role="alert"
                data-testid="edit-profesor-error"
              >
                {mensajeEditarProfesor.texto}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="editar-profesor-nombre">Nombre completo</label>
              <input
                id="editar-profesor-nombre"
                type="text"
                value={nombreEdicionProfesor}
                onChange={(e) => setNombreEdicionProfesor(e.target.value)}
                disabled={guardandoEdicionProfesor}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="editar-profesor-correo">Correo electrónico</label>
              <input
                id="editar-profesor-correo"
                type="email"
                value={correoEdicionProfesor}
                onChange={(e) => setCorreoEdicionProfesor(e.target.value)}
                disabled={guardandoEdicionProfesor}
                required
              />
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={guardandoEdicionProfesor}
                data-testid="save-profesor-submit"
              >
                {guardandoEdicionProfesor ? 'Guardando...' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={cancelarEdicionProfesor}
                disabled={guardandoEdicionProfesor}
                data-testid="cancel-edit-profesor"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
