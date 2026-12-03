import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AdminAlumnosReasignacionSection } from './components/AdminAlumnosReasignacionSection';
import { AdminProfesoresSection } from './components/AdminProfesoresSection';
import { AlumnoInicioSection } from './components/AlumnoInicioSection';
import { AlumnoMisPlanesSection } from './components/AlumnoMisPlanesSection';
import { AlumnoPesoCorporalSection } from './components/AlumnoPesoCorporalSection';
import { AlumnoEvolucionCargasSection } from './components/AlumnoEvolucionCargasSection';
import { CambiarContrasenaSection } from './components/CambiarContrasenaSection';
import { ProfesorCatalogoEjerciciosSection } from './components/ProfesorCatalogoEjerciciosSection';
import { ProfesorMisAlumnosSection } from './components/ProfesorMisAlumnosSection';
import {
  apiIdentidad,
  CuentaAutenticada,
  establecerTokenCsrfCliente,
  RolCuenta,
} from './services/api';

type SeccionActiva =
  | 'inicio'
  | 'admin-alumnos'
  | 'profesor-ejercicios'
  | 'alumno-planes'
  | 'alumno-peso'
  | 'alumno-evolucion'
  | 'contrasena';

function formatearEtiquetaRol(rol: RolCuenta): string {
  switch (rol) {
    case 'ADMINISTRADOR':
      return 'Administrador';
    case 'PROFESOR':
      return 'Profesor';
    case 'ALUMNO':
      return 'Alumno';
  }
}

function obtenerInicialesCuenta(nombre?: string | null): string {
  const partes = (nombre ?? '')
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (partes.length === 0) return 'U';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export const App: React.FC = () => {
  const [cargandoSesion, setCargandoSesion] = useState<boolean>(true);
  const [errorConexionInicial, setErrorConexionInicial] = useState<string | null>(null);
  const [cuentaActual, setCuentaActual] = useState<CuentaAutenticada | null>(null);
  const [seccionActiva, setSeccionActiva] = useState<SeccionActiva>('inicio');
  const [avisoGlobal, setAvisoGlobal] = useState<{
    tipo: 'exito' | 'error' | 'info';
    texto: string;
  } | null>(null);
  const [menuPerfilAbierto, setMenuPerfilAbierto] = useState(false);
  const menuPerfilRef = useRef<HTMLDivElement | null>(null);

  // Estado formulario de ingreso (HU-01)
  const [correoLogin, setCorreoLogin] = useState('');
  const [contrasenaLogin, setContrasenaLogin] = useState('');
  const [enviandoLogin, setEnviandoLogin] = useState(false);
  const [errorLogin, setErrorLogin] = useState<string | null>(null);

  const manejarSesionInvalida = useCallback((mensaje?: string) => {
    setCuentaActual(null);
    establecerTokenCsrfCliente(null);
    setSeccionActiva('inicio');
    setMenuPerfilAbierto(false);
    if (mensaje) {
      setErrorLogin(mensaje);
    }
  }, []);

  useEffect(() => {
    if (!menuPerfilAbierto) return;

    const manejarClickFuera = (event: MouseEvent) => {
      if (menuPerfilRef.current && !menuPerfilRef.current.contains(event.target as Node)) {
        setMenuPerfilAbierto(false);
      }
    };

    const manejarTecla = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuPerfilAbierto(false);
      }
    };

    document.addEventListener('mousedown', manejarClickFuera);
    document.addEventListener('keydown', manejarTecla);
    return () => {
      document.removeEventListener('mousedown', manejarClickFuera);
      document.removeEventListener('keydown', manejarTecla);
    };
  }, [menuPerfilAbierto]);

  const verificarSesionInicial = useCallback(async () => {
    setCargandoSesion(true);
    setErrorConexionInicial(null);
    try {
      const cuenta = await apiIdentidad.obtenerSesionActual();
      setCuentaActual(cuenta);
    } catch (err) {
      setCuentaActual(null);
      setErrorConexionInicial(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servidor para verificar la sesión.',
      );
    } finally {
      setCargandoSesion(false);
    }
  }, []);

  useEffect(() => {
    verificarSesionInicial();
  }, [verificarSesionInicial]);

  const manejarIngreso = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorLogin(null);
    setAvisoGlobal(null);

    if (correoLogin.trim().length === 0 || contrasenaLogin.length === 0) {
      setErrorLogin('Debe completar su correo electrónico y contraseña.');
      return;
    }

    setEnviandoLogin(true);
    try {
      const cuenta = await apiIdentidad.iniciarSesion(correoLogin, contrasenaLogin);
      setCuentaActual(cuenta);
      setContrasenaLogin('');
      setSeccionActiva('inicio');
    } catch (err) {
      setErrorLogin(
        err instanceof Error ? err.message : 'Correo electrónico o contraseña inválidos.',
      );
    } finally {
      setEnviandoLogin(false);
    }
  };

  const manejarCerrarSesion = async () => {
    setAvisoGlobal(null);
    try {
      await apiIdentidad.cerrarSesion();
    } catch {
      // Si la sesión ya expiró en servidor, limpiamos igualmente el estado local
    }
    manejarSesionInvalida();
    setAvisoGlobal({
      tipo: 'info',
      texto: 'Ha cerrado su sesión correctamente.',
    });
  };

  if (cargandoSesion) {
    return (
      <main className="app-shell centered-shell auth-shell" role="main">
        <section
          className="card status-card loading auth-loading-card"
          aria-live="polite"
          data-testid="status-loading"
        >
          <span className="brand-emblem brand-emblem-lg" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" focusable="false">
              <path d="M20.57 14.86 22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43 1.43 1.43 2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43z" />
            </svg>
          </span>
          <p className="auth-loading-brand">Sistema de Entrenamiento de Gimnasio</p>
          <div className="status-indicator">
            <span className="spinner" aria-hidden="true"></span>
            <span>Verificando sesión activa...</span>
          </div>
          <p className="status-details">Recuperando identidad desde el servidor.</p>
        </section>
      </main>
    );
  }

  if (!cuentaActual) {
    return (
      <main className="app-shell centered-shell auth-shell" role="main">
        <div className="login-container">
          <div className="card login-card">
            <header className="login-header">
              <div className="login-card-brand">
                <span className="brand-emblem" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" focusable="false">
                    <path d="M20.57 14.86 22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43 1.43 1.43 2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43z" />
                  </svg>
                </span>
                <div className="badge-system badge-system-inline">Gimnasio • Acceso al Sistema</div>
              </div>
              <h1>Ingreso a tu Cuenta</h1>
              <p className="subtitle">
                Identidad y acceso por rol para administración, profesores y alumnos.
              </p>
            </header>

            {errorConexionInicial && (
              <div className="alert alert-error" role="alert" data-testid="connection-error">
                <p>{errorConexionInicial}</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={verificarSesionInicial}
                >
                  Reintentar conexión
                </button>
              </div>
            )}

            {avisoGlobal && (
              <div
                className={`alert alert-${avisoGlobal.tipo}`}
                role="status"
                data-testid="global-notice"
              >
                {avisoGlobal.texto}
              </div>
            )}

            {errorLogin && (
              <div className="alert alert-error" role="alert" data-testid="login-error">
                {errorLogin}
              </div>
            )}

            <form
              onSubmit={manejarIngreso}
              className="form-stack login-form"
              noValidate
              data-testid="login-form"
            >
              <div className="form-field">
                <label htmlFor="login-correo">Correo electrónico</label>
                <input
                  id="login-correo"
                  name="correo"
                  type="email"
                  autoComplete="username"
                  placeholder="ejemplo@gimnasio.local"
                  value={correoLogin}
                  onChange={(e) => setCorreoLogin(e.target.value)}
                  disabled={enviandoLogin}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="login-contrasena">Contraseña</label>
                <input
                  id="login-contrasena"
                  name="contrasena"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Ingresa tu contraseña"
                  value={contrasenaLogin}
                  onChange={(e) => setContrasenaLogin(e.target.value)}
                  disabled={enviandoLogin}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block login-submit-btn"
                disabled={enviandoLogin}
                data-testid="login-submit"
              >
                {enviandoLogin ? 'Ingresando...' : 'Ingresar'}
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="app-layout">
      <header className="topbar" role="banner">
        <div className="topbar-brand">
          <span className="brand-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" focusable="false">
              <path d="M20.57 14.86 22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43 1.43 1.43 2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43 1.43-1.43-1.43-1.43z" />
            </svg>
          </span>
          <div className="brand-text-group">
            <span className="brand-title">Sistema de Entrenamiento de Gimnasio</span>
            <span className="brand-tagline">Gestión &amp; Rendimiento</span>
          </div>
        </div>

        <nav className="topbar-nav" aria-label="Navegación principal">
          <button
            type="button"
            className={`nav-tab ${seccionActiva === 'inicio' ? 'active' : ''}`}
            onClick={() => setSeccionActiva('inicio')}
            data-testid="nav-inicio"
          >
            {cuentaActual.rol === 'ADMINISTRADOR'
              ? 'Profesores'
              : cuentaActual.rol === 'PROFESOR'
                ? 'Mis alumnos'
                : 'Inicio'}
          </button>

          {cuentaActual.rol === 'ADMINISTRADOR' && (
            <button
              type="button"
              className={`nav-tab ${seccionActiva === 'admin-alumnos' ? 'active' : ''}`}
              onClick={() => setSeccionActiva('admin-alumnos')}
              data-testid="nav-admin-alumnos"
            >
              Alumnos y Reasignación
            </button>
          )}

          {cuentaActual.rol === 'PROFESOR' && (
            <button
              type="button"
              className={`nav-tab ${seccionActiva === 'profesor-ejercicios' ? 'active' : ''}`}
              onClick={() => setSeccionActiva('profesor-ejercicios')}
              data-testid="nav-ejercicios"
            >
              Ejercicios
            </button>
          )}

          {cuentaActual.rol === 'ALUMNO' && (
            <>
              <button
                type="button"
                className={`nav-tab ${seccionActiva === 'alumno-planes' ? 'active' : ''}`}
                onClick={() => setSeccionActiva('alumno-planes')}
                data-testid="nav-mis-planes"
              >
                Mis planes
              </button>
              <button
                type="button"
                className={`nav-tab ${seccionActiva === 'alumno-peso' ? 'active' : ''}`}
                onClick={() => setSeccionActiva('alumno-peso')}
                data-testid="nav-mi-peso"
              >
                Mi peso corporal
              </button>
              <button
                type="button"
                className={`nav-tab ${seccionActiva === 'alumno-evolucion' ? 'active' : ''}`}
                onClick={() => setSeccionActiva('alumno-evolucion')}
                data-testid="nav-mi-evolucion"
              >
                Evolución de cargas
              </button>
            </>
          )}

        </nav>

        <div className="topbar-user" ref={menuPerfilRef} data-testid="user-identity">
          <button
            type="button"
            className={`user-menu-trigger ${menuPerfilAbierto ? 'is-open' : ''}`}
            onClick={() => setMenuPerfilAbierto((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={menuPerfilAbierto}
            aria-controls="user-profile-dropdown"
            data-testid="user-menu-trigger"
          >
            <span className="user-menu-avatar" aria-hidden="true">
              {obtenerInicialesCuenta(cuentaActual.nombre)}
            </span>
            <span className="user-menu-meta">
              <span className="user-name" data-testid="user-name">
                {cuentaActual.nombre}
              </span>
              <span className="role-badge" data-testid="user-role">
                {formatearEtiquetaRol(cuentaActual.rol)}
              </span>
            </span>
            <svg
              className="user-menu-chevron"
              viewBox="0 0 20 20"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <polyline points="6 8 10 12 14 8" />
            </svg>
          </button>

          {menuPerfilAbierto && (
            <div
              id="user-profile-dropdown"
              className="user-menu-dropdown"
              role="menu"
              aria-label="Menú de perfil"
              data-testid="user-menu-dropdown"
            >
              <div className="user-menu-header">
                <span className="user-menu-avatar user-menu-avatar-lg" aria-hidden="true">
                  {obtenerInicialesCuenta(cuentaActual.nombre)}
                </span>
                <div className="user-menu-header-info">
                  <strong className="user-menu-header-name">{cuentaActual.nombre}</strong>
                  <span className="user-menu-header-email">{cuentaActual.correo}</span>
                  <span className="role-badge">{formatearEtiquetaRol(cuentaActual.rol)}</span>
                </div>
              </div>
              <div className="user-menu-divider" role="separator" />
              <div className="user-menu-actions">
                <button
                  type="button"
                  role="menuitem"
                  className={`user-menu-item ${seccionActiva === 'contrasena' ? 'is-active' : ''}`}
                  onClick={() => {
                    setSeccionActiva('contrasena');
                    setMenuPerfilAbierto(false);
                  }}
                  data-testid="nav-cambiar-contrasena"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span>Cambiar mi contraseña</span>
                </button>
                <div className="user-menu-divider" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  className="user-menu-item user-menu-item-logout"
                  onClick={() => {
                    setMenuPerfilAbierto(false);
                    manejarCerrarSesion();
                  }}
                  data-testid="logout-button"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="main-content" role="main">
        {seccionActiva === 'contrasena' && (
          <CambiarContrasenaSection onSesionExpirada={manejarSesionInvalida} />
        )}

        {seccionActiva === 'inicio' && cuentaActual.rol === 'ADMINISTRADOR' && (
          <AdminProfesoresSection onSesionExpirada={manejarSesionInvalida} />
        )}

        {seccionActiva === 'admin-alumnos' && cuentaActual.rol === 'ADMINISTRADOR' && (
          <AdminAlumnosReasignacionSection onSesionExpirada={manejarSesionInvalida} />
        )}

        {seccionActiva === 'inicio' && cuentaActual.rol === 'PROFESOR' && (
          <ProfesorMisAlumnosSection
            cuentaProfesor={cuentaActual}
            onSesionExpirada={manejarSesionInvalida}
          />
        )}

        {seccionActiva === 'profesor-ejercicios' && cuentaActual.rol === 'PROFESOR' && (
          <ProfesorCatalogoEjerciciosSection onSesionExpirada={manejarSesionInvalida} />
        )}

        {seccionActiva === 'inicio' && cuentaActual.rol === 'ALUMNO' && (
          <AlumnoInicioSection
            cuentaAlumno={cuentaActual}
            onIrMisPlanes={() => setSeccionActiva('alumno-planes')}
          />
        )}

        {seccionActiva === 'alumno-planes' && cuentaActual.rol === 'ALUMNO' && (
          <AlumnoMisPlanesSection
            cuentaAlumno={cuentaActual}
            onSesionExpirada={manejarSesionInvalida}
          />
        )}

        {seccionActiva === 'alumno-peso' && cuentaActual.rol === 'ALUMNO' && (
          <AlumnoPesoCorporalSection />
        )}

        {seccionActiva === 'alumno-evolucion' && cuentaActual.rol === 'ALUMNO' && (
          <AlumnoEvolucionCargasSection />
        )}
      </main>
    </div>
  );
};

export default App;
