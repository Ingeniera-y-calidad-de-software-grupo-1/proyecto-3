import React, { useState, useEffect, useCallback } from 'react';
import {
  AlumnoAdministracionDto,
  apiIdentidad,
  CuentaAutenticada,
  ErrorApi,
  RegistroReasignacionDto,
} from '../services/api';

interface AdminAlumnosReasignacionSectionProps {
  onSesionExpirada: (mensaje: string) => void;
}

function obtenerIniciales(nombre: string): string {
  const partes = nombre
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (partes.length === 0) return 'A';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export const AdminAlumnosReasignacionSection: React.FC<AdminAlumnosReasignacionSectionProps> = ({
  onSesionExpirada,
}) => {
  const [alumnos, setAlumnos] = useState<AlumnoAdministracionDto[]>([]);
  const [profesores, setProfesores] = useState<CuentaAutenticada[]>([]);
  const [historial, setHistorial] = useState<RegistroReasignacionDto[]>([]);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [mensajeTransferencia, setMensajeTransferencia] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  // Selección de destino por alumno (alumnoId -> nuevoProfesorId)
  const [destinoPorAlumno, setDestinoPorAlumno] = useState<Record<string, string>>({});

  // Confirmación antes de transferir (MCA-13.2)
  const [confirmacionTransferencia, setConfirmacionTransferencia] = useState<{
    alumno: AlumnoAdministracionDto;
    profesorDestino: CuentaAutenticada;
  } | null>(null);
  const [transfiriendoId, setTransfiriendoId] = useState<string | null>(null);

  // Filtro opcional de historial por alumno
  const [filtroAlumnoId, setFiltroAlumnoId] = useState<string>('');

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorCarga(null);
    try {
      const [listaAlumnos, listaProfesores, listaHistorial] = await Promise.all([
        apiIdentidad.listarAlumnosAdministracion(),
        apiIdentidad.listarProfesores(),
        apiIdentidad.listarHistorialReasignaciones(filtroAlumnoId || undefined),
      ]);
      setAlumnos(listaAlumnos);
      setProfesores(listaProfesores);
      setHistorial(listaHistorial);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado o fue cerrada. Ingrese nuevamente.');
        return;
      }
      setErrorCarga(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la información administrativa de alumnos.',
      );
    } finally {
      setCargando(false);
    }
  }, [filtroAlumnoId, onSesionExpirada]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const profesoresActivos = profesores.filter((p) => p.estado === 'ACTIVA');

  const iniciarConfirmacionTransferencia = (alumno: AlumnoAdministracionDto) => {
    setMensajeTransferencia(null);
    const destinoSeleccionadoId = destinoPorAlumno[alumno.id] || '';
    if (!destinoSeleccionadoId) {
      setMensajeTransferencia({
        tipo: 'error',
        texto: `Seleccioná un profesor activo de destino para transferir a "${alumno.nombre}".`,
      });
      return;
    }

    const destino = profesoresActivos.find((p) => p.id === destinoSeleccionadoId);
    if (!destino) {
      setMensajeTransferencia({
        tipo: 'error',
        texto: 'El profesor de destino seleccionado no se encuentra disponible.',
      });
      return;
    }

    setConfirmacionTransferencia({
      alumno,
      profesorDestino: destino,
    });
  };

  const ejecutarTransferenciaConfirmada = async () => {
    if (!confirmacionTransferencia) {
      return;
    }

    const { alumno, profesorDestino } = confirmacionTransferencia;
    setMensajeTransferencia(null);
    setTransfiriendoId(alumno.id);

    try {
      const resultado = await apiIdentidad.reasignarAlumno(alumno.id, profesorDestino.id);
      setConfirmacionTransferencia(null);
      setDestinoPorAlumno((prev) => ({ ...prev, [alumno.id]: '' }));
      setMensajeTransferencia({
        tipo: 'exito',
        texto: `Alumno "${resultado.alumno.nombre}" transferido de "${resultado.registro.profesorOrigenNombre}" a "${resultado.registro.profesorDestinoNombre}".`,
      });
      await cargarDatos();
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setConfirmacionTransferencia(null);
      setMensajeTransferencia({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo completar la reasignación.',
      });
    } finally {
      setTransfiriendoId(null);
    }
  };

  return (
    <section
      className="section-container"
      aria-labelledby="titulo-admin-alumnos"
      data-testid="admin-alumnos-section"
    >
      <div className="section-header">
        <div className="badge-system">Panel de Administración • Asignaciones</div>
        <h1 id="titulo-admin-alumnos">Alumnos y Reasignación de Responsable</h1>
        <p className="subtitle">
          Consultá la identidad, estado y profesor responsable actual de cada alumno, o transferí su
          atención a otro profesor activo sin exponer datos deportivos.
        </p>
      </div>

      <div className="admin-kpi-grid" aria-label="Resumen administrativo de asignaciones">
        <div className="kpi-card">
          <span className="kpi-label">Alumnos registrados</span>
          <strong className="kpi-value">{alumnos.length}</strong>
        </div>
        <div className="kpi-card kpi-card-ok">
          <span className="kpi-label">Profesores activos</span>
          <strong className="kpi-value">{profesoresActivos.length}</strong>
        </div>
        <div className="kpi-card kpi-card-info">
          <span className="kpi-label">Transferencias registradas</span>
          <strong className="kpi-value">{historial.length}</strong>
        </div>
      </div>

      {mensajeTransferencia && (
        <div
          className={`alert alert-${mensajeTransferencia.tipo}`}
          role={mensajeTransferencia.tipo === 'error' ? 'alert' : 'status'}
          data-testid="reassign-feedback"
        >
          {mensajeTransferencia.texto}
        </div>
      )}

      {confirmacionTransferencia && (
        <div
          className="card confirm-banner confirm-banner-accent"
          role="region"
          aria-label="Confirmar transferencia de profesor responsable"
          data-testid="confirm-reassign-banner"
        >
          <div className="confirm-banner-body">
            <strong className="confirm-banner-title">
              ¿Confirmás transferir a &ldquo;{confirmacionTransferencia.alumno.nombre}&rdquo;?
            </strong>
            <p className="card-helper">
              Responsable actual:{' '}
              <strong>{confirmacionTransferencia.alumno.profesorResponsable.nombre}</strong> → Nuevo
              responsable: <strong>{confirmacionTransferencia.profesorDestino.nombre}</strong>. Se
              conservará el estado del alumno ({confirmacionTransferencia.alumno.estado}) y se
              registrará la transferencia en el historial administrativo.
            </p>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={ejecutarTransferenciaConfirmada}
              disabled={transfiriendoId === confirmacionTransferencia.alumno.id}
              data-testid="confirm-reassign-button"
            >
              {transfiriendoId === confirmacionTransferencia.alumno.id
                ? 'Transfiriendo...'
                : 'Confirmar transferencia'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirmacionTransferencia(null)}
              disabled={transfiriendoId === confirmacionTransferencia.alumno.id}
              data-testid="cancel-reassign-button"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {errorCarga && (
        <div className="alert alert-error" role="alert">
          {errorCarga}
        </div>
      )}

      <div className="card list-card">
        <div className="list-header">
          <h2>Listado administrativo de alumnos ({alumnos.length})</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={cargarDatos}
            disabled={cargando}
            data-testid="refresh-admin-alumnos"
          >
            Actualizar
          </button>
        </div>

        {cargando ? (
          <p className="empty-state" data-testid="admin-alumnos-loading">
            Cargando alumnos y asignaciones...
          </p>
        ) : alumnos.length === 0 ? (
          <div className="empty-state" data-testid="admin-alumnos-empty">
            <p>No hay alumnos registrados en el gimnasio todavía.</p>
            <p className="card-helper">
              Los profesores activos pueden dar de alta a sus alumnos desde su propio panel.
            </p>
          </div>
        ) : (
          <ul className="profesor-list" data-testid="admin-alumnos-list">
            {alumnos.map((alumno) => {
              const destinosDisponibles = profesoresActivos.filter(
                (p) => p.id !== alumno.profesorResponsable.id,
              );
              const valorSeleccionado = destinoPorAlumno[alumno.id] ?? '';

              return (
                <li
                  key={alumno.id}
                  className="profesor-item admin-alumno-item"
                  data-testid={`admin-alumno-item-${alumno.id}`}
                >
                  <div className="entity-identity-row">
                    <span
                      className={`entity-avatar entity-avatar-student ${alumno.estado === 'ACTIVA' ? '' : 'entity-avatar-inactive'}`}
                      aria-hidden="true"
                    >
                      {obtenerIniciales(alumno.nombre)}
                    </span>
                    <div className="profesor-info">
                      <div className="profesor-title-row">
                        <span className="profesor-name">{alumno.nombre}</span>
                        <span
                          className={`status-pill ${alumno.estado === 'ACTIVA' ? 'pill-active' : 'pill-inactive'}`}
                          data-testid={`admin-alumno-status-${alumno.id}`}
                        >
                          {alumno.estado}
                        </span>
                      </div>
                      <span className="profesor-email">{alumno.correo}</span>
                      <span
                        className="responsable-tag"
                        data-testid={`admin-alumno-responsable-${alumno.id}`}
                      >
                        Profesor responsable actual:{' '}
                        <strong>{alumno.profesorResponsable.nombre}</strong> (
                        {alumno.profesorResponsable.correo})
                      </span>
                    </div>
                  </div>

                  <div className="reassign-controls">
                    {destinosDisponibles.length === 0 ? (
                      <span
                        className="card-helper"
                        data-testid={`no-destino-disponible-${alumno.id}`}
                      >
                        No hay otro profesor activo disponible para transferir.
                      </span>
                    ) : (
                      <div className="reassign-action-group">
                        <label htmlFor={`select-destino-${alumno.id}`} className="sr-only-label">
                          Nuevo profesor responsable para {alumno.nombre}
                        </label>
                        <select
                          id={`select-destino-${alumno.id}`}
                          className="select-input"
                          value={valorSeleccionado}
                          onChange={(e) =>
                            setDestinoPorAlumno((prev) => ({
                              ...prev,
                              [alumno.id]: e.target.value,
                            }))
                          }
                          data-testid={`select-destino-${alumno.id}`}
                        >
                          <option value="">Seleccionar nuevo profesor...</option>
                          {destinosDisponibles.map((dest) => (
                            <option key={dest.id} value={dest.id}>
                              {dest.nombre} ({dest.correo})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => iniciarConfirmacionTransferencia(alumno)}
                          data-testid={`prepare-reassign-${alumno.id}`}
                        >
                          Transferir
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="card list-card" data-testid="historial-reasignaciones-card">
        <div className="list-header">
          <h2>Historial administrativo de asignaciones ({historial.length})</h2>
          {alumnos.length > 0 && (
            <div className="reassign-action-group">
              <label htmlFor="filtro-historial-alumno" className="card-helper">
                Filtrar por alumno:
              </label>
              <select
                id="filtro-historial-alumno"
                className="select-input"
                value={filtroAlumnoId}
                onChange={(e) => setFiltroAlumnoId(e.target.value)}
                data-testid="filter-historial-alumno"
              >
                <option value="">Todos los alumnos</option>
                {alumnos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {historial.length === 0 ? (
          <div className="empty-state" data-testid="historial-reasignaciones-empty">
            <p>Sin transferencias registradas.</p>
          </div>
        ) : (
          <ul className="profesor-list" data-testid="historial-reasignaciones-list">
            {historial.map((reg) => (
              <li
                key={reg.id}
                className="profesor-item historial-item"
                data-testid={`historial-item-${reg.id}`}
              >
                <div className="profesor-info historial-info">
                  <div className="profesor-title-row">
                    <span className="profesor-name">{reg.alumnoNombre}</span>
                    <span className="status-pill pill-info">Transferencia</span>
                  </div>
                  <div className="historial-flow">
                    <span>
                      Origen: <strong>{reg.profesorOrigenNombre}</strong>
                    </span>
                    <span className="historial-arrow" aria-hidden="true">
                      →
                    </span>
                    <span>
                      Destino: <strong>{reg.profesorDestinoNombre}</strong>
                    </span>
                  </div>
                  <span className="card-helper historial-meta">
                    Autorizado por: {reg.administradorNombre} • Fecha:{' '}
                    {new Date(reg.instante).toLocaleString('es-AR')}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
