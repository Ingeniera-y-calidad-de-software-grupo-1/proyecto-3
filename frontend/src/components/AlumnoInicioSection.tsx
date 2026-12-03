import React from 'react';
import { CuentaAutenticada } from '../services/api';

interface AlumnoInicioSectionProps {
  cuentaAlumno: CuentaAutenticada;
  onIrMisPlanes?: () => void;
}

export const AlumnoInicioSection: React.FC<AlumnoInicioSectionProps> = ({
  cuentaAlumno,
  onIrMisPlanes,
}) => {
  return (
    <section
      className="section-container"
      aria-labelledby="titulo-inicio-alumno"
      data-testid="alumno-home"
    >
      <div className="section-header">
        <div className="badge-system">Panel del Alumno</div>
        <h1 id="titulo-inicio-alumno">Bienvenido/a, {cuentaAlumno.nombre}</h1>
        <p className="subtitle">
          Has ingresado con tu cuenta activa de alumno (<strong>{cuentaAlumno.correo}</strong>).
        </p>
      </div>

      <div className="card welcome-card alumno-welcome-card">
        <div className="card-heading-group alumno-welcome-heading">
          <h2>Tu perfil de entrenamiento</h2>
          <p className="card-helper">
            Consultá tus rutinas vigentes, registrá tu bienestar diario y seguí tu progreso desde el
            celular o la computadora.
          </p>
        </div>

        <div className="account-summary">
          <div className="summary-row">
            <span className="summary-label">Rol asignado:</span>
            <span className="summary-value">Alumno</span>
          </div>
          <div className="summary-row">
            <span className="summary-label">Estado de la cuenta:</span>
            <span className="summary-value status-pill pill-active">{cuentaAlumno.estado}</span>
          </div>
        </div>
        {onIrMisPlanes && (
          <div className="form-actions alumno-welcome-actions">
            <button
              type="button"
              className="btn btn-primary alumno-welcome-cta"
              onClick={onIrMisPlanes}
              data-testid="ir-mis-planes-button"
            >
              Ver mis planes de entrenamiento
            </button>
          </div>
        )}
        <p className="card-helper">
          Desde la barra superior podés consultar tus planes publicados, y desde tu menú de perfil
          administrar tu contraseña personal o cerrar tu sesión de forma segura.
        </p>
      </div>
    </section>
  );
};
