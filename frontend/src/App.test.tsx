import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { establecerTokenCsrfCliente } from './services/api';

function respuestaJson(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('App - Identidad, Profesores, Alumnos y Reasignación (HU-01, HU-02, HU-12, HU-13)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    establecerTokenCsrfCliente(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('muestra el estado de carga mientras recupera la sesión actual desde el backend', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => new Promise(() => {})),
    );

    render(<App />);

    expect(screen.getByTestId('status-loading')).toBeInTheDocument();
    expect(screen.getByText(/verificando sesión activa/i)).toBeInTheDocument();
  });

  it('MCA-01.2: muestra la pantalla de ingreso cuando no hay sesión y exhibe el mensaje genérico ante credenciales inválidas', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(401, { codigo: 'NO_AUTORIZADO', mensaje: 'Sesión no autenticada.' });
      }
      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-token-1' });
      }
      if (url.endsWith('/api/auth/login')) {
        return respuestaJson(401, {
          codigo: 'CREDENCIALES_INVALIDAS',
          mensaje: 'Correo electrónico o contraseña inválidos.',
        });
      }
      throw new Error(`URL inesperada: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('login-form')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/correo electrónico/i), 'inexistente@gimnasio.local');
    await user.type(screen.getByLabelText(/contraseña/i), 'ClaveIncorrecta123');
    await user.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('login-error')).toHaveTextContent(
        'Correo electrónico o contraseña inválidos.',
      );
    });
  });

  it('MCA-01.1, MCA-12.1, MCA-12.2, MCA-12.3 y MCA-12.4: permite al administrador crear, editar, ver rechazo de desactivación con alumnos y desactivar/reactivar un profesor libre', async () => {
    const listaProfesores: Array<{
      id: string;
      nombre: string;
      correo: string;
      rol: 'PROFESOR';
      estado: 'ACTIVA' | 'INACTIVA';
    }> = [];
    let tieneAlumnosAsignados = true;

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(401, { codigo: 'NO_AUTORIZADO', mensaje: 'Sin sesión' });
      }
      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-admin' });
      }
      if (url.endsWith('/api/auth/login') && metodo === 'POST') {
        return respuestaJson(200, {
          cuenta: {
            id: 'admin-1',
            nombre: 'Administrador Principal',
            correo: 'admin@gimnasio.local',
            rol: 'ADMINISTRADOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-admin-autenticado',
        });
      }
      if (url.endsWith('/api/profesores') && metodo === 'GET') {
        return respuestaJson(200, { profesores: [...listaProfesores] });
      }
      if (url.endsWith('/api/profesores') && metodo === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          nombre: string;
          correo: string;
        };
        const nuevo = {
          id: 'prof-1',
          nombre: body.nombre.trim(),
          correo: body.correo.trim().toLowerCase(),
          rol: 'PROFESOR' as const,
          estado: 'ACTIVA' as const,
        };
        listaProfesores.push(nuevo);
        return respuestaJson(201, { profesor: nuevo });
      }
      if (url.endsWith('/api/profesores/prof-1') && metodo === 'PUT') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          nombre: string;
          correo: string;
        };
        listaProfesores[0] = {
          ...listaProfesores[0],
          nombre: body.nombre.trim(),
          correo: body.correo.trim().toLowerCase(),
        };
        return respuestaJson(200, { profesor: listaProfesores[0] });
      }
      if (url.endsWith('/api/profesores/prof-1/estado') && metodo === 'PATCH') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          estado: 'ACTIVA' | 'INACTIVA';
        };
        if (body.estado === 'INACTIVA' && tieneAlumnosAsignados) {
          return respuestaJson(409, {
            codigo: 'DESACTIVACION_PROFESOR_CON_ALUMNOS',
            mensaje:
              'No se puede desactivar el profesor porque tiene 1 alumno(s) asignado(s). Debe reasignarlos primero a otro profesor activo.',
          });
        }
        listaProfesores[0] = {
          ...listaProfesores[0],
          estado: body.estado,
        };
        return respuestaJson(200, { profesor: listaProfesores[0] });
      }
      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('login-form')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/correo electrónico/i), 'admin@gimnasio.local');
    await user.type(screen.getByLabelText(/contraseña/i), 'AdminDemo2026!');
    await user.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('user-name')).toHaveTextContent('Administrador Principal');
      expect(screen.getByTestId('user-role')).toHaveTextContent('Administrador');
    });

    expect(screen.getByTestId('profesores-empty')).toBeInTheDocument();

    // Crear un profesor
    await user.type(screen.getByLabelText(/nombre completo/i), 'Laura Gómez');
    await user.type(
      screen.getByLabelText('Correo electrónico', { selector: '#nuevo-profesor-correo' }),
      'LAURA.GOMEZ@gimnasio.local',
    );
    await user.type(screen.getByLabelText(/contraseña inicial/i), 'ProfeLaura123');
    await user.click(screen.getByTestId('create-profesor-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-item-prof-1')).toBeInTheDocument();
    });

    // Editar datos del profesor creado
    await user.click(screen.getByTestId('edit-profesor-prof-1'));
    const inputNombreEdicion = screen.getByLabelText('Nombre completo', {
      selector: '#editar-profesor-nombre',
    });
    await user.clear(inputNombreEdicion);
    await user.type(inputNombreEdicion, 'Laura Sofía Gómez');
    await user.click(screen.getByTestId('save-profesor-submit'));

    await waitFor(() => {
      expect(screen.getByText('Laura Sofía Gómez')).toBeInTheDocument();
    });

    // MCA-12.4: Intentar desactivar con alumnos asignados muestra confirmación y luego error
    await user.click(screen.getByTestId('deactivate-profesor-prof-1'));
    expect(screen.getByTestId('confirm-profesor-state-banner')).toBeInTheDocument();
    await user.click(screen.getByTestId('confirm-profesor-state-button'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-feedback')).toHaveTextContent(
        /debe reasignarlos primero/i,
      );
    });

    // MCA-12.3: Una vez sin alumnos, permite desactivar y reactivar
    tieneAlumnosAsignados = false;
    await user.click(screen.getByTestId('deactivate-profesor-prof-1'));
    await user.click(screen.getByTestId('confirm-profesor-state-button'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-feedback')).toHaveTextContent(/ha sido desactivada/i);
    });
    expect(screen.getByTestId('profesor-status-prof-1')).toHaveTextContent('INACTIVA');

    await user.click(screen.getByTestId('reactivate-profesor-prof-1'));
    await user.click(screen.getByTestId('confirm-profesor-state-button'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-feedback')).toHaveTextContent(/ha sido reactivada/i);
    });
    expect(screen.getByTestId('profesor-status-prof-1')).toHaveTextContent('ACTIVA');
  });

  it('MCA-02.1, MCA-02.2, MCA-02.4 y MCA-02.5: permite al profesor gestionar Mis alumnos (alta, edición, desactivación y reactivación con confirmación)', async () => {
    const misAlumnos: Array<{
      id: string;
      cuentaId: string;
      nombre: string;
      correo: string;
      estado: 'ACTIVA' | 'INACTIVA';
      profesorResponsableId: string;
    }> = [];

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'prof-10',
            nombre: 'Profesor Martín',
            correo: 'martin@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-profe-10',
        });
      }
      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos: [...misAlumnos] });
      }
      if (url.endsWith('/api/alumnos') && metodo === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          nombre: string;
          correo: string;
        };
        const nuevo = {
          id: 'alu-1',
          cuentaId: 'cta-alu-1',
          nombre: body.nombre.trim(),
          correo: body.correo.trim().toLowerCase(),
          estado: 'ACTIVA' as const,
          profesorResponsableId: 'prof-10',
        };
        misAlumnos.push(nuevo);
        return respuestaJson(201, { alumno: nuevo });
      }
      if (url.endsWith('/api/alumnos/alu-1') && metodo === 'PUT') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          nombre: string;
          correo: string;
        };
        misAlumnos[0] = {
          ...misAlumnos[0],
          nombre: body.nombre.trim(),
          correo: body.correo.trim().toLowerCase(),
        };
        return respuestaJson(200, { alumno: misAlumnos[0] });
      }
      if (url.endsWith('/api/alumnos/alu-1/estado') && metodo === 'PATCH') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          estado: 'ACTIVA' | 'INACTIVA';
        };
        misAlumnos[0] = {
          ...misAlumnos[0],
          estado: body.estado,
        };
        return respuestaJson(200, { alumno: misAlumnos[0] });
      }
      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('profesor-home')).toBeInTheDocument();
    });
    expect(screen.getByTestId('mis-alumnos-empty')).toBeInTheDocument();

    const user = userEvent.setup();

    // Crear un alumno
    await user.type(
      screen.getByLabelText(/nombre completo/i, { selector: '#nuevo-alumno-nombre' }),
      'Sofía Ramírez',
    );
    await user.type(
      screen.getByLabelText('Correo electrónico', { selector: '#nuevo-alumno-correo' }),
      'SOFIA.RAMIREZ@gimnasio.local',
    );
    await user.type(screen.getByLabelText(/contraseña inicial/i), 'AlumnoSofia123');
    await user.click(screen.getByTestId('create-alumno-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('alumno-item-alu-1')).toBeInTheDocument();
    });
    expect(screen.getByText('Sofía Ramírez')).toBeInTheDocument();
    expect(screen.getByText('sofia.ramirez@gimnasio.local')).toBeInTheDocument();

    // Editar alumno
    await user.click(screen.getByTestId('edit-alumno-alu-1'));
    const inputNombreEdicion = screen.getByLabelText('Nombre completo', {
      selector: '#editar-alumno-nombre',
    });
    await user.clear(inputNombreEdicion);
    await user.type(inputNombreEdicion, 'Sofía Belén Ramírez');
    await user.click(screen.getByTestId('save-alumno-submit'));

    await waitFor(() => {
      expect(screen.getByText('Sofía Belén Ramírez')).toBeInTheDocument();
    });

    // Desactivar alumno con confirmación
    await user.click(screen.getByTestId('deactivate-alumno-alu-1'));
    expect(screen.getByTestId('confirm-alumno-state-banner')).toBeInTheDocument();
    await user.click(screen.getByTestId('confirm-alumno-state-button'));

    await waitFor(() => {
      expect(screen.getByTestId('alumno-feedback')).toHaveTextContent(/ha sido desactivada/i);
    });
    expect(screen.getByTestId('alumno-status-alu-1')).toHaveTextContent('INACTIVA');

    // Reactivar alumno
    await user.click(screen.getByTestId('reactivate-alumno-alu-1'));
    await user.click(screen.getByTestId('confirm-alumno-state-button'));

    await waitFor(() => {
      expect(screen.getByTestId('alumno-feedback')).toHaveTextContent(/ha sido reactivada/i);
    });
    expect(screen.getByTestId('alumno-status-alu-1')).toHaveTextContent('ACTIVA');
  });

  it('MCA-13.1, MCA-13.2 y MCA-13.4: permite al administrador ver alumnos con responsable, confirmar o cancelar una reasignación y consultar el historial', async () => {
    const listaProfesores = [
      {
        id: 'prof-1',
        nombre: 'Profesor Origen',
        correo: 'origen@gimnasio.local',
        rol: 'PROFESOR' as const,
        estado: 'ACTIVA' as const,
      },
      {
        id: 'prof-2',
        nombre: 'Profesora Destino',
        correo: 'destino@gimnasio.local',
        rol: 'PROFESOR' as const,
        estado: 'ACTIVA' as const,
      },
    ];
    const listaAlumnosAdmin = [
      {
        id: 'alu-1',
        cuentaId: 'cta-alu-1',
        nombre: 'Mateo González',
        correo: 'mateo@gimnasio.local',
        estado: 'ACTIVA' as const,
        profesorResponsable: {
          id: 'prof-1',
          nombre: 'Profesor Origen',
          correo: 'origen@gimnasio.local',
          estado: 'ACTIVA' as const,
        },
      },
    ];
    const historialReasignaciones: Array<{
      id: string;
      alumnoId: string;
      alumnoNombre: string;
      profesorOrigenId: string;
      profesorOrigenNombre: string;
      profesorDestinoId: string;
      profesorDestinoNombre: string;
      administradorId: string;
      administradorNombre: string;
      instante: string;
    }> = [];

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'admin-1',
            nombre: 'Administrador Principal',
            correo: 'admin@gimnasio.local',
            rol: 'ADMINISTRADOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-admin-1',
        });
      }
      if (url.endsWith('/api/profesores') && metodo === 'GET') {
        return respuestaJson(200, { profesores: [...listaProfesores] });
      }
      if (url.endsWith('/api/administracion/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos: [...listaAlumnosAdmin] });
      }
      if (url.includes('/api/administracion/alumnos/reasignaciones') && metodo === 'GET') {
        return respuestaJson(200, { reasignaciones: [...historialReasignaciones] });
      }
      if (url.endsWith('/api/administracion/alumnos/alu-1/reasignaciones') && metodo === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as { nuevoProfesorId: string };
        const nuevoProf = listaProfesores.find((p) => p.id === body.nuevoProfesorId)!;
        const registro = {
          id: 'reasig-1',
          alumnoId: 'alu-1',
          alumnoNombre: 'Mateo González',
          profesorOrigenId: listaAlumnosAdmin[0].profesorResponsable.id,
          profesorOrigenNombre: listaAlumnosAdmin[0].profesorResponsable.nombre,
          profesorDestinoId: nuevoProf.id,
          profesorDestinoNombre: nuevoProf.nombre,
          administradorId: 'admin-1',
          administradorNombre: 'Administrador Principal',
          instante: '2026-10-31T16:30:00.000Z',
        };
        listaAlumnosAdmin[0] = {
          ...listaAlumnosAdmin[0],
          profesorResponsable: {
            id: nuevoProf.id,
            nombre: nuevoProf.nombre,
            correo: nuevoProf.correo,
            estado: nuevoProf.estado,
          },
        };
        historialReasignaciones.unshift(registro);
        return respuestaJson(200, {
          alumno: listaAlumnosAdmin[0],
          registro,
        });
      }
      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('nav-admin-alumnos')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('nav-admin-alumnos'));

    await waitFor(() => {
      expect(screen.getByTestId('admin-alumno-item-alu-1')).toBeInTheDocument();
    });
    expect(screen.getByTestId('admin-alumno-responsable-alu-1')).toHaveTextContent(
      'Profesor Origen',
    );
    expect(screen.getByTestId('historial-reasignaciones-empty')).toBeInTheDocument();

    // Seleccionar Profesora Destino y abrir confirmación
    await user.selectOptions(screen.getByTestId('select-destino-alu-1'), 'prof-2');
    await user.click(screen.getByTestId('prepare-reassign-alu-1'));

    expect(screen.getByTestId('confirm-reassign-banner')).toBeInTheDocument();

    // Cancelar primero
    await user.click(screen.getByTestId('cancel-reassign-button'));
    expect(screen.queryByTestId('confirm-reassign-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-alumno-responsable-alu-1')).toHaveTextContent(
      'Profesor Origen',
    );

    // Ahora confirmar la transferencia
    await user.click(screen.getByTestId('prepare-reassign-alu-1'));
    await user.click(screen.getByTestId('confirm-reassign-button'));

    await waitFor(() => {
      expect(screen.getByTestId('admin-alumno-responsable-alu-1')).toHaveTextContent(
        'Profesora Destino',
      );
    });
    expect(screen.getByTestId('historial-item-reasig-1')).toBeInTheDocument();
  });

  it('MCA-01.1, MCA-01.4 y MCA-01.5: permite a un alumno ingresar, ver su pantalla de inicio sencilla con nombre y rol, cambiar su contraseña y cerrar sesión', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'alu-99',
            nombre: 'Lucía Fernández',
            correo: 'lucia@gimnasio.local',
            rol: 'ALUMNO',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-alu-99',
        });
      }
      if (url.endsWith('/api/auth/cambiar-contrasena') && metodo === 'POST') {
        return respuestaJson(200, {
          mensaje: 'Contraseña actualizada correctamente.',
        });
      }
      if (url.endsWith('/api/auth/logout') && metodo === 'POST') {
        return respuestaJson(200, {
          mensaje: 'Sesión cerrada correctamente.',
          csrfToken: 'csrf-post-logout',
        });
      }
      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('alumno-home')).toBeInTheDocument();
    });
    expect(screen.getByTestId('user-name')).toHaveTextContent('Lucía Fernández');
    expect(screen.getByTestId('user-role')).toHaveTextContent('Alumno');

    const user = userEvent.setup();
    await user.click(screen.getByTestId('user-menu-trigger'));
    await user.click(screen.getByTestId('nav-cambiar-contrasena'));

    await user.type(screen.getByLabelText('Contraseña actual'), 'ClaveActual123');
    await user.type(screen.getByLabelText(/nueva contraseña \(8 a 128/i), 'NuevaClaveSegura456');
    await user.type(screen.getByLabelText(/confirmar nueva contraseña/i), 'NuevaClaveSegura456');
    await user.click(screen.getByTestId('password-change-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('password-change-feedback')).toHaveTextContent(
        'Contraseña actualizada correctamente.',
      );
    });

    await user.click(screen.getByTestId('user-menu-trigger'));
    await user.click(screen.getByTestId('logout-button'));

    await waitFor(() => {
      expect(screen.getByTestId('login-form')).toBeInTheDocument();
    });
  });

  it('HU-03 (MCA-03.1 a MCA-03.5, MR-04 a MR-06): permite al profesor administrar el catálogo de ejercicios (alta con video, búsqueda/filtro con Sin resultados, previsualización bajo demanda con parada al cerrar, edición pre/post publicación y desactivación con confirmación)', async () => {
    const catalogo: Array<{
      id: string;
      nombre: string;
      grupoMuscular: string;
      modalidad: 'REPETICIONES' | 'TIEMPO';
      admiteCarga: boolean;
      convencionCarga: 'TOTAL' | 'POR_MANCUERNA' | 'MAQUINA' | null;
      indicaciones: string | null;
      videoId: string | null;
      videoUrlEmbed: string | null;
      videoUrlExterna: string | null;
      activo: boolean;
      usadoEnPlanPublicado: boolean;
    }> = [];

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'prof-20',
            nombre: 'Profesora Valeria',
            correo: 'valeria@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-profe-20',
        });
      }
      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos: [] });
      }
      if (url.includes('/api/ejercicios') && metodo === 'GET') {
        const parsed = new URL(url, 'http://localhost');
        const busqueda = (parsed.searchParams.get('busqueda') || '').toLowerCase();
        const grupo = parsed.searchParams.get('grupoMuscular') || '';

        const filtrados = catalogo.filter((ej) => {
          const coincideNombre = !busqueda || ej.nombre.toLowerCase().includes(busqueda);
          const coincideGrupo = !grupo || ej.grupoMuscular === grupo;
          return coincideNombre && coincideGrupo;
        });

        const grupos = Array.from(new Set(catalogo.map((e) => e.grupoMuscular))).sort();
        return respuestaJson(200, {
          ejercicios: filtrados,
          gruposMusculares: grupos,
        });
      }
      if (url.endsWith('/api/ejercicios') && metodo === 'POST') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          nombre: string;
          grupoMuscular: string;
          modalidad: 'REPETICIONES' | 'TIEMPO';
          admiteCarga: boolean;
          convencionCarga: 'TOTAL' | 'POR_MANCUERNA' | 'MAQUINA' | null;
          indicaciones?: string | null;
          urlVideo?: string | null;
        };

        const nuevo = {
          id: 'ej-1',
          nombre: body.nombre.trim(),
          grupoMuscular: body.grupoMuscular.trim(),
          modalidad: body.modalidad,
          admiteCarga: body.admiteCarga,
          convencionCarga: body.admiteCarga ? body.convencionCarga : null,
          indicaciones: body.indicaciones?.trim() || null,
          videoId: body.urlVideo ? 'dQw4w9WgXcQ' : null,
          videoUrlEmbed: body.urlVideo ? 'https://www.youtube.com/embed/dQw4w9WgXcQ' : null,
          videoUrlExterna: body.urlVideo ? 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' : null,
          activo: true,
          usadoEnPlanPublicado: false,
        };
        catalogo.push(nuevo);
        return respuestaJson(201, { ejercicio: nuevo });
      }
      if (url.endsWith('/api/ejercicios/ej-1') && metodo === 'PUT') {
        const body = JSON.parse(String(init?.body || '{}')) as {
          nombre: string;
          grupoMuscular: string;
          modalidad: 'REPETICIONES' | 'TIEMPO';
          admiteCarga: boolean;
          convencionCarga: 'TOTAL' | 'POR_MANCUERNA' | 'MAQUINA' | null;
          indicaciones?: string | null;
          urlVideo?: string | null;
        };

        catalogo[0] = {
          ...catalogo[0],
          nombre: body.nombre.trim(),
          grupoMuscular: body.grupoMuscular.trim(),
          modalidad: body.modalidad,
          admiteCarga: body.admiteCarga,
          convencionCarga: body.admiteCarga ? body.convencionCarga : null,
          indicaciones: body.indicaciones?.trim() || null,
          videoId: body.urlVideo ? 'dQw4w9WgXcQ' : null,
          videoUrlEmbed: body.urlVideo ? 'https://www.youtube.com/embed/dQw4w9WgXcQ' : null,
          videoUrlExterna: body.urlVideo ? 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' : null,
        };
        return respuestaJson(200, { ejercicio: catalogo[0] });
      }
      if (url.endsWith('/api/ejercicios/ej-1/desactivar') && metodo === 'PATCH') {
        catalogo[0] = {
          ...catalogo[0],
          activo: false,
        };
        return respuestaJson(200, { ejercicio: catalogo[0] });
      }
      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('profesor-home')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('nav-ejercicios'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-catalogo-ejercicios-section')).toBeInTheDocument();
    });
    expect(screen.getByTestId('ejercicios-empty')).toBeInTheDocument();

    // Crear ejercicio con video de YouTube
    await user.type(screen.getByLabelText(/nombre del ejercicio/i), 'Press de banca');
    await user.type(screen.getByLabelText(/grupo muscular principal/i), 'Pectoral');
    await user.type(
      screen.getByLabelText(/indicaciones \(opcional/i),
      'Retracción escapular constante.',
    );
    await user.type(
      screen.getByLabelText(/enlace de youtube \(opcional/i),
      'https://www.youtube.com/shorts/dQw4w9WgXcQ?si=abc123xyz',
    );
    await user.click(screen.getByTestId('crear-ejercicio-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('ejercicio-item-ej-1')).toBeInTheDocument();
    });
    expect(screen.getByText('Press de banca')).toBeInTheDocument();

    // Ver detalle: el reproductor iframe NO se carga automáticamente hasta pedirlo
    await user.click(screen.getByTestId('ver-detalle-ejercicio-ej-1'));
    expect(screen.getByTestId('detalle-ejercicio-panel')).toBeInTheDocument();
    expect(screen.getByTestId('detalle-ejercicio-indicaciones')).toHaveTextContent(
      'Retracción escapular constante.',
    );
    expect(screen.getByTestId('link-abrir-youtube')).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    );
    expect(screen.queryByTestId('youtube-embed-iframe')).not.toBeInTheDocument();

    // Cargar reproductor bajo demanda
    await user.click(screen.getByTestId('btn-ver-demostracion'));
    expect(screen.getByTestId('youtube-embed-iframe')).toHaveAttribute(
      'src',
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    );

    // Al cerrar la vista de detalle, el iframe se desmonta inmediatamente deteniendo la reproducción
    await user.click(screen.getByTestId('btn-cerrar-detalle'));
    expect(screen.queryByTestId('detalle-ejercicio-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('youtube-embed-iframe')).not.toBeInTheDocument();

    // Buscar un término inexistente muestra Sin resultados
    await user.type(screen.getByTestId('input-busqueda-ejercicio'), 'Zancada inexistente');
    await user.click(screen.getByTestId('btn-buscar-ejercicios'));

    await waitFor(() => {
      expect(screen.getByTestId('ejercicios-empty')).toHaveTextContent(/sin resultados/i);
    });

    await user.click(screen.getByTestId('btn-limpiar-filtros'));
    await waitFor(() => {
      expect(screen.getByTestId('ejercicio-item-ej-1')).toBeInTheDocument();
    });

    // Editar ejercicio cuando figura usado en plan publicado congela sus campos estructurales
    catalogo[0].usadoEnPlanPublicado = true;
    await user.click(screen.getByTestId('recargar-ejercicios'));
    await waitFor(() => {
      expect(screen.getByTestId('ejercicio-item-ej-1')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('editar-ejercicio-ej-1'));
    expect(screen.getByTestId('aviso-congelamiento-edicion')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Nombre del ejercicio', { selector: '#editar-ejercicio-nombre' }),
    ).toBeDisabled();

    const textareaEdicion = screen.getByLabelText(/indicaciones \(opcional/i, {
      selector: '#editar-ejercicio-indicaciones',
    });
    await user.clear(textareaEdicion);
    await user.type(textareaEdicion, 'Indicaciones actualizadas en plan publicado.');
    await user.click(screen.getByTestId('guardar-edicion-ejercicio'));

    await waitFor(() => {
      expect(screen.getByTestId('catalogo-operation-alert')).toHaveTextContent(
        /actualizado correctamente/i,
      );
    });

    // Desactivar ejercicio con confirmación
    await user.click(screen.getByTestId('solicitar-desactivar-ejercicio-ej-1'));
    expect(screen.getByTestId('confirmacion-desactivar-ej-1')).toBeInTheDocument();
    await user.click(screen.getByTestId('confirmar-desactivar-ejercicio-ej-1'));

    await waitFor(() => {
      expect(screen.getByTestId('ejercicio-estado-ej-1')).toHaveTextContent('Inactivo');
    });
  });

  it('Catálogo de Ejercicios - Modales visibles de Detalle y Edición: interacción con video, cierre y parada, edición in-place, conservación ante errores y cancelación', async () => {
    const catalogo: Array<{
      id: string;
      nombre: string;
      grupoMuscular: string;
      modalidad: 'REPETICIONES' | 'TIEMPO';
      admiteCarga: boolean;
      convencionCarga: 'TOTAL' | 'POR_MANCUERNA' | 'MAQUINA' | null;
      indicaciones: string | null;
      videoId: string | null;
      videoUrlEmbed: string | null;
      videoUrlExterna: string | null;
      activo: boolean;
      usadoEnPlanPublicado: boolean;
    }> = [
      {
        id: 'ej-1',
        nombre: 'Press de banca plano',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Pies bien apoyados, retracción escapular.',
        videoId: 'dQw4w9WgXcQ',
        videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        activo: true,
        usadoEnPlanPublicado: true,
      },
      {
        id: 'ej-2',
        nombre: 'Plancha abdominal isométrica',
        grupoMuscular: 'Zona media',
        modalidad: 'TIEMPO',
        admiteCarga: false,
        convencionCarga: null,
        indicaciones: 'Cadera alineada, glúteos contraídos.',
        videoId: null,
        videoUrlEmbed: null,
        videoUrlExterna: null,
        activo: true,
        usadoEnPlanPublicado: false,
      },
    ];

    let simulacionFalloEdicion = false;

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();
      const body = init?.body ? JSON.parse(init.body as string) : {};

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'prof-20',
            nombre: 'Juancho Pérez',
            correo: 'profesor@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-profe-20',
        });
      }
      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos: [] });
      }
      if (url.includes('/api/ejercicios') && metodo === 'GET') {
        const grupos = Array.from(new Set(catalogo.map((e) => e.grupoMuscular))).sort();
        return respuestaJson(200, {
          ejercicios: catalogo,
          gruposMusculares: grupos,
        });
      }
      if (url.endsWith('/api/ejercicios/ej-2') && metodo === 'PUT') {
        if (simulacionFalloEdicion) {
          return respuestaJson(400, {
            mensaje: 'Error de validación: El nombre no puede superar 100 caracteres.',
          });
        }
        const index = catalogo.findIndex((e) => e.id === 'ej-2');
        catalogo[index] = {
          ...catalogo[index],
          nombre: body.nombre,
          grupoMuscular: body.grupoMuscular,
          modalidad: body.modalidad,
          admiteCarga: body.admiteCarga,
          convencionCarga: body.admiteCarga ? body.convencionCarga : null,
          indicaciones: body.indicaciones,
          videoId: 'kJQP7kiw5Fk',
          videoUrlEmbed: 'https://www.youtube.com/embed/kJQP7kiw5Fk',
          videoUrlExterna: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk',
        };
        return respuestaJson(200, { ejercicio: catalogo[index] });
      }
      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('profesor-home')).toBeInTheDocument();
    });

    // Navegar al catálogo
    await user.click(screen.getByTestId('nav-ejercicios'));
    await waitFor(() => {
      expect(screen.getByTestId('ejercicio-item-ej-1')).toBeInTheDocument();
      expect(screen.getByTestId('ejercicio-item-ej-2')).toBeInTheDocument();
    });

    // 1. Probar botón "Ver detalle" en ej-2 (ejercicio sin video)
    const btnDetalleEj2 = screen.getByTestId('ver-detalle-ejercicio-ej-2');
    await user.click(btnDetalleEj2);

    // Modal de detalle visible en pantalla
    expect(screen.getByTestId('detalle-ejercicio-panel')).toBeInTheDocument();
    expect(screen.getByTestId('detalle-sin-video')).toBeInTheDocument();
    expect(screen.getByTestId('detalle-ejercicio-indicaciones')).toHaveTextContent(
      'Cadera alineada, glúteos contraídos.',
    );
    expect(btnDetalleEj2).toHaveAttribute('aria-pressed', 'true');

    // Cerrar detalle
    await user.click(screen.getByTestId('btn-cerrar-detalle'));
    expect(screen.queryByTestId('detalle-ejercicio-panel')).not.toBeInTheDocument();
    expect(btnDetalleEj2).toHaveAttribute('aria-pressed', 'false');

    // 2. Probar botón "Ver detalle" en ej-1 (con video)
    const btnDetalleEj1 = screen.getByTestId('ver-detalle-ejercicio-ej-1');
    await user.click(btnDetalleEj1);
    expect(screen.getByTestId('detalle-ejercicio-panel')).toBeInTheDocument();
    expect(screen.getByTestId('detalle-con-video')).toBeInTheDocument();

    // El video no se reproduce automáticamente; se carga bajo demanda
    expect(screen.queryByTestId('youtube-embed-iframe')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('btn-ver-demostracion'));
    expect(screen.getByTestId('youtube-embed-iframe')).toBeInTheDocument();

    // Pasar directamente a edición desde el detalle abierto
    await user.click(screen.getByTestId('btn-editar-desde-detalle'));
    // El modal de detalle y su reproductor se desmontan inmediatamente al cambiar
    expect(screen.queryByTestId('detalle-ejercicio-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('youtube-embed-iframe')).not.toBeInTheDocument();

    // Modal de edición visible y precargado
    expect(screen.getByTestId('editar-ejercicio-card')).toBeInTheDocument();
    // ej-1 está usado en plan publicado -> campos estructurales deshabilitados
    expect(screen.getByTestId('aviso-congelamiento-edicion')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Nombre del ejercicio', { selector: '#editar-ejercicio-nombre' }),
    ).toBeDisabled();

    // Cancelar edición sin guardar
    await user.click(screen.getByTestId('cancelar-edicion-ejercicio'));
    expect(screen.queryByTestId('editar-ejercicio-card')).not.toBeInTheDocument();

    // 3. Probar botón "Editar" en ej-2 (no usado en plan publicado -> campos editables)
    const btnEditarEj2 = screen.getByTestId('editar-ejercicio-ej-2');
    await user.click(btnEditarEj2);
    expect(screen.getByTestId('editar-ejercicio-card')).toBeInTheDocument();
    expect(screen.queryByTestId('aviso-congelamiento-edicion')).not.toBeInTheDocument();

    const inputNombre = screen.getByLabelText('Nombre del ejercicio', {
      selector: '#editar-ejercicio-nombre',
    });
    expect(inputNombre).toBeEnabled();
    expect(inputNombre).toHaveValue('Plancha abdominal isométrica');

    // Simular error al guardar: el modal permanece abierto y conserva los cambios ingresados
    simulacionFalloEdicion = true;
    await user.clear(inputNombre);
    await user.type(inputNombre, 'Plancha frontal con elevación de pierna');
    await user.click(screen.getByTestId('guardar-edicion-ejercicio'));

    await waitFor(() => {
      expect(screen.getByTestId('editar-ejercicio-error')).toHaveTextContent(
        'El nombre no puede superar 100 caracteres.',
      );
    });
    // El modal no se cerró y el texto ingresado no se perdió
    expect(screen.getByTestId('editar-ejercicio-card')).toBeInTheDocument();
    expect(inputNombre).toHaveValue('Plancha frontal con elevación de pierna');

    // Ahora guardar exitosamente: debe actualizar la tarjeta en el lugar sin recargar toda la página
    simulacionFalloEdicion = false;
    await user.click(screen.getByTestId('guardar-edicion-ejercicio'));

    await waitFor(() => {
      expect(screen.queryByTestId('editar-ejercicio-card')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('catalogo-operation-alert')).toHaveTextContent(
      'actualizado correctamente',
    );

    // La tarjeta en el listado se actualizó in-place inmediatamente
    const itemEj2 = screen.getByTestId('ejercicio-item-ej-2');
    expect(itemEj2).toHaveTextContent('Plancha frontal con elevación de pierna');

    // Persistencia al recargar el catálogo
    await user.click(screen.getByTestId('recargar-ejercicios'));
    await waitFor(() => {
      expect(screen.getByTestId('ejercicio-item-ej-2')).toHaveTextContent(
        'Plancha frontal con elevación de pierna',
      );
    });
  });

  it('HU-04 y HU-05 (MCA-04.1 a MCA-04.5, MCA-05.1 a MCA-05.5): permite al profesor seleccionar un alumno, crear un borrador, agregar ejercicios, configurar prescripciones y publicar con vista previa y confirmación', async () => {
    const alumnos = [
      {
        id: 'alu-1',
        cuentaId: 'cta-alu-1',
        nombre: 'Sofía Martínez',
        correo: 'sofia@gimnasio.local',
        estado: 'ACTIVA' as const,
        profesorResponsableId: 'prof-1',
      },
    ];

    const catalogoActivo = [
      {
        id: 'ej-press',
        nombre: 'Press de banca',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES' as const,
        admiteCarga: true,
        convencionCarga: 'TOTAL' as const,
        indicaciones: 'Controlar bajada.',
        videoId: 'dQw4w9WgXcQ',
        videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        activo: true,
        usadoEnPlanPublicado: false,
      },
    ];

    let planEnServidor: Record<string, unknown> | null = null;

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'prof-1',
            nombre: 'Profesor Carlos',
            correo: 'carlos@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-prof-1',
        });
      }

      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos });
      }

      if (url.includes('/api/ejercicios') && metodo === 'GET') {
        return respuestaJson(200, {
          ejercicios: catalogoActivo,
          gruposMusculares: ['Pecho'],
        });
      }

      if (url.endsWith('/api/alumnos/alu-1/planes') && metodo === 'GET') {
        return respuestaJson(200, {
          planes: planEnServidor ? [planEnServidor] : [],
          fechaActualArgentina: '2026-06-15',
        });
      }

      if (url.endsWith('/api/alumnos/alu-1/planes') && metodo === 'POST') {
        planEnServidor = {
          id: 'plan-1',
          alumnoId: 'alu-1',
          autorId: 'prof-1',
          autorNombre: 'Profesor Carlos',
          estado: 'BORRADOR',
          nombre: 'Plan de Sofía Martínez',
          objetivoEntrenamiento: null,
          preparacionFisica: null,
          fechaInicio: '2026-06-15',
          fechaFin: null,
          semanas: 4,
          condicionVigencia: null,
          revision: 1,
          cantidadDias: 1,
          publicadoEn: null,
          dias: [
            {
              id: 'dia-1',
              orden: 1,
              etiqueta: 'Día 1',
              ocurrencias: [],
            },
          ],
        };
        return respuestaJson(201, { plan: planEnServidor });
      }

      if (url.endsWith('/api/planes/plan-1') && metodo === 'PUT') {
        const body = JSON.parse(String(init?.body || '{}'));
        planEnServidor = {
          ...planEnServidor,
          nombre: body.nombre,
          objetivoEntrenamiento: body.objetivoEntrenamiento,
          preparacionFisica: body.preparacionFisica,
          fechaInicio: body.fechaInicioPropuesta,
          semanas: body.semanas,
          revision: 2,
          cantidadDias: body.dias.length,
          dias: body.dias.map((d: Record<string, unknown>, idxDia: number) => ({
            id: d.id || `dia-${idxDia + 1}`,
            orden: idxDia + 1,
            etiqueta: `Día ${idxDia + 1}`,
            ocurrencias: (d.ocurrencias as Array<Record<string, unknown>>).map(
              (oc, idxOc: number) => ({
                id: oc.id || `oc-${idxOc + 1}`,
                ejercicioId: oc.ejercicioId,
                orden: idxOc + 1,
                nombreEjercicio: 'Press de banca',
                grupoMuscular: 'Pecho',
                modalidad: 'REPETICIONES',
                admiteCarga: true,
                convencionCarga: 'TOTAL',
                indicaciones: 'Controlar bajada.',
                videoId: 'dQw4w9WgXcQ',
                videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
                videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                ejercicioActivoEnCatalogo: true,
                cantidadSeries: oc.cantidadSeries,
                repeticionesPrescritas: oc.repeticionesPrescritas,
                segundosPrescritos: oc.segundosPrescritos,
                descansoSegundos: oc.descansoSegundos,
                cargaKg: oc.cargaKg,
              }),
            ),
          })),
        };
        return respuestaJson(200, { plan: planEnServidor });
      }

      if (url.endsWith('/api/planes/plan-1/publicar') && metodo === 'POST') {
        planEnServidor = {
          ...planEnServidor,
          estado: 'PUBLICADO',
          condicionVigencia: 'VIGENTE',
          fechaInicio: '2026-06-15',
          fechaFin: '2026-07-12',
          semanas: 4,
          revision: 3,
          publicadoEn: '2026-06-15T15:00:00.000Z',
        };
        return respuestaJson(200, { plan: planEnServidor });
      }

      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('ver-planes-alumno-alu-1')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('ver-planes-alumno-alu-1'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-planes-alumno-section')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('crear-borrador-plan-button'));

    await waitFor(() => {
      expect(screen.getByTestId('editor-borrador-plan')).toBeInTheDocument();
    });

    await user.type(
      screen.getByTestId('input-plan-objetivo'),
      'Incrementar fuerza en tren superior',
    );
    await user.click(screen.getByTestId('agregar-ocurrencia-dia-1'));

    await user.type(screen.getByTestId('input-series-1-1'), '4');
    await user.type(screen.getByTestId('input-reps-1-1'), '8');
    await user.type(screen.getByTestId('input-descanso-1-1'), '120');
    await user.type(screen.getByTestId('input-carga-1-1'), '65.5');

    await user.click(screen.getByTestId('iniciar-publicacion-button'));

    await waitFor(() => {
      expect(screen.getByTestId('confirmar-publicacion-modal')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('confirmar-publicar-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('vista-plan-publicado-profesor')).toBeInTheDocument();
    });
    expect(screen.getByTestId('badge-vigencia-plan-publicado')).toHaveTextContent('Vigente');
  });

  it('Rediseño del Editor de Planes: planilla compacta tipo Excel, resumen de días, pestañas, modal de catálogo, video bajo demanda y validación pre-publicación', async () => {
    const alumnos = [
      {
        id: 'alu-1',
        nombre: 'Pablo Alumno',
        correo: 'pablo@gimnasio.com',
        estado: 'ACTIVA' as const,
        profesorResponsableId: 'prof-1',
        profesorResponsableNombre: 'Profesor Carlos',
        creadoEn: '2026-06-01T10:00:00.000Z',
      },
    ];

    interface OcurrenciaMock {
      id: string;
      ejercicioId: string;
      orden: number;
      nombreEjercicio: string;
      grupoMuscular: string;
      modalidad: string;
      admiteCarga: boolean;
      convencionCarga: string | null;
      indicaciones: string;
      videoId: string | null;
      videoUrlEmbed: string | null;
      videoUrlExterna: string | null;
      ejercicioActivoEnCatalogo: boolean;
      cantidadSeries: number | null;
      repeticionesPrescritas: number | null;
      segundosPrescritos: number | null;
      descansoSegundos: number | null;
      cargaKg: number | null;
    }

    interface DiaMock {
      id: string;
      orden: number;
      etiqueta: string;
      ocurrencias: OcurrenciaMock[];
    }

    interface PlanBorradorMock {
      id: string;
      alumnoId: string;
      autorId: string;
      autorNombre: string;
      estado: string;
      nombre: string;
      objetivoEntrenamiento: string | null;
      preparacionFisica: string | null;
      fechaInicio: string | null;
      fechaFin: string | null;
      semanas: number | null;
      condicionVigencia: string | null;
      revision: number;
      cantidadDias: number;
      publicadoEn: string | null;
      dias: DiaMock[];
    }

    let planBorradorServidor: PlanBorradorMock = {
      id: 'plan-borrador-redisenio',
      alumnoId: 'alu-1',
      autorId: 'prof-1',
      autorNombre: 'Profesor Carlos',
      estado: 'BORRADOR',
      nombre: 'Plan de Pablo',
      objetivoEntrenamiento: 'Acondicionamiento físico',
      preparacionFisica: '10 min movilidad',
      fechaInicio: '2026-11-01',
      fechaFin: '2026-11-28',
      semanas: 4,
      condicionVigencia: null,
      revision: 1,
      cantidadDias: 2,
      publicadoEn: null,
      dias: [
        {
          id: 'dia-1',
          orden: 1,
          etiqueta: 'Día 1',
          ocurrencias: [
            {
              id: 'oc-1',
              ejercicioId: 'ej-1',
              orden: 1,
              nombreEjercicio: 'Press de banca con barra',
              grupoMuscular: 'Pecho',
              modalidad: 'REPETICIONES',
              admiteCarga: true,
              convencionCarga: 'TOTAL',
              indicaciones: 'Pies firmes en el suelo.',
              videoId: 'dQw4w9WgXcQ',
              videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
              videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              ejercicioActivoEnCatalogo: true,
              cantidadSeries: 4,
              repeticionesPrescritas: 8,
              segundosPrescritos: null,
              descansoSegundos: 90,
              cargaKg: 60,
            },
          ],
        },
        {
          id: 'dia-2',
          orden: 2,
          etiqueta: 'Día 2',
          ocurrencias: [],
        },
      ],
    };

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'prof-1',
            nombre: 'Profesor Carlos',
            correo: 'carlos@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-prof-1',
        });
      }

      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos });
      }

      if (url.endsWith('/api/alumnos/alu-1/planes') && metodo === 'GET') {
        return respuestaJson(200, {
          planes: [
            {
              id: 'plan-borrador-redisenio',
              nombre: planBorradorServidor.nombre,
              estado: planBorradorServidor.estado,
              fechaInicio: planBorradorServidor.fechaInicio,
              fechaFin: planBorradorServidor.fechaFin,
              semanas: planBorradorServidor.semanas,
              condicionVigencia: planBorradorServidor.condicionVigencia,
              revision: planBorradorServidor.revision,
              cantidadDias: planBorradorServidor.dias.length,
              autorNombre: planBorradorServidor.autorNombre,
              publicadoEn: planBorradorServidor.publicadoEn,
            },
          ],
          fechaActualArgentina: '2026-11-01',
        });
      }

      if (url.includes('/api/planes/plan-borrador-redisenio') && metodo === 'GET') {
        return respuestaJson(200, { plan: planBorradorServidor });
      }

      if (url.includes('/api/ejercicios') && metodo === 'GET') {
        return respuestaJson(200, {
          ejercicios: [
            {
              id: 'ej-1',
              nombre: 'Press de banca con barra',
              grupoMuscular: 'Pecho',
              modalidad: 'REPETICIONES',
              admiteCarga: true,
              convencionCarga: 'TOTAL',
              indicaciones: 'Pies firmes en el suelo.',
              videoId: 'dQw4w9WgXcQ',
              videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
              videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              activo: true,
            },
            {
              id: 'ej-2',
              nombre: 'Sentadilla búlgara',
              grupoMuscular: 'Piernas',
              modalidad: 'REPETICIONES',
              admiteCarga: true,
              convencionCarga: 'POR_MANCUERNA',
              indicaciones: 'Tronco erguido.',
              videoId: null,
              videoUrlEmbed: null,
              videoUrlExterna: null,
              activo: true,
            },
          ],
          gruposMusculares: ['Pecho', 'Piernas'],
        });
      }

      if (url.includes('/api/planes/plan-borrador-redisenio') && metodo === 'PUT') {
        const body = JSON.parse(String(init?.body));
        planBorradorServidor = {
          ...planBorradorServidor,
          revision: planBorradorServidor.revision + 1,
          nombre: body.nombre ?? planBorradorServidor.nombre,
          objetivoEntrenamiento: body.objetivoEntrenamiento,
          preparacionFisica: body.preparacionFisica,
          fechaInicio: body.fechaInicioPropuesta,
          semanas: body.semanas,
          dias: (body.dias as Array<Record<string, unknown>>).map(
            (d: Record<string, unknown>, idxD: number) => ({
              id: String(d.id || `dia-${idxD + 1}`),
              orden: idxD + 1,
              etiqueta: `Día ${idxD + 1}`,
              ocurrencias: (d.ocurrencias as Array<Record<string, unknown>>).map(
                (oc: Record<string, unknown>, idxOc: number) => ({
                  id: String(oc.id || `oc-${idxOc + 1}`),
                  ejercicioId: String(oc.ejercicioId),
                  orden: idxOc + 1,
                  nombreEjercicio:
                    oc.ejercicioId === 'ej-1' ? 'Press de banca con barra' : 'Sentadilla búlgara',
                  grupoMuscular: oc.ejercicioId === 'ej-1' ? 'Pecho' : 'Piernas',
                  modalidad: 'REPETICIONES',
                  admiteCarga: true,
                  convencionCarga: oc.ejercicioId === 'ej-1' ? 'TOTAL' : 'POR_MANCUERNA',
                  indicaciones: '',
                  videoId: oc.ejercicioId === 'ej-1' ? 'dQw4w9WgXcQ' : null,
                  videoUrlEmbed:
                    oc.ejercicioId === 'ej-1' ? 'https://www.youtube.com/embed/dQw4w9WgXcQ' : null,
                  videoUrlExterna:
                    oc.ejercicioId === 'ej-1'
                      ? 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
                      : null,
                  ejercicioActivoEnCatalogo: true,
                  cantidadSeries: (oc.cantidadSeries as number | null) ?? null,
                  repeticionesPrescritas: (oc.repeticionesPrescritas as number | null) ?? null,
                  segundosPrescritos: (oc.segundosPrescritos as number | null) ?? null,
                  descansoSegundos: (oc.descansoSegundos as number | null) ?? null,
                  cargaKg: (oc.cargaKg as number | null) ?? null,
                }),
              ),
            }),
          ),
        };
        return respuestaJson(200, { plan: planBorradorServidor });
      }

      throw new Error(`Llamada inesperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('ver-planes-alumno-alu-1')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('ver-planes-alumno-alu-1'));

    await waitFor(() => {
      expect(screen.getByTestId('abrir-plan-plan-borrador-redisenio')).toBeInTheDocument();
    });
    await user.click(screen.getByTestId('abrir-plan-plan-borrador-redisenio'));

    // 1. Cabecera compacta e indicador de guardado
    await waitFor(() => {
      expect(screen.getByTestId('editor-borrador-plan')).toBeInTheDocument();
    });
    expect(screen.getByTestId('estado-guardado-borrador')).toHaveTextContent('Guardado');

    // Modificar campo para ver transición a Cambios sin guardar
    await user.type(screen.getByTestId('input-plan-objetivo'), ' actualizado');
    expect(screen.getByTestId('estado-guardado-borrador')).toHaveTextContent('Cambios sin guardar');

    // 2. Navegación por pestañas y Vista de Plan Completo (resumen)
    expect(screen.getByTestId('tab-plan-completo')).toBeInTheDocument();
    expect(screen.getByTestId('tab-dia-1')).toBeInTheDocument();
    expect(screen.getByTestId('tab-dia-2')).toBeInTheDocument();

    await user.click(screen.getByTestId('tab-plan-completo'));
    expect(screen.getByTestId('resumen-dias-grid')).toBeInTheDocument();
    expect(screen.getByTestId('card-resumen-dia-1')).toBeInTheDocument();
    expect(screen.getByTestId('card-resumen-dia-2')).toBeInTheDocument();

    // Volver a la edición del Día 1 desde la tarjeta del resumen
    await user.click(screen.getByTestId('abrir-edicion-dia-1'));
    expect(screen.getByTestId('borrador-dia-1')).toBeInTheDocument();

    // 3. Modal de Video e Información técnica bajo demanda
    await user.click(screen.getByTestId('toggle-video-borrador-1-1'));
    await waitFor(() => {
      expect(screen.getByTestId('modal-info-video-ejercicio')).toBeInTheDocument();
    });
    expect(screen.getByText('Pies firmes en el suelo.')).toBeInTheDocument();
    expect(screen.getByTestId('reproductor-video-borrador-modal')).toBeInTheDocument();

    // Cerrar modal de video (se desmonta el reproductor)
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByTestId('modal-info-video-ejercicio')).not.toBeInTheDocument();

    // 4. Modal de Catálogo para agregar ejercicio
    await user.click(screen.getByTestId('btn-buscar-catalogo-dia-1'));
    await waitFor(() => {
      expect(screen.getByTestId('modal-catalogo-ejercicios')).toBeInTheDocument();
    });
    expect(screen.getByTestId('incorporar-ejercicio-ej-2')).toBeInTheDocument();

    await user.click(screen.getByTestId('incorporar-ejercicio-ej-2'));
    // El modal permanece abierto para permitir incorporar más ejercicios hasta pulsar "Listo"
    expect(screen.getByTestId('modal-catalogo-ejercicios')).toBeInTheDocument();
    expect(screen.getByTestId('modal-catalogo-confirmacion')).toHaveTextContent(
      /Ejercicio incorporado/i,
    );
    await user.click(screen.getByTestId('cerrar-modal-catalogo-listo'));
    expect(screen.queryByTestId('modal-catalogo-ejercicios')).not.toBeInTheDocument();

    // Día 1 ahora tiene 2 ejercicios
    expect(screen.getByTestId('borrador-ocurrencia-1-2')).toBeInTheDocument();

    // 5. Validación pre-publicación con diagnósticos precisos
    // El ejercicio 2 no tiene series ni repeticiones todavía
    await user.click(screen.getByTestId('iniciar-publicacion-button'));
    await waitFor(() => {
      expect(screen.getByTestId('errores-validacion-publicacion')).toBeInTheDocument();
    });
    expect(screen.getByTestId('errores-validacion-publicacion')).toHaveTextContent(
      'Día 1, ejercicio #2 (Sentadilla búlgara): debe tener series como un número entero mayor o igual a 1.',
    );
    expect(screen.queryByTestId('confirmar-publicacion-modal')).not.toBeInTheDocument();
  });

  it('HU-06 (MCA-06.1, MCA-06.2 y MCA-06.3): permite al alumno consultar su plan publicado completo, abrir la vista ampliada de un día y consultar un ejercicio con su video bajo demanda', async () => {
    const planPublicado = {
      id: 'plan-pub-1',
      alumnoId: 'alu-1',
      autorId: 'prof-1',
      autorNombre: 'Profesor Carlos',
      estado: 'PUBLICADO' as const,
      nombre: 'Plan Hipertrofia Invierno',
      objetivoEntrenamiento: 'Hipertrofia general y control postural',
      preparacionFisica: '10 min movilidad articular',
      fechaInicio: '2026-06-15',
      fechaFin: '2026-06-28',
      semanas: 2,
      condicionVigencia: 'VIGENTE' as const,
      revision: 2,
      cantidadDias: 1,
      publicadoEn: '2026-06-15T14:00:00.000Z',
      dias: [
        {
          id: 'dia-1',
          orden: 1,
          etiqueta: 'Día 1',
          ocurrencias: [
            {
              id: 'oc-1',
              ejercicioId: 'ej-1',
              orden: 1,
              nombreEjercicio: 'Press de banca con barra',
              grupoMuscular: 'Pecho',
              modalidad: 'REPETICIONES' as const,
              admiteCarga: true,
              convencionCarga: 'TOTAL' as const,
              indicaciones: 'Mantener escápulas retraídas y pies firmes.',
              videoId: 'dQw4w9WgXcQ',
              videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
              videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              ejercicioActivoEnCatalogo: true,
              cantidadSeries: 4,
              repeticionesPrescritas: 8,
              segundosPrescritos: null,
              descansoSegundos: 120,
              cargaKg: 70,
            },
          ],
        },
      ],
    };

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-alu-1',
            nombre: 'Sofía Martínez',
            correo: 'sofia@gimnasio.local',
            rol: 'ALUMNO',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-alu-1',
        });
      }

      if (url.endsWith('/api/mis-planes') && metodo === 'GET') {
        return respuestaJson(200, {
          planes: [planPublicado],
          fechaActualArgentina: '2026-06-15',
        });
      }

      if (url.endsWith('/api/mis-planes/plan-pub-1') && metodo === 'GET') {
        return respuestaJson(200, { plan: planPublicado });
      }

      if (url.endsWith('/api/mis-sesiones/en-curso') && metodo === 'GET') {
        return respuestaJson(200, { sesion: null });
      }

      if (url.includes('/api/mis-sesiones') && metodo === 'GET') {
        return respuestaJson(200, {
          items: [],
          pagina: 1,
          tamanoPagina: 20,
          totalItems: 0,
          totalPaginas: 0,
        });
      }

      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('ir-mis-planes-button')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('ir-mis-planes-button'));

    await waitFor(() => {
      expect(screen.getByTestId('alumno-vista-completa-plan')).toBeInTheDocument();
    });
    expect(screen.getByTestId('alumno-plan-detalle-nombre')).toHaveTextContent(
      'Plan Hipertrofia Invierno',
    );
    expect(screen.getByTestId('alumno-plan-detalle-condicion')).toHaveTextContent('Vigente');

    // Muestra botón de Iniciar entrenamiento porque el plan es VIGENTE
    expect(screen.getByTestId('iniciar-entrenamiento-dia-1')).toBeInTheDocument();

    // Abrir la vista ampliada del Día 1 (MCA-06.2)
    await user.click(screen.getByTestId('abrir-dia-ampliado-1'));
    expect(screen.getByTestId('alumno-vista-dia-ampliado-1')).toBeInTheDocument();

    // Consultar un ejercicio del día y su video (MCA-06.3)
    await user.click(screen.getByTestId('alumno-abrir-ejercicio-1-1'));
    expect(screen.getByTestId('alumno-indicaciones-ejercicio-1-1')).toHaveTextContent(
      'Mantener escápulas retraídas y pies firmes.',
    );

    // El iframe no se reproduce automáticamente hasta solicitarlo
    expect(screen.queryByTestId('alumno-iframe-video-1-1')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('alumno-reproducir-video-1-1'));
    expect(screen.getByTestId('alumno-iframe-video-1-1')).toBeInTheDocument();

    // Al volver al plan completo se desmonta el reproductor de video
    await user.click(screen.getByTestId('volver-plan-completo-button'));
    expect(screen.queryByTestId('alumno-iframe-video-1-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('alumno-vista-completa-plan')).toBeInTheDocument();
  });

  it('HU-06 y HU-07 (MCA-06.4, MCA-06.5, MCA-07.1 a MCA-07.5, MR-11 a MR-14): permite al alumno iniciar entrenamiento sobre un día vigente, registrar series, percepción, advertencia de cambios sin guardar, finalizar y ver el semáforo con indicación legible', async () => {
    const planPublicado = {
      id: 'plan-pub-1',
      alumnoId: 'alu-1',
      autorId: 'prof-1',
      autorNombre: 'Profesor Carlos',
      estado: 'PUBLICADO' as const,
      nombre: 'Plan Hipertrofia Invierno',
      objetivoEntrenamiento: 'Hipertrofia general',
      preparacionFisica: null,
      fechaInicio: '2026-06-15',
      fechaFin: '2026-06-28',
      semanas: 2,
      condicionVigencia: 'VIGENTE' as const,
      revision: 1,
      cantidadDias: 1,
      publicadoEn: '2026-06-15T14:00:00.000Z',
      dias: [
        {
          id: 'dia-1',
          orden: 1,
          etiqueta: 'Día 1 - Pecho',
          ocurrencias: [
            {
              id: 'oc-1',
              ejercicioId: 'ej-1',
              orden: 1,
              nombreEjercicio: 'Press de banca con barra',
              grupoMuscular: 'Pecho',
              modalidad: 'REPETICIONES' as const,
              admiteCarga: true,
              convencionCarga: 'TOTAL' as const,
              indicaciones: 'Controlar bajada.',
              videoId: 'dQw4w9WgXcQ',
              videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
              videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              ejercicioActivoEnCatalogo: true,
              cantidadSeries: 2,
              repeticionesPrescritas: 8,
              segundosPrescritos: null,
              descansoSegundos: 120,
              cargaKg: 70,
            },
          ],
        },
      ],
    };

    let sesionEstadoServidor: Record<string, unknown> = {
      id: 'ses-1',
      alumnoId: 'alu-1',
      planId: 'plan-pub-1',
      nombrePlan: 'Plan Hipertrofia Invierno',
      versionPlan: 1,
      diaPlanId: 'dia-1',
      ordenDia: 1,
      nombreDia: 'Día 1 - Pecho',
      estado: 'EN_CURSO',
      iniciadaEn: '2026-06-16T10:00:00.000Z',
      cerradaEn: null,
      motivoCancelacion: null,
      revision: 1,
      cantidadEjercicios: 1,
      resumenSemaforo: { verdes: 0, amarillos: 0, rojos: 0 },
      ejercicios: [
        {
          id: 'ejs-1',
          ocurrenciaPlanId: 'oc-1',
          ejercicioId: 'ej-1',
          orden: 1,
          nombreEjercicio: 'Press de banca con barra',
          grupoMuscular: 'Pecho',
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          indicaciones: 'Controlar bajada.',
          videoId: 'dQw4w9WgXcQ',
          videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          cantidadSeries: 2,
          repeticionesPrescritas: 8,
          segundosPrescritos: null,
          descansoSegundos: 120,
          cargaPrescritaKg: 70,
          cargaPrescritaTexto: '70 kg',
          percepcion: null,
          semaforo: {
            color: null,
            texto: 'Pendiente',
            explicacion: 'El ejercicio todavía no fue evaluado porque la sesión está en curso.',
          },
          series: [
            {
              ordinal: 1,
              estado: 'PENDIENTE',
              cumplioObjetivo: null,
              cargaKg: null,
              motivoOmision: null,
            },
            {
              ordinal: 2,
              estado: 'PENDIENTE',
              cumplioObjetivo: null,
              cargaKg: null,
              motivoOmision: null,
            },
          ],
        },
      ],
    };

    let sesionIniciada = false;

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-alu-1',
            nombre: 'Sofía Martínez',
            correo: 'sofia@gimnasio.local',
            rol: 'ALUMNO',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-alu-1',
        });
      }

      if (url.endsWith('/api/mis-planes') && metodo === 'GET') {
        return respuestaJson(200, {
          planes: [planPublicado],
          fechaActualArgentina: '2026-06-16',
        });
      }

      if (url.endsWith('/api/mis-planes/plan-pub-1') && metodo === 'GET') {
        return respuestaJson(200, { plan: planPublicado });
      }

      if (url.endsWith('/api/mis-sesiones/en-curso') && metodo === 'GET') {
        return respuestaJson(200, {
          sesion:
            sesionIniciada && sesionEstadoServidor.estado === 'EN_CURSO'
              ? sesionEstadoServidor
              : null,
        });
      }

      if (url.includes('/api/mis-sesiones') && metodo === 'GET' && !url.includes('/en-curso')) {
        return respuestaJson(200, {
          items: [
            {
              id: 'ses-1',
              planId: 'plan-pub-1',
              nombrePlan: 'Plan Hipertrofia Invierno',
              versionPlan: 1,
              diaPlanId: 'dia-1',
              ordenDia: 1,
              nombreDia: 'Día 1 - Pecho',
              estado: sesionEstadoServidor.estado,
              iniciadaEn: sesionEstadoServidor.iniciadaEn,
              cerradaEn: sesionEstadoServidor.cerradaEn,
              cantidadEjercicios: 1,
              resumenSemaforo: sesionEstadoServidor.resumenSemaforo,
            },
          ],
          pagina: 1,
          tamanoPagina: 20,
          totalItems: 1,
          totalPaginas: 1,
        });
      }

      if (url.endsWith('/api/mis-sesiones/iniciar') && metodo === 'POST') {
        sesionIniciada = true;
        return respuestaJson(201, { sesion: sesionEstadoServidor, retomada: false });
      }

      if (url.endsWith('/api/mis-sesiones/ses-1') && metodo === 'PUT') {
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        const percepcionEnviada = body?.ejercicios?.[0]?.percepcion ?? null;
        sesionEstadoServidor = {
          ...sesionEstadoServidor,
          revision: 2,
          ejercicios: [
            {
              ...(sesionEstadoServidor.ejercicios as Array<Record<string, unknown>>)[0],
              percepcion: percepcionEnviada,
            },
          ],
        };
        return respuestaJson(200, { sesion: sesionEstadoServidor });
      }

      if (url.endsWith('/api/mis-sesiones/ses-1/finalizar') && metodo === 'POST') {
        sesionEstadoServidor = {
          ...sesionEstadoServidor,
          estado: 'FINALIZADA',
          cerradaEn: '2026-06-16T11:00:00.000Z',
          revision: 3,
          resumenSemaforo: { verdes: 0, amarillos: 0, rojos: 1 },
          ejercicios: [
            {
              ...(sesionEstadoServidor.ejercicios as Array<Record<string, unknown>>)[0],
              percepcion: 'ADECUADA',
              semaforo: {
                color: 'ROJO',
                texto: 'Rojo',
                explicacion: 'Serie #2: serie omitida (Molestia en hombro).',
              },
              series: [
                {
                  ordinal: 1,
                  estado: 'REALIZADA',
                  cumplioObjetivo: true,
                  cargaKg: 70,
                  motivoOmision: null,
                },
                {
                  ordinal: 2,
                  estado: 'OMITIDA',
                  cumplioObjetivo: null,
                  cargaKg: null,
                  motivoOmision: 'Molestia en hombro',
                },
              ],
            },
          ],
        };
        return respuestaJson(200, { sesion: sesionEstadoServidor });
      }

      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('ir-mis-planes-button')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('ir-mis-planes-button'));

    await waitFor(() => {
      expect(screen.getByTestId('iniciar-entrenamiento-dia-1')).toBeInTheDocument();
    });

    // Iniciar entrenamiento desde el Día 1
    await user.click(screen.getByTestId('iniciar-entrenamiento-dia-1'));

    await waitFor(() => {
      expect(screen.getByTestId('alumno-entrenamiento-section')).toBeInTheDocument();
    });
    expect(screen.getByTestId('sesion-titulo-dia')).toHaveTextContent(/Día 1 - Pecho — En curso/i);

    // Verificar que no hay controles de registro por serie
    expect(screen.queryByTestId('btn-serie-realizada-1-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('btn-serie-omitida-1-2')).not.toBeInTheDocument();

    // Asignar autovaloración final del ejercicio
    await user.click(screen.getByTestId('btn-percepcion-1-NO_COMPLETADO'));

    // Al intentar salir con cambios sin guardar se abre el modal de advertencia (MCA-07.2)
    await user.click(screen.getByTestId('volver-desde-sesion-btn'));
    expect(screen.getByTestId('modal-cambios-sin-guardar')).toBeInTheDocument();
    await user.click(screen.getByTestId('cambios-sin-guardar-permanecer-btn'));
    expect(screen.queryByTestId('modal-cambios-sin-guardar')).not.toBeInTheDocument();

    // Guardar avance explícitamente
    await user.click(screen.getByTestId('guardar-avance-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('sesion-guardado-exito')).toHaveTextContent(
        /guardado correctamente/i,
      );
    });

    // Finalizar entrenamiento y ver semáforo
    await user.click(screen.getByTestId('finalizar-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('sesion-resumen-final')).toBeInTheDocument();
    });

    expect(screen.getByTestId('sesion-conteo-semaforo')).toHaveTextContent(/Rojo: 1/i);
    expect(screen.getByTestId('semaforo-badge-ej-1')).toHaveTextContent(/Semáforo: Rojo/i);
    expect(screen.getByTestId('semaforo-explicacion-ej-1')).toHaveTextContent(
      /Serie #2: serie omitida \(Molestia en hombro\)/i,
    );
  });

  it('MCA-09.1 y HU-07: permite al profesor consultar el historial de sesiones de su alumno (orden descendente, paginado) y revisar el detalle con el semáforo de cada ejercicio', async () => {
    const alumnos = [
      {
        id: 'alu-1',
        cuentaId: 'cta-alu-1',
        nombre: 'Sofía Martínez',
        correo: 'sofia@gimnasio.local',
        estado: 'ACTIVA' as const,
        profesorResponsableId: 'prof-1',
      },
    ];

    const sesionDetalleServidor = {
      id: 'ses-1',
      alumnoId: 'alu-1',
      planId: 'plan-pub-1',
      nombrePlan: 'Plan Hipertrofia Invierno',
      versionPlan: 1,
      diaPlanId: 'dia-1',
      ordenDia: 1,
      nombreDia: 'Día 1 - Pecho',
      estado: 'FINALIZADA',
      iniciadaEn: '2026-06-16T10:00:00.000Z',
      cerradaEn: '2026-06-16T11:00:00.000Z',
      motivoCancelacion: null,
      revision: 3,
      cantidadEjercicios: 2,
      resumenSemaforo: { verdes: 0, amarillos: 1, rojos: 1 },
      ejercicios: [
        {
          id: 'ejs-1',
          ocurrenciaPlanId: 'oc-1',
          ejercicioId: 'ej-1',
          orden: 1,
          nombreEjercicio: 'Press de banca con barra',
          grupoMuscular: 'Pecho',
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          indicaciones: 'Controlar bajada.',
          videoId: 'dQw4w9WgXcQ',
          videoUrlEmbed: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          videoUrlExterna: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          cantidadSeries: 2,
          repeticionesPrescritas: 8,
          segundosPrescritos: null,
          descansoSegundos: 120,
          cargaPrescritaKg: 70,
          cargaPrescritaTexto: '70 kg',
          percepcion: 'DIFICIL',
          semaforo: {
            color: 'AMARILLO',
            texto: 'Amarillo',
            explicacion: 'Completó lo indicado con dificultad.',
          },
          series: [
            {
              ordinal: 1,
              estado: 'REALIZADA',
              cumplioObjetivo: true,
              cargaKg: 70,
              motivoOmision: null,
            },
            {
              ordinal: 2,
              estado: 'REALIZADA',
              cumplioObjetivo: true,
              cargaKg: 70,
              motivoOmision: null,
            },
          ],
        },
        {
          id: 'ejs-2',
          ocurrenciaPlanId: 'oc-2',
          ejercicioId: 'ej-2',
          orden: 2,
          nombreEjercicio: 'Remo con mancuerna',
          grupoMuscular: 'Espalda',
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'POR_MANCUERNA',
          indicaciones: null,
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          cantidadSeries: 2,
          repeticionesPrescritas: 10,
          segundosPrescritos: null,
          descansoSegundos: 90,
          cargaPrescritaKg: 20,
          cargaPrescritaTexto: '20 kg',
          percepcion: null,
          semaforo: {
            color: 'ROJO',
            texto: 'Rojo',
            explicacion: 'Serie #2: serie omitida (Molestia en hombro).',
          },
          series: [
            {
              ordinal: 1,
              estado: 'REALIZADA',
              cumplioObjetivo: true,
              cargaKg: 20,
              motivoOmision: null,
            },
            {
              ordinal: 2,
              estado: 'OMITIDA',
              cumplioObjetivo: null,
              cargaKg: null,
              motivoOmision: 'Molestia en hombro',
            },
          ],
        },
      ],
    };

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method || 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'prof-1',
            nombre: 'Profesor Carlos',
            correo: 'carlos@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          csrfToken: 'csrf-prof-1',
        });
      }

      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos });
      }

      if (url.includes('/api/alumnos/alu-1/sesiones') && metodo === 'GET') {
        return respuestaJson(200, {
          items: [
            {
              id: 'ses-1',
              planId: 'plan-pub-1',
              nombrePlan: 'Plan Hipertrofia Invierno',
              versionPlan: 1,
              diaPlanId: 'dia-1',
              ordenDia: 1,
              nombreDia: 'Día 1 - Pecho',
              estado: 'FINALIZADA',
              iniciadaEn: '2026-06-16T10:00:00.000Z',
              cerradaEn: '2026-06-16T11:00:00.000Z',
              cantidadEjercicios: 1,
              resumenSemaforo: { verdes: 0, amarillos: 1, rojos: 0 },
            },
          ],
          pagina: 1,
          tamanoPagina: 20,
          totalItems: 1,
          totalPaginas: 1,
        });
      }

      if (url.endsWith('/api/sesiones/ses-1') && metodo === 'GET') {
        return respuestaJson(200, { sesion: sesionDetalleServidor });
      }

      throw new Error(`Llamada no esperada: ${metodo} ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('ver-sesiones-alumno-alu-1')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('ver-sesiones-alumno-alu-1'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-sesiones-alumno-section')).toBeInTheDocument();
    });
    expect(screen.getByTestId('profesor-sesion-item-ses-1')).toBeInTheDocument();
    expect(screen.getByTestId('profesor-sesion-estado-ses-1')).toHaveTextContent('Finalizada');

    // Abrir detalle de la sesión para ver el semáforo por ejercicio
    await user.click(screen.getByTestId('profesor-ver-sesion-ses-1'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-sesion-detalle')).toBeInTheDocument();
    });
    expect(screen.getByTestId('profesor-semaforo-badge-ej-1')).toHaveTextContent(
      /Semáforo: Amarillo/i,
    );
    expect(screen.getByTestId('profesor-semaforo-explicacion-ej-1')).toHaveTextContent(
      /Completó lo indicado con dificultad/i,
    );
    expect(screen.getByTestId('profesor-semaforo-badge-ej-2')).toHaveTextContent(/Semáforo: Rojo/i);
    expect(screen.getByTestId('profesor-semaforo-explicacion-ej-2')).toHaveTextContent(
      /Serie #2: serie omitida \(Molestia en hombro\)/i,
    );
  });
});
