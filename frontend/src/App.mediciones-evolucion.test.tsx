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

describe('App - Peso Corporal y Consulta de Evolución (HU-08 y HU-09)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    establecerTokenCsrfCliente(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('HU-08 (MCA-08.1 a MCA-08.4): permite al alumno registrar, editar, eliminar con confirmación y filtrar sus mediciones de peso corporal, rechazando fechas futuras y duplicadas', async () => {
    let mediciones = [
      {
        id: 'med-1',
        alumnoId: 'alu-1',
        fecha: '2026-06-01',
        pesoKg: 75.5,
        pesoTexto: '75.5 kg',
        registradoEn: '2026-06-01T10:00:00.000Z',
        actualizadoEn: '2026-06-01T10:00:00.000Z',
      },
      {
        id: 'med-2',
        alumnoId: 'alu-1',
        fecha: '2026-06-15',
        pesoKg: 74.8,
        pesoTexto: '74.8 kg',
        registradoEn: '2026-06-15T10:00:00.000Z',
        actualizadoEn: '2026-06-15T10:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method ?? 'GET').toUpperCase();

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-alumno-1',
            correo: 'alumno@gimnasio.local',
            rol: 'ALUMNO',
            estado: 'ACTIVA',
          },
          alumno: {
            id: 'alu-1',
            nombre: 'Alumno Ejemplo',
            correo: 'alumno@gimnasio.local',
            activo: true,
          },
        });
      }

      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-token-peso' });
      }

      if (url.includes('/api/mis-mediciones') && metodo === 'GET') {
        const urlObj = new URL(url, 'http://localhost');
        const desde = urlObj.searchParams.get('desde');
        const hasta = urlObj.searchParams.get('hasta');
        let filtradas = [...mediciones];
        if (desde) filtradas = filtradas.filter((m) => m.fecha >= desde);
        if (hasta) filtradas = filtradas.filter((m) => m.fecha <= hasta);
        return respuestaJson(200, filtradas);
      }

      if (url.endsWith('/api/mis-mediciones') && metodo === 'POST') {
        const body = JSON.parse((init?.body as string) || '{}');
        if (body.fecha > '2026-10-31') {
          return respuestaJson(400, {
            codigo: 'FECHA_MEDICION_FUTURA',
            mensaje: 'La fecha de la medición no puede ser posterior al día de hoy.',
          });
        }
        if (body.pesoKg <= 0) {
          return respuestaJson(400, {
            codigo: 'PESO_INVALIDO',
            mensaje: 'El peso debe ser mayor a 0 kg.',
          });
        }
        if (mediciones.some((m) => m.fecha === body.fecha)) {
          return respuestaJson(409, {
            codigo: 'MEDICION_FECHA_DUPLICADA',
            mensaje: `Ya existe una medición registrada para la fecha ${body.fecha}. Podés editarla desde el listado.`,
          });
        }
        const nueva = {
          id: `med-${Date.now()}`,
          alumnoId: 'alu-1',
          fecha: body.fecha,
          pesoKg: Number(body.pesoKg),
          pesoTexto: `${Number(body.pesoKg)} kg`,
          registradoEn: new Date().toISOString(),
          actualizadoEn: new Date().toISOString(),
        };
        mediciones.push(nueva);
        return respuestaJson(201, nueva);
      }

      if (url.includes('/api/mis-mediciones/') && metodo === 'PUT') {
        const id = url.split('/').pop()!;
        const body = JSON.parse((init?.body as string) || '{}');
        const index = mediciones.findIndex((m) => m.id === id);
        if (index === -1) {
          return respuestaJson(404, {
            codigo: 'MEDICION_NO_ENCONTRADA',
            mensaje: 'Medición no encontrada.',
          });
        }
        mediciones[index] = {
          ...mediciones[index],
          pesoKg: Number(body.pesoKg),
          pesoTexto: `${Number(body.pesoKg)} kg`,
          actualizadoEn: new Date().toISOString(),
        };
        return respuestaJson(200, mediciones[index]);
      }

      if (url.includes('/api/mis-mediciones/') && metodo === 'DELETE') {
        const id = url.split('/').pop()!;
        mediciones = mediciones.filter((m) => m.id !== id);
        return respuestaJson(200, { mensaje: 'Medición eliminada exitosamente.' });
      }

      // Default fallback
      return respuestaJson(200, {});
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    // Esperar a que cargue la vista de alumno
    await waitFor(() => {
      expect(screen.getByTestId('nav-mi-peso')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('nav-mi-peso'));

    await waitFor(() => {
      expect(screen.getByTestId('seccion-peso-corporal')).toBeInTheDocument();
    });

    // Validar que se listan las mediciones y el gráfico SVG
    expect(screen.getByTestId('svg-grafico-peso')).toBeInTheDocument();
    expect(screen.getByText('75.5 kg')).toBeInTheDocument();
    expect(screen.getByText('74.8 kg')).toBeInTheDocument();

    // 1. Intentar registrar con fecha futura (debe mostrar error de validación)
    await user.clear(screen.getByLabelText(/fecha/i));
    await user.type(screen.getByLabelText(/fecha/i), '2099-01-01');
    await user.clear(screen.getByLabelText(/peso \(kg\)/i));
    await user.type(screen.getByLabelText(/peso \(kg\)/i), '76');
    await user.click(screen.getByTestId('btn-guardar-peso'));

    await waitFor(() => {
      expect(
        screen.getByText(/la fecha de la medición no puede ser posterior al día de hoy/i),
      ).toBeInTheDocument();
    });

    // 2. Intentar registrar con fecha duplicada ('2026-06-15')
    await user.clear(screen.getByLabelText(/fecha/i));
    await user.type(screen.getByLabelText(/fecha/i), '2026-06-15');
    await user.click(screen.getByTestId('btn-guardar-peso'));

    await waitFor(() => {
      expect(
        screen.getByText(/ya existe una medición registrada para la fecha 2026-06-15/i),
      ).toBeInTheDocument();
    });

    // 3. Registrar con fecha válida ('2026-06-20') y 74.2 kg
    await user.clear(screen.getByLabelText(/fecha de la medición/i));
    await user.type(screen.getByLabelText(/fecha de la medición/i), '2026-06-20');
    await user.clear(screen.getByLabelText(/peso \(kg\)/i));
    await user.type(screen.getByLabelText(/peso \(kg\)/i), '74.2');
    await user.click(screen.getByTestId('btn-guardar-peso'));

    await waitFor(() => {
      expect(screen.getByTestId('alerta-exito-peso')).toHaveTextContent(/registrada exitosamente/i);
      expect(screen.getByText('74.2 kg')).toBeInTheDocument();
    });

    // 4. Editar la medición 'med-1' (75.5 -> 75.25)
    await user.click(screen.getByTestId('btn-editar-med-1'));
    const inputEdicion = screen.getByTestId('edit-valor-peso');
    await user.clear(inputEdicion);
    await user.type(inputEdicion, '75.25');
    await user.click(screen.getByTestId('btn-confirmar-edicion-peso'));

    await waitFor(() => {
      expect(screen.getByTestId('alerta-exito-peso')).toHaveTextContent(/corregida exitosamente/i);
      expect(screen.getByText('75.25 kg')).toBeInTheDocument();
    });

    // 5. Eliminar la medición 'med-2' con confirmación
    await user.click(screen.getByTestId('btn-eliminar-med-2'));
    expect(screen.getByTestId('dialogo-eliminar-peso')).toBeInTheDocument();
    await user.click(screen.getByTestId('btn-confirmar-eliminar-peso'));

    await waitFor(() => {
      expect(screen.getByTestId('alerta-exito-peso')).toHaveTextContent(/eliminada correctamente/i);
      expect(screen.queryByTestId('fila-medicion-med-2')).not.toBeInTheDocument();
    });
  });

  it('HU-09 (MCA-09.1 a MCA-09.3): permite al alumno consultar la evolución de cargas con selector de ejercicios, gráfico SVG, convención de carga y detalle de sesión', async () => {
    const catalogoEjercicios = [
      {
        id: 'ej-banca',
        nombre: 'Press de Banca Plano',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
      },
      {
        id: 'ej-flexiones',
        nombre: 'Flexiones de Brazo',
        grupoMuscular: 'Pecho',
        modalidad: 'REPETICIONES',
        admiteCarga: false,
        convencionCarga: null,
      },
    ];

    const puntosBanca = [
      {
        sesionId: 'ses-1',
        fecha: '2026-06-01',
        hora: '10:00',
        instanteInicio: '2026-06-01T10:00:00.000Z',
        nombrePlan: 'Plan Hipertrofia',
        nombreDia: 'Día 1 - Pecho',
        cargaMaximaKg: 60,
        unidad: 'kg' as const,
        convencionCarga: 'TOTAL' as const,
        etiqueta: '60 kg (Carga total)',
      },
      {
        sesionId: 'ses-2',
        fecha: '2026-06-08',
        hora: '10:00',
        instanteInicio: '2026-06-08T10:00:00.000Z',
        nombrePlan: 'Plan Hipertrofia',
        nombreDia: 'Día 1 - Pecho',
        cargaMaximaKg: 65,
        unidad: 'kg' as const,
        convencionCarga: 'TOTAL' as const,
        etiqueta: '65 kg (Carga total)',
      },
    ];

    const detalleSesion1 = {
      id: 'ses-1',
      alumnoId: 'alu-1',
      planId: 'plan-1',
      versionPlan: 1,
      nombrePlan: 'Plan Hipertrofia',
      diaPlanId: 'dia-1',
      ordenDia: 1,
      nombreDia: 'Día 1 - Pecho',
      estado: 'FINALIZADA',
      revision: 1,
      iniciadaEn: '2026-06-01T10:00:00.000Z',
      cerradaEn: '2026-06-01T11:00:00.000Z',
      ejercicios: [
        {
          id: 'ejs-1',
          ocurrenciaPlanId: 'oc-1',
          ejercicioId: 'ej-banca',
          orden: 1,
          nombreEjercicio: 'Press de Banca Plano',
          grupoMuscular: 'Pecho',
          indicaciones: null,
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          cantidadSeries: 3,
          repeticionesPrescritas: 10,
          segundosPrescritos: null,
          descansoSegundos: 60,
          cargaPrescritaKg: 60,
          cargaPrescritaTexto: '60 kg',
          percepcion: 'ADECUADA',
          semaforo: {
            color: 'VERDE',
            texto: 'Verde (Cumplió objetivo)',
            explicacion: 'Completó lo indicado.',
          },
          series: [
            {
              ordinal: 1,
              estado: 'REALIZADA',
              cumplioObjetivo: true,
              cargaUtilizadaKg: 60,
              cargaTexto: '60 kg',
              motivoOmision: null,
            },
          ],
        },
      ],
      resumenSemaforo: { verdes: 1, amarillos: 0, rojos: 0 },
    };

    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-alumno-1',
            correo: 'alumno@gimnasio.local',
            rol: 'ALUMNO',
            estado: 'ACTIVA',
          },
          alumno: {
            id: 'alu-1',
            nombre: 'Alumno Ejemplo',
            correo: 'alumno@gimnasio.local',
            activo: true,
          },
        });
      }

      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-token-evolucion' });
      }

      if (url.endsWith('/api/mi-evolucion/ejercicios')) {
        return respuestaJson(200, catalogoEjercicios);
      }

      if (url.includes('/api/mi-evolucion/cargas?ejercicioId=ej-banca')) {
        return respuestaJson(200, {
          ejercicioId: 'ej-banca',
          nombreEjercicio: 'Press de Banca Plano',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          estado: 'HISTORIAL',
          puntos: puntosBanca,
        });
      }

      if (url.includes('/api/mi-evolucion/cargas?ejercicioId=ej-flexiones')) {
        return respuestaJson(200, {
          ejercicioId: 'ej-flexiones',
          nombreEjercicio: 'Flexiones de Brazo',
          admiteCarga: false,
          convencionCarga: null,
          estado: 'NO_APLICA',
          puntos: [],
        });
      }

      if (url.endsWith('/api/mis-sesiones/ses-1')) {
        return respuestaJson(200, { sesion: detalleSesion1 });
      }

      return respuestaJson(200, {});
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('nav-mi-evolucion')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('nav-mi-evolucion'));

    await waitFor(() => {
      expect(screen.getByTestId('seccion-evolucion-cargas')).toBeInTheDocument();
    });

    // Por defecto se selecciona el primer ejercicio con carga
    await waitFor(() => {
      expect(screen.getByTestId('svg-grafico-cargas')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/carga total/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/60/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/65/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/unidad: kg/i)).toBeInTheDocument();

    // Ver detalle de sesión asociada al punto
    await user.click(screen.getByTestId('btn-ver-sesion-ses-1'));

    await waitFor(() => {
      expect(screen.getByTestId('panel-detalle-sesion-cargas')).toBeInTheDocument();
    });
    expect(screen.getByText(/detalle de la sesión: día 1 - pecho/i)).toBeInTheDocument();

    // Cambiar a ejercicio sin carga externa -> Muestra "NO_APLICA"
    await user.selectOptions(screen.getByLabelText(/^ejercicio$/i), 'ej-flexiones');

    await waitFor(() => {
      expect(screen.getByText(/no aplica evolución de cargas/i)).toBeInTheDocument();
    });
  });

  it('MCA-08.5 y MCA-09.4: permite al profesor responsable consultar las mediciones y la evolución de cargas de su alumno en modo solo lectura', async () => {
    const alumno = {
      id: 'alu-1',
      cuentaId: 'cta-alu-1',
      profesorResponsableId: 'profe-1',
      nombre: 'Alumno de Prueba',
      correo: 'alumno.prueba@gimnasio.local',
      activo: true,
      creadoEn: '2026-05-01T00:00:00.000Z',
      actualizadoEn: '2026-05-01T00:00:00.000Z',
    };

    const medicionesAlumno = [
      {
        id: 'med-10',
        alumnoId: 'alu-1',
        fecha: '2026-06-10',
        pesoKg: 80.2,
        pesoTexto: '80.2 kg',
        registradoEn: '2026-06-10T10:00:00.000Z',
        actualizadoEn: '2026-06-10T10:00:00.000Z',
      },
    ];

    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-profe-1',
            correo: 'profe@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          profesor: {
            id: 'profe-1',
            nombre: 'Profesor Titular',
            correo: 'profe@gimnasio.local',
            activo: true,
          },
        });
      }

      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-profe' });
      }

      if (url.endsWith('/api/alumnos')) {
        return respuestaJson(200, { alumnos: [alumno] });
      }

      if (url.includes('/api/profesores/mis-alumnos/alu-1/mediciones')) {
        return respuestaJson(200, medicionesAlumno);
      }

      if (url.endsWith('/api/profesores/mis-alumnos/alu-1/evolucion/ejercicios')) {
        return respuestaJson(200, [
          {
            id: 'ej-sentadilla',
            nombre: 'Sentadilla Libre',
            grupoMuscular: 'Piernas',
            modalidad: 'REPETICIONES',
            admiteCarga: true,
            convencionCarga: 'TOTAL',
          },
        ]);
      }

      if (
        url.includes('/api/profesores/mis-alumnos/alu-1/evolucion/cargas?ejercicioId=ej-sentadilla')
      ) {
        return respuestaJson(200, {
          ejercicioId: 'ej-sentadilla',
          nombreEjercicio: 'Sentadilla Libre',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          estado: 'SIN_REGISTROS',
          puntos: [],
        });
      }

      return respuestaJson(200, {});
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    // Esperar a que cargue la vista de profesor con sus alumnos
    await waitFor(() => {
      expect(screen.getByTestId('ver-seguimiento-alumno-alu-1')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByTestId('ver-seguimiento-alumno-alu-1'));

    await waitFor(() => {
      expect(screen.getByTestId('seccion-profesor-seguimiento-alumno')).toBeInTheDocument();
    });

    // Comprobar que ve la medición de peso en modo solo lectura (sin botones de editar ni eliminar)
    expect(screen.getByText('80.2 kg')).toBeInTheDocument();
    expect(screen.queryByTestId('btn-editar-med-10')).not.toBeInTheDocument();
    expect(screen.queryByTestId('btn-eliminar-med-10')).not.toBeInTheDocument();

    // Cambiar a subpestaña de evolución de cargas
    await user.click(screen.getByRole('button', { name: /evolución de cargas/i }));

    await waitFor(() => {
      expect(screen.getByText(/sin registros/i)).toBeInTheDocument();
      expect(
        screen.getByText(/no se encontraron sesiones finalizadas con series realizadas/i),
      ).toBeInTheDocument();
    });
  });
});
