import React, { useState, useEffect, useCallback } from 'react';
import {
  AlumnoPropioDto,
  apiIdentidad,
  CuentaAutenticada,
  ErrorApi,
  EstadoCuenta,
} from '../services/api';
import { ProfesorPlanesAlumnoSection } from './ProfesorPlanesAlumnoSection';
import { ProfesorSesionesAlumnoSection } from './ProfesorSesionesAlumnoSection';
import { ProfesorSeguimientoAlumnoSection } from './ProfesorSeguimientoAlumnoSection';

interface ProfesorMisAlumnosSectionProps {
  cuentaProfesor: CuentaAutenticada;
  onSesionExpirada: (mensaje: string) => void;
}

function obtenerInicialesAlumno(nombre: string): string {
  const partes = nombre
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (partes.length === 0) return 'A';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export const ProfesorMisAlumnosSection: React.FC<ProfesorMisAlumnosSectionProps> = ({
  cuentaProfesor,
  onSesionExpirada,
}) => {
  const [alumnos, setAlumnos] = useState<AlumnoPropioDto[]>([]);
  const [cargandoAlumnos, setCargandoAlumnos] = useState(false);
  const [errorListado, setErrorListado] = useState<string | null>(null);
  const [alumnoSeleccionadoPlanes, setAlumnoSeleccionadoPlanes] = useState<AlumnoPropioDto | null>(
    null,
  );
  const [planInicialParaPlanes, setPlanInicialParaPlanes] = useState<string | null>(null);
  const [alumnoSeleccionadoSesiones, setAlumnoSeleccionadoSesiones] =
    useState<AlumnoPropioDto | null>(null);
  const [contextoSesionesPlanId, setContextoSesionesPlanId] = useState<string | null>(null);
  const [volverAPlanesDesdeSesiones, setVolverAPlanesDesdeSesiones] = useState(false);
  const [alumnoSeleccionadoSeguimiento, setAlumnoSeleccionadoSeguimiento] =
    useState<AlumnoPropioDto | null>(null);

  // Crear Alumno
  const [nombreNuevoAlumno, setNombreNuevoAlumno] = useState('');
  const [correoNuevoAlumno, setCorreoNuevoAlumno] = useState('');
  const [contrasenaNuevoAlumno, setContrasenaNuevoAlumno] = useState('');
  const [creandoAlumno, setCreandoAlumno] = useState(false);
  const [mensajeAlumno, setMensajeAlumno] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  // Editar Alumno
  const [alumnoEnEdicion, setAlumnoEnEdicion] = useState<AlumnoPropioDto | null>(null);
  const [nombreEdicionAlumno, setNombreEdicionAlumno] = useState('');
  const [correoEdicionAlumno, setCorreoEdicionAlumno] = useState('');
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [mensajeEditarAlumno, setMensajeEditarAlumno] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  // Confirmación cambio de estado (Desactivar / Reactivar)
  const [confirmacionEstado, setConfirmacionEstado] = useState<{
    alumno: AlumnoPropioDto;
    nuevoEstado: EstadoCuenta;
  } | null>(null);
  const [cambiandoEstadoId, setCambiandoEstadoId] = useState<string | null>(null);

  const cargarMisAlumnos = useCallback(async () => {
    setCargandoAlumnos(true);
    setErrorListado(null);
    try {
      const lista = await apiIdentidad.listarAlumnosPropios();
      setAlumnos(lista);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado o fue cerrada. Ingrese nuevamente.');
        return;
      }
      setErrorListado(
        err instanceof Error ? err.message : 'No se pudo cargar el listado de tus alumnos.',
      );
    } finally {
      setCargandoAlumnos(false);
    }
  }, [onSesionExpirada]);

  useEffect(() => {
    cargarMisAlumnos();
  }, [cargarMisAlumnos]);

  const manejarCrearAlumno = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeAlumno(null);

    const nombreLimpio = nombreNuevoAlumno.trim();
    const correoLimpio = correoNuevoAlumno.trim();

    if (nombreLimpio.length < 1 || nombreLimpio.length > 100) {
      setMensajeAlumno({
        tipo: 'error',
        texto: 'El nombre del alumno debe tener entre 1 y 100 caracteres.',
      });
      return;
    }

    if (correoLimpio.length === 0 || !correoLimpio.includes('@')) {
      setMensajeAlumno({
        tipo: 'error',
        texto: 'Ingrese un correo electrónico con formato válido.',
      });
      return;
    }

    if (contrasenaNuevoAlumno.length < 8 || contrasenaNuevoAlumno.length > 128) {
      setMensajeAlumno({
        tipo: 'error',
        texto: 'La contraseña inicial debe tener entre 8 y 128 caracteres.',
      });
      return;
    }

    setCreandoAlumno(true);
    try {
      const creado = await apiIdentidad.crearAlumno({
        nombre: nombreNuevoAlumno,
        correo: correoNuevoAlumno,
        contrasenaInicial: contrasenaNuevoAlumno,
      });

      setNombreNuevoAlumno('');
      setCorreoNuevoAlumno('');
      setContrasenaNuevoAlumno('');
      setMensajeAlumno({
        tipo: 'exito',
        texto: `Alumno "${creado.nombre}" (${creado.correo}) registrado y asignado a tu cargo.`,
      });
      await cargarMisAlumnos();
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setMensajeAlumno({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo registrar el alumno.',
      });
    } finally {
      setCreandoAlumno(false);
    }
  };

  const iniciarEdicionAlumno = (alumno: AlumnoPropioDto) => {
    setAlumnoEnEdicion(alumno);
    setNombreEdicionAlumno(alumno.nombre);
    setCorreoEdicionAlumno(alumno.correo);
    setMensajeEditarAlumno(null);
    setConfirmacionEstado(null);
  };

  const cancelarEdicionAlumno = () => {
    setAlumnoEnEdicion(null);
    setNombreEdicionAlumno('');
    setCorreoEdicionAlumno('');
    setMensajeEditarAlumno(null);
  };

  const manejarGuardarEdicionAlumno = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alumnoEnEdicion) {
      return;
    }
    setMensajeEditarAlumno(null);

    const nombreLimpio = nombreEdicionAlumno.trim();
    const correoLimpio = correoEdicionAlumno.trim();

    if (nombreLimpio.length < 1 || nombreLimpio.length > 100) {
      setMensajeEditarAlumno({
        tipo: 'error',
        texto: 'El nombre del alumno debe tener entre 1 y 100 caracteres.',
      });
      return;
    }

    if (correoLimpio.length === 0 || !correoLimpio.includes('@')) {
      setMensajeEditarAlumno({
        tipo: 'error',
        texto: 'Ingrese un correo electrónico con formato válido.',
      });
      return;
    }

    setGuardandoEdicion(true);
    try {
      const actualizado = await apiIdentidad.editarAlumno(alumnoEnEdicion.id, {
        nombre: nombreEdicionAlumno,
        correo: correoEdicionAlumno,
      });

      setAlumnoEnEdicion(null);
      setMensajeAlumno({
        tipo: 'exito',
        texto: `Datos de "${actualizado.nombre}" (${actualizado.correo}) actualizados correctamente.`,
      });
      await cargarMisAlumnos();
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setMensajeEditarAlumno({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudieron guardar los cambios.',
      });
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const confirmarCambioEstadoAlumno = async () => {
    if (!confirmacionEstado) {
      return;
    }
    const { alumno, nuevoEstado } = confirmacionEstado;
    setMensajeAlumno(null);
    setCambiandoEstadoId(alumno.id);

    try {
      const actualizado = await apiIdentidad.cambiarEstadoAlumno(alumno.id, nuevoEstado);
      setConfirmacionEstado(null);
      setMensajeAlumno({
        tipo: 'exito',
        texto:
          actualizado.estado === 'ACTIVA'
            ? `La cuenta del alumno "${actualizado.nombre}" ha sido reactivada.`
            : `La cuenta del alumno "${actualizado.nombre}" ha sido desactivada. Se bloquearon sus accesos conservando sus datos.`,
      });
      await cargarMisAlumnos();
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setConfirmacionEstado(null);
      setMensajeAlumno({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo cambiar el estado del alumno.',
      });
    } finally {
      setCambiandoEstadoId(null);
    }
  };

  if (alumnoSeleccionadoPlanes) {
    const alumnoActualizado =
      alumnos.find((a) => a.id === alumnoSeleccionadoPlanes.id) ?? alumnoSeleccionadoPlanes;
    return (
      <ProfesorPlanesAlumnoSection
        alumno={alumnoActualizado}
        planInicialId={planInicialParaPlanes}
        onVolverAlumnos={() => {
          setAlumnoSeleccionadoPlanes(null);
          setPlanInicialParaPlanes(null);
        }}
        onVerSeguimientoPlan={(planId) => {
          setAlumnoSeleccionadoPlanes(null);
          setPlanInicialParaPlanes(planId);
          setContextoSesionesPlanId(planId);
          setVolverAPlanesDesdeSesiones(true);
          setAlumnoSeleccionadoSesiones(alumnoActualizado);
        }}
        onSesionExpirada={onSesionExpirada}
      />
    );
  }

  if (alumnoSeleccionadoSesiones) {
    const alumnoActualizado =
      alumnos.find((a) => a.id === alumnoSeleccionadoSesiones.id) ?? alumnoSeleccionadoSesiones;
    return (
      <ProfesorSesionesAlumnoSection
        alumno={alumnoActualizado}
        planInicialId={contextoSesionesPlanId}
        etiquetaVolver={volverAPlanesDesdeSesiones ? 'Volver al plan' : 'Volver a mis alumnos'}
        onVolverAlumnos={() => {
          setAlumnoSeleccionadoSesiones(null);
          if (volverAPlanesDesdeSesiones) {
            setVolverAPlanesDesdeSesiones(false);
            setAlumnoSeleccionadoPlanes(alumnoActualizado);
          } else {
            setContextoSesionesPlanId(null);
          }
        }}
        onModificarPlan={(planId) => {
          setAlumnoSeleccionadoSesiones(null);
          setVolverAPlanesDesdeSesiones(false);
          setPlanInicialParaPlanes(planId);
          setAlumnoSeleccionadoPlanes(alumnoActualizado);
        }}
        onSesionExpirada={onSesionExpirada}
      />
    );
  }

  if (alumnoSeleccionadoSeguimiento) {
    const alumnoActualizado =
      alumnos.find((a) => a.id === alumnoSeleccionadoSeguimiento.id) ??
      alumnoSeleccionadoSeguimiento;
    return (
      <ProfesorSeguimientoAlumnoSection
        alumno={alumnoActualizado}
        onVolver={() => setAlumnoSeleccionadoSeguimiento(null)}
      />
    );
  }

  const alumnosActivosCount = alumnos.filter((a) => a.estado === 'ACTIVA').length;
  const alumnosInactivosCount = alumnos.length - alumnosActivosCount;

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-mis-alumnos"
      data-testid="profesor-home"
    >
      <div className="section-header">
        <div className="badge-system">Panel del Profesor • {cuentaProfesor.nombre}</div>
        <h1 id="titulo-mis-alumnos">Mis Alumnos</h1>
        <p className="subtitle">
          Registrá y administrá las cuentas de los alumnos asignados a tu cargo (
          <strong>{cuentaProfesor.correo}</strong>).
        </p>
      </div>

      <div className="admin-kpi-grid" aria-label="Resumen de tus alumnos">
        <div className="kpi-card">
          <span className="kpi-label">Alumnos a cargo</span>
          <strong className="kpi-value">{alumnos.length}</strong>
        </div>
        <div className="kpi-card kpi-card-ok">
          <span className="kpi-label">Activos</span>
          <strong className="kpi-value">{alumnosActivosCount}</strong>
        </div>
        <div className="kpi-card kpi-card-muted">
          <span className="kpi-label">Inactivos</span>
          <strong className="kpi-value">{alumnosInactivosCount}</strong>
        </div>
      </div>

      {mensajeAlumno && (
        <div
          className={`alert alert-${mensajeAlumno.tipo}`}
          role={mensajeAlumno.tipo === 'error' ? 'alert' : 'status'}
          data-testid="alumno-feedback"
        >
          {mensajeAlumno.texto}
        </div>
      )}

      {confirmacionEstado && (
        <div
          className={`card confirm-banner ${confirmacionEstado.nuevoEstado === 'INACTIVA' ? 'confirm-banner-warning' : 'confirm-banner-accent'}`}
          role="region"
          aria-label="Confirmar cambio de estado del alumno"
          data-testid="confirm-alumno-state-banner"
        >
          <div className="confirm-banner-body">
            <strong className="confirm-banner-title">
              {confirmacionEstado.nuevoEstado === 'INACTIVA'
                ? `¿Confirmás desactivar al alumno "${confirmacionEstado.alumno.nombre}"?`
                : `¿Confirmás reactivar al alumno "${confirmacionEstado.alumno.nombre}"?`}
            </strong>
            <p className="card-helper">
              {confirmacionEstado.nuevoEstado === 'INACTIVA'
                ? 'Se bloqueará su ingreso al sistema (incluyendo sesiones abiertas) y se conservarán todos sus datos y tu asignación como responsable.'
                : 'Se restaurará su acceso al sistema manteniendo sus datos intactos.'}
            </p>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={confirmarCambioEstadoAlumno}
              disabled={cambiandoEstadoId === confirmacionEstado.alumno.id}
              data-testid="confirm-alumno-state-button"
            >
              {cambiandoEstadoId === confirmacionEstado.alumno.id ? 'Procesando...' : 'Confirmar'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmacionEstado(null)}
              disabled={cambiandoEstadoId === confirmacionEstado.alumno.id}
              data-testid="cancel-alumno-state-button"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="admin-grid">
        <div className="admin-forms-col">
          <form
            onSubmit={manejarCrearAlumno}
            className="card form-stack admin-form-card"
            noValidate
            data-testid="create-alumno-form"
          >
            <div className="card-heading-group">
              <h2>Registrar nuevo alumno</h2>
              <p className="card-helper">
                El alumno quedará activo y asignado automáticamente bajo tu responsabilidad.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="nuevo-alumno-nombre">Nombre completo (1 a 100 caracteres)</label>
              <input
                id="nuevo-alumno-nombre"
                type="text"
                placeholder="Ej. Juan Pérez"
                value={nombreNuevoAlumno}
                onChange={(e) => setNombreNuevoAlumno(e.target.value)}
                disabled={creandoAlumno}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="nuevo-alumno-correo">Correo electrónico</label>
              <input
                id="nuevo-alumno-correo"
                type="email"
                placeholder="juan.perez@gimnasio.local"
                value={correoNuevoAlumno}
                onChange={(e) => setCorreoNuevoAlumno(e.target.value)}
                disabled={creandoAlumno}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="nuevo-alumno-contrasena">
                Contraseña inicial (8 a 128 caracteres)
              </label>
              <input
                id="nuevo-alumno-contrasena"
                type="password"
                placeholder="Mínimo 8 caracteres"
                value={contrasenaNuevoAlumno}
                onChange={(e) => setContrasenaNuevoAlumno(e.target.value)}
                disabled={creandoAlumno}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={creandoAlumno}
              data-testid="create-alumno-submit"
            >
              {creandoAlumno ? 'Registrando...' : 'Crear alumno'}
            </button>
          </form>

          {alumnoEnEdicion && (
            <form
              onSubmit={manejarGuardarEdicionAlumno}
              className="card form-stack edit-card"
              noValidate
              data-testid="edit-alumno-form"
            >
              <div className="card-heading-group">
                <div className="list-header">
                  <h2>Editar identidad del alumno</h2>
                  <span className="status-pill pill-info">Edición</span>
                </div>
                <p className="card-helper">
                  Modificando datos de <strong>{alumnoEnEdicion.nombre}</strong>.
                </p>
              </div>

              {mensajeEditarAlumno && (
                <div
                  className={`alert alert-${mensajeEditarAlumno.tipo}`}
                  role="alert"
                  data-testid="edit-alumno-error"
                >
                  {mensajeEditarAlumno.texto}
                </div>
              )}

              <div className="form-field">
                <label htmlFor="editar-alumno-nombre">Nombre completo</label>
                <input
                  id="editar-alumno-nombre"
                  type="text"
                  value={nombreEdicionAlumno}
                  onChange={(e) => setNombreEdicionAlumno(e.target.value)}
                  disabled={guardandoEdicion}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="editar-alumno-correo">Correo electrónico</label>
                <input
                  id="editar-alumno-correo"
                  type="email"
                  value={correoEdicionAlumno}
                  onChange={(e) => setCorreoEdicionAlumno(e.target.value)}
                  disabled={guardandoEdicion}
                  required
                />
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={guardandoEdicion}
                  data-testid="save-alumno-submit"
                >
                  {guardandoEdicion ? 'Guardando...' : 'Guardar cambios'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cancelarEdicionAlumno}
                  disabled={guardandoEdicion}
                  data-testid="cancel-edit-alumno"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="card list-card">
          <div className="list-header">
            <h2>Alumnos asignados a tu cargo ({alumnos?.length ?? 0})</h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={cargarMisAlumnos}
              disabled={cargandoAlumnos}
              data-testid="refresh-mis-alumnos"
            >
              Actualizar
            </button>
          </div>

          {errorListado && (
            <div className="alert alert-error" role="alert">
              {errorListado}
            </div>
          )}

          {cargandoAlumnos ? (
            <p className="empty-state" data-testid="mis-alumnos-loading">
              Cargando tus alumnos...
            </p>
          ) : alumnos.length === 0 ? (
            <div className="empty-state" data-testid="mis-alumnos-empty">
              <p>Todavía no tenés alumnos asignados a tu cargo.</p>
              <p className="card-helper">
                Utilizá el formulario para registrar a tu primer alumno.
              </p>
            </div>
          ) : (
            <ul className="profesor-list" data-testid="mis-alumnos-list">
              {alumnos.map((alumno) => {
                const enEdicion = alumnoEnEdicion?.id === alumno.id;
                return (
                  <li
                    key={alumno.id}
                    className={`profesor-item alumno-card-item ${enEdicion ? 'item-active' : ''} ${alumno.estado !== 'ACTIVA' ? 'catalogo-item-inactive' : ''}`}
                    data-testid={`alumno-item-${alumno.id}`}
                  >
                    <div className="entity-identity-row">
                      <span
                        className={`entity-avatar entity-avatar-student ${alumno.estado === 'ACTIVA' ? '' : 'entity-avatar-inactive'}`}
                        aria-hidden="true"
                      >
                        {obtenerInicialesAlumno(alumno.nombre)}
                      </span>
                      <div className="profesor-info">
                        <div className="profesor-title-row">
                          <span className="profesor-name">{alumno.nombre}</span>
                          <span
                            className={`status-pill ${alumno.estado === 'ACTIVA' ? 'pill-active' : 'pill-inactive'}`}
                            data-testid={`alumno-status-${alumno.id}`}
                          >
                            {alumno.estado}
                          </span>
                        </div>
                        <span className="profesor-email">{alumno.correo}</span>
                      </div>
                    </div>

                    <div className="alumno-card-actions">
                      <div className="alumno-nav-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm alumno-action-planes"
                          onClick={() => setAlumnoSeleccionadoPlanes(alumno)}
                          data-testid={`ver-planes-alumno-${alumno.id}`}
                        >
                          Planes
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setContextoSesionesPlanId(null);
                            setVolverAPlanesDesdeSesiones(false);
                            setAlumnoSeleccionadoSesiones(alumno);
                          }}
                          data-testid={`ver-sesiones-alumno-${alumno.id}`}
                        >
                          Ver seguimiento
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setAlumnoSeleccionadoSeguimiento(alumno)}
                          data-testid={`ver-seguimiento-alumno-${alumno.id}`}
                        >
                          Evolución y peso
                        </button>
                      </div>
                      <div className="alumno-account-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => iniciarEdicionAlumno(alumno)}
                          data-testid={`edit-alumno-${alumno.id}`}
                        >
                          Editar datos
                        </button>
                        {alumno.estado === 'ACTIVA' ? (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              setConfirmacionEstado({ alumno, nuevoEstado: 'INACTIVA' })
                            }
                            data-testid={`deactivate-alumno-${alumno.id}`}
                          >
                            Desactivar
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              setConfirmacionEstado({ alumno, nuevoEstado: 'ACTIVA' })
                            }
                            data-testid={`reactivate-alumno-${alumno.id}`}
                          >
                            Reactivar
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
