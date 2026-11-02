import React, { useState } from 'react';
import { apiIdentidad, ErrorApi } from '../services/api';

interface CambiarContrasenaSectionProps {
  onSesionExpirada: (mensaje: string) => void;
}

export const CambiarContrasenaSection: React.FC<CambiarContrasenaSectionProps> = ({
  onSesionExpirada,
}) => {
  const [contrasenaActual, setContrasenaActual] = useState('');
  const [nuevaContrasena, setNuevaContrasena] = useState('');
  const [confirmacionContrasena, setConfirmacionContrasena] = useState('');
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false);
  const [mensajeCambioContrasena, setMensajeCambioContrasena] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  const manejarCambioContrasena = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensajeCambioContrasena(null);

    if (contrasenaActual.length === 0) {
      setMensajeCambioContrasena({
        tipo: 'error',
        texto: 'Debe ingresar su contraseña actual.',
      });
      return;
    }

    if (nuevaContrasena.length < 8 || nuevaContrasena.length > 128) {
      setMensajeCambioContrasena({
        tipo: 'error',
        texto: 'La nueva contraseña debe tener entre 8 y 128 caracteres.',
      });
      return;
    }

    if (nuevaContrasena !== confirmacionContrasena) {
      setMensajeCambioContrasena({
        tipo: 'error',
        texto: 'La confirmación de la nueva contraseña no coincide.',
      });
      return;
    }

    setCambiandoContrasena(true);
    try {
      const mensaje = await apiIdentidad.cambiarContrasena(contrasenaActual, nuevaContrasena);
      setContrasenaActual('');
      setNuevaContrasena('');
      setConfirmacionContrasena('');
      setMensajeCambioContrasena({
        tipo: 'exito',
        texto: mensaje,
      });
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setMensajeCambioContrasena({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.',
      });
    } finally {
      setCambiandoContrasena(false);
    }
  };

  return (
    <section className="section-container" aria-labelledby="titulo-cambiar-contrasena">
      <div className="section-header">
        <h1 id="titulo-cambiar-contrasena">Cambiar mi contraseña</h1>
        <p className="subtitle">
          Para actualizar tu contraseña debes confirmar tu contraseña actual. La nueva debe tener
          entre 8 y 128 caracteres.
        </p>
      </div>

      {mensajeCambioContrasena && (
        <div
          className={`alert alert-${mensajeCambioContrasena.tipo}`}
          role={mensajeCambioContrasena.tipo === 'error' ? 'alert' : 'status'}
          data-testid="password-change-feedback"
        >
          {mensajeCambioContrasena.texto}
        </div>
      )}

      <form
        onSubmit={manejarCambioContrasena}
        className="card form-stack max-w-form"
        noValidate
        data-testid="password-change-form"
      >
        <div className="form-field">
          <label htmlFor="actual-contrasena">Contraseña actual</label>
          <input
            id="actual-contrasena"
            type="password"
            autoComplete="current-password"
            value={contrasenaActual}
            onChange={(e) => setContrasenaActual(e.target.value)}
            disabled={cambiandoContrasena}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="nueva-contrasena">Nueva contraseña (8 a 128 caracteres)</label>
          <input
            id="nueva-contrasena"
            type="password"
            autoComplete="new-password"
            value={nuevaContrasena}
            onChange={(e) => setNuevaContrasena(e.target.value)}
            disabled={cambiandoContrasena}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="confirmar-contrasena">Confirmar nueva contraseña</label>
          <input
            id="confirmar-contrasena"
            type="password"
            autoComplete="new-password"
            value={confirmacionContrasena}
            onChange={(e) => setConfirmacionContrasena(e.target.value)}
            disabled={cambiandoContrasena}
            required
          />
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={cambiandoContrasena}
            data-testid="password-change-submit"
          >
            {cambiandoContrasena ? 'Guardando...' : 'Actualizar contraseña'}
          </button>
        </div>
      </form>
    </section>
  );
};
