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

describe('App - Planes por Circuitos y Semanas (E1, E2, E3, RIR y Pausas)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    establecerTokenCsrfCliente(null);
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('permite al profesor configurar la matriz semanal por bloques E1/E2 con RIR, micropausa y macropausa, y copiar semanas', async () => {
    const alumno = {
      id: 'alu-1',
      nombre: 'Pablo Alumno',
      correo: 'pablo@gimnasio.local',
      estado: 'ACTIVA' as const,
      creadoEn: '2026-06-01T10:00:00.000Z',
    };

    const catalogoEjercicios = [
      {
        id: 'ej-1',
        nombre: 'Sentadilla con barra',
        grupoMuscular: 'Piernas',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Pies al ancho de hombros.',
        activo: true,
        creadoEn: '2026-06-01T10:00:00.000Z',
      },
      {
        id: 'ej-2',
        nombre: 'Plancha isométrica',
        grupoMuscular: 'Core',
        modalidad: 'TIEMPO',
        admiteCarga: false,
        convencionCarga: null,
        indicaciones: 'Espalda recta.',
        activo: true,
        creadoEn: '2026-06-01T10:00:00.000Z',
      },
    ];

    let planBorradorGuardado: Record<string, unknown> | null = null;

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method ?? 'GET').toUpperCase();

      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-prof-1' });
      }

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-prof-1',
            correo: 'profesor@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          profesor: {
            id: 'prof-1',
            nombre: 'Profesor Carlos',
            correo: 'profesor@gimnasio.local',
          },
          csrfToken: 'csrf-prof-1',
        });
      }

      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos: [alumno] });
      }

      if (url.includes('/api/ejercicios') && metodo === 'GET') {
        return respuestaJson(200, {
          ejercicios: catalogoEjercicios,
          gruposMusculares: ['Piernas', 'Core'],
        });
      }

      if (url.endsWith('/api/alumnos/alu-1/planes') && metodo === 'GET') {
        return respuestaJson(200, {
          planes: planBorradorGuardado ? [planBorradorGuardado] : [],
          fechaActualArgentina: '2026-11-01',
        });
      }

      if (url.endsWith('/api/alumnos/alu-1/planes') && metodo === 'POST') {
        const nuevoBorrador = {
          id: 'plan-circuito-1',
          alumnoId: 'alu-1',
          autorId: 'prof-1',
          autorNombre: 'Profesor Carlos',
          estado: 'BORRADOR',
          modalidad: 'CIRCUITO_SEMANAL',
          nombre: 'Plan Circuito Fuerza',
          objetivoEntrenamiento: 'Acondicionamiento por bloques',
          preparacionFisica: 'Movilidad articular',
          fechaInicio: '2026-11-01',
          fechaFin: '2026-11-14',
          semanas: 2,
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
          configuracionEstructuras: [
            {
              estructura: 'E1',
              micropausaSegundos: 30,
              macropausaSegundos: 90,
              semanas: [
                { semana: 1, vueltas: 3, repeticiones: 10, segundos: null, rirObjetivo: 2 },
                { semana: 2, vueltas: 4, repeticiones: 8, segundos: null, rirObjetivo: 1 },
              ],
            },
            {
              estructura: 'E2',
              micropausaSegundos: 20,
              macropausaSegundos: 60,
              semanas: [
                { semana: 1, vueltas: 3, repeticiones: null, segundos: 45, rirObjetivo: null },
                { semana: 2, vueltas: 3, repeticiones: null, segundos: 60, rirObjetivo: null },
              ],
            },
            {
              estructura: 'E3',
              micropausaSegundos: 0,
              macropausaSegundos: 0,
              semanas: [
                { semana: 1, vueltas: null, repeticiones: null, segundos: null, rirObjetivo: null },
                { semana: 2, vueltas: null, repeticiones: null, segundos: null, rirObjetivo: null },
              ],
            },
          ],
        };
        planBorradorGuardado = nuevoBorrador;
        return respuestaJson(201, { plan: nuevoBorrador });
      }

      if (url.includes('/api/planes/plan-circuito-1') && metodo === 'GET') {
        return respuestaJson(200, { plan: planBorradorGuardado });
      }

      if (url.includes('/api/planes/plan-circuito-1') && metodo === 'PUT') {
        const payload = JSON.parse(init?.body as string);
        return respuestaJson(200, {
          plan: {
            ...planBorradorGuardado,
            ...payload,
            revision: 2,
          },
        });
      }

      return respuestaJson(404, { codigo: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada' });
    });

    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('profesor-home')).toBeInTheDocument();
    });

    // Abrir planes del alumno
    await waitFor(() => {
      expect(screen.getByTestId('ver-planes-alumno-alu-1')).toBeInTheDocument();
    });
    await user.click(screen.getByTestId('ver-planes-alumno-alu-1'));
    await waitFor(() => {
      expect(screen.getByTestId('crear-borrador-plan-button')).toBeInTheDocument();
    });

    // Crear un nuevo borrador (por defecto se inicializa en CIRCUITO_SEMANAL)
    await user.click(screen.getByTestId('crear-borrador-plan-button'));
    await waitFor(() => {
      expect(screen.getByTestId('abrir-plan-plan-circuito-1')).toBeInTheDocument();
    });

    // Abrir el editor de borrador
    await user.click(screen.getByTestId('abrir-plan-plan-circuito-1'));
    await waitFor(() => {
      expect(screen.getByTestId('editor-borrador-plan')).toBeInTheDocument();
    });

    // Verificar que la modalidad CIRCUITO_SEMANAL está activa y muestra la matriz semanal
    expect(screen.getByTestId('matriz-prescripcion-semanal')).toBeInTheDocument();
    expect(screen.getByTestId('card-estructura-E1')).toBeInTheDocument();
    expect(screen.getByTestId('card-estructura-E2')).toBeInTheDocument();
    expect(screen.getByTestId('card-estructura-E3')).toBeInTheDocument();

    // Configurar micropausa y macropausa para E1
    const inputMicropausaE1 = screen.getByTestId('input-micropausa-E1');
    await user.clear(inputMicropausaE1);
    await user.type(inputMicropausaE1, '30');

    const inputMacropausaE1 = screen.getByTestId('input-macropausa-E1');
    await user.clear(inputMacropausaE1);
    await user.type(inputMacropausaE1, '90');

    // Configurar prescripción Semana 1 para E1
    const inputVueltasE1S1 = screen.getByTestId('input-vueltas-E1-1');
    await user.clear(inputVueltasE1S1);
    await user.type(inputVueltasE1S1, '3');

    const inputRepsE1S1 = screen.getByTestId('input-reps-E1-1');
    await user.clear(inputRepsE1S1);
    await user.type(inputRepsE1S1, '10');

    const inputRirE1S1 = screen.getByTestId('input-rir-E1-1');
    await user.clear(inputRirE1S1);
    await user.type(inputRirE1S1, '2');

    // Copiar Semana 1 a Semana 2 en E1 (confirma sobrescritura)
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(screen.getByTestId('btn-copiar-semana-E1-2'));

    // Verificar que la Semana 2 en E1 se completó con los valores copiados
    expect(screen.getByTestId('input-vueltas-E1-2')).toHaveValue('3');
    expect(screen.getByTestId('input-reps-E1-2')).toHaveValue('10');
    expect(screen.getByTestId('input-rir-E1-2')).toHaveValue('2');

    // Ajustar Semana 2 con progresión: 4 vueltas, 8 reps, RIR 1
    const inputVueltasE1S2 = screen.getByTestId('input-vueltas-E1-2');
    await user.clear(inputVueltasE1S2);
    await user.type(inputVueltasE1S2, '4');

    const inputRepsE1S2 = screen.getByTestId('input-reps-E1-2');
    await user.clear(inputRepsE1S2);
    await user.type(inputRepsE1S2, '8');

    const inputRirE1S2 = screen.getByTestId('input-rir-E1-2');
    await user.clear(inputRirE1S2);
    await user.type(inputRirE1S2, '1');

    // Guardar borrador
    await user.click(screen.getByTestId('guardar-borrador-button'));
    await waitFor(() => {
      expect(screen.getByTestId('planes-profesor-feedback')).toHaveTextContent(
        /guardado correctamente/i,
      );
    });
  });

  it('permite al alumno consultar el plan en circuito, cambiar entre semanas, y ejecutar la sesión con bloques, RIR y pausas no bloqueantes', async () => {
    const planCircuitoPublicado = {
      id: 'plan-circuito-pub-1',
      alumnoId: 'alu-1',
      autorId: 'prof-1',
      autorNombre: 'Profesor Carlos',
      profesorResponsableNombre: 'Profesor Carlos',
      estado: 'PUBLICADO',
      modalidad: 'CIRCUITO_SEMANAL',
      nombre: 'Plan Circuito FullBody',
      objetivoEntrenamiento: 'Resistencia muscular en bloques',
      preparacionFisica: '10 min movilidad',
      fechaInicio: '2026-11-01',
      fechaFin: '2026-11-14',
      semanas: 2,
      condicionVigencia: 'VIGENTE',
      revision: 1,
      cantidadDias: 1,
      publicadoEn: '2026-11-01T10:00:00.000Z',
      configuracionEstructuras: [
        {
          estructura: 'E1',
          micropausaSegundos: 30,
          macropausaSegundos: 90,
          semanas: [
            { semana: 1, vueltas: 3, repeticiones: 12, segundos: null, rirObjetivo: 2 },
            { semana: 2, vueltas: 4, repeticiones: 10, segundos: null, rirObjetivo: 1 },
          ],
        },
        {
          estructura: 'E2',
          micropausaSegundos: 20,
          macropausaSegundos: 60,
          semanas: [
            { semana: 1, vueltas: 3, repeticiones: null, segundos: 30, rirObjetivo: null },
            { semana: 2, vueltas: 3, repeticiones: null, segundos: 45, rirObjetivo: null },
          ],
        },
      ],
      dias: [
        {
          id: 'dia-1',
          orden: 1,
          etiqueta: 'Día 1 - Fuerza Circuito',
          ocurrencias: [
            {
              id: 'oc-1',
              ejercicioId: 'ej-1',
              orden: 1,
              bloque: 'E1',
              nombreEjercicio: 'Sentadilla Goblet',
              grupoMuscular: 'Piernas',
              modalidad: 'REPETICIONES',
              admiteCarga: true,
              convencionCarga: 'TOTAL',
              indicaciones: 'Mantener tronco erguido.',
              videoId: null,
              videoUrlEmbed: null,
              videoUrlExterna: null,
              ejercicioActivoEnCatalogo: true,
              cantidadSeries: 3,
              repeticionesPrescritas: 12,
              segundosPrescritos: null,
              descansoSegundos: 30,
              cargaKg: 20,
            },
            {
              id: 'oc-2',
              ejercicioId: 'ej-2',
              orden: 2,
              bloque: 'E2',
              nombreEjercicio: 'Plancha Frontal',
              grupoMuscular: 'Core',
              modalidad: 'TIEMPO',
              admiteCarga: false,
              convencionCarga: null,
              indicaciones: 'Contracción abdominal sostenida.',
              videoId: null,
              videoUrlEmbed: null,
              videoUrlExterna: null,
              ejercicioActivoEnCatalogo: true,
              cantidadSeries: 3,
              repeticionesPrescritas: null,
              segundosPrescritos: 30,
              descansoSegundos: 20,
              cargaKg: null,
            },
          ],
        },
      ],
    };

    const sesionServidor: Record<string, unknown> = {
      id: 'ses-circuito-1',
      alumnoId: 'alu-1',
      planId: 'plan-circuito-pub-1',
      nombrePlan: 'Plan Circuito FullBody',
      versionPlan: 1,
      diaPlanId: 'dia-1',
      ordenDia: 1,
      nombreDia: 'Día 1 - Fuerza Circuito',
      modalidad: 'CIRCUITO_SEMANAL',
      semanaSeleccionada: 2,
      estado: 'EN_CURSO',
      revision: 1,
      cantidadEjercicios: 2,
      seriesRealizadas: 0,
      seriesOmitidas: 0,
      seriesPendientes: 7,
      resumenSemaforo: { verdes: 0, amarillos: 0, rojos: 0 },
      motivoCancelacion: null,
      iniciadaEn: '2026-11-01T15:00:00.000Z',
      actualizadaEn: '2026-11-01T15:00:00.000Z',
      cerradaEn: null,
      ejercicios: [
        {
          id: 'ej-ses-1',
          ejercicioCatalogoId: 'ej-1',
          orden: 1,
          bloque: 'E1',
          rirObjetivo: 1,
          micropausaSegundos: 30,
          macropausaSegundos: 90,
          nombreEjercicio: 'Sentadilla Goblet',
          grupoMuscular: 'Piernas',
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          indicaciones: 'Mantener tronco erguido.',
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          cantidadSeries: 4,
          repeticionesPrescritas: 10,
          segundosPrescritos: null,
          descansoSegundos: 30,
          cargaPrescritaKg: 20,
          cargaPrescritaTexto: 'Carga objetivo: 20 kg',
          percepcion: null,
          semaforo: {
            color: null,
            texto: 'Pendiente',
            explicacion: 'El semáforo se calcula al finalizar el entrenamiento.',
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
            {
              ordinal: 3,
              estado: 'PENDIENTE',
              cumplioObjetivo: null,
              cargaKg: null,
              motivoOmision: null,
            },
            {
              ordinal: 4,
              estado: 'PENDIENTE',
              cumplioObjetivo: null,
              cargaKg: null,
              motivoOmision: null,
            },
          ],
        },
        {
          id: 'ej-ses-2',
          ejercicioCatalogoId: 'ej-2',
          orden: 2,
          bloque: 'E2',
          rirObjetivo: null,
          micropausaSegundos: 20,
          macropausaSegundos: 60,
          nombreEjercicio: 'Plancha Frontal',
          grupoMuscular: 'Core',
          modalidad: 'TIEMPO',
          admiteCarga: false,
          convencionCarga: null,
          indicaciones: 'Contracción abdominal sostenida.',
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          cantidadSeries: 3,
          repeticionesPrescritas: null,
          segundosPrescritos: 45,
          descansoSegundos: 20,
          cargaPrescritaKg: null,
          cargaPrescritaTexto: 'Sin carga externa',
          percepcion: null,
          semaforo: {
            color: null,
            texto: 'Pendiente',
            explicacion: 'El semáforo se calcula al finalizar el entrenamiento.',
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
            {
              ordinal: 3,
              estado: 'PENDIENTE',
              cumplioObjetivo: null,
              cargaKg: null,
              motivoOmision: null,
            },
          ],
        },
      ],
    };

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method ?? 'GET').toUpperCase();

      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-alu-1' });
      }

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-alu-1',
            correo: 'alumno@gimnasio.local',
            rol: 'ALUMNO',
            estado: 'ACTIVA',
          },
          alumno: {
            id: 'alu-1',
            nombre: 'Pablo Alumno',
            correo: 'pablo@gimnasio.local',
          },
          csrfToken: 'csrf-alu-1',
        });
      }

      if (url.endsWith('/api/mis-planes')) {
        return respuestaJson(200, { planes: [planCircuitoPublicado] });
      }

      if (url.includes('/api/mis-planes/plan-circuito-pub-1')) {
        return respuestaJson(200, { plan: planCircuitoPublicado });
      }

      if (url.endsWith('/api/mis-sesiones/en-curso')) {
        return respuestaJson(200, { sesion: null });
      }

      if (url.endsWith('/api/mis-sesiones') && metodo === 'GET') {
        return respuestaJson(200, {
          items: [],
          pagina: 1,
          tamanoPagina: 20,
          totalItems: 0,
          totalPaginas: 0,
        });
      }

      if (url.endsWith('/api/mis-sesiones/iniciar') && metodo === 'POST') {
        const body = JSON.parse(init?.body as string);
        expect(body.semana).toBe(2);
        return respuestaJson(201, {
          sesion: sesionServidor,
          retomada: false,
        });
      }

      if (url.includes('/api/mis-sesiones/ses-circuito-1/finalizar') && metodo === 'POST') {
        const finalizada = {
          ...sesionServidor,
          estado: 'FINALIZADA',
          revision: 2,
          cerradaEn: '2026-11-01T16:00:00.000Z',
          resumenSemaforo: { verdes: 2, amarillos: 0, rojos: 0 },
          ejercicios: [
            {
              ...(sesionServidor.ejercicios as Record<string, unknown>[])[0],
              percepcion: 'ADECUADA',
              semaforo: {
                color: 'VERDE',
                texto: 'Verde',
                explicacion:
                  'Todas las series cumplieron con lo prescrito y la percepción fue Adecuada.',
              },
            },
            {
              ...(sesionServidor.ejercicios as Record<string, unknown>[])[1],
              percepcion: 'FACIL',
              semaforo: {
                color: 'VERDE',
                texto: 'Verde',
                explicacion:
                  'Todas las series cumplieron con lo prescrito y la percepción fue Fácil.',
              },
            },
          ],
        };
        return respuestaJson(200, { sesion: finalizada });
      }

      return respuestaJson(404, { codigo: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada' });
    });

    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('alumno-home')).toBeInTheDocument();
    });

    // Ir a Mis Planes
    await user.click(screen.getByTestId('ir-mis-planes-button'));
    await waitFor(() => {
      expect(screen.getByTestId('alumno-vista-completa-plan')).toBeInTheDocument();
    });

    // Verificar que el selector de semana está visible
    expect(screen.getByTestId('semana-selector-container')).toBeInTheDocument();
    expect(screen.getByTestId('btn-semana-1')).toBeInTheDocument();
    expect(screen.getByTestId('btn-semana-2')).toBeInTheDocument();

    // Seleccionar Semana 2
    await user.click(screen.getByTestId('btn-semana-2'));

    // Iniciar entrenamiento para Día 1 en Semana 2
    await user.click(screen.getByTestId('iniciar-entrenamiento-dia-1'));

    // Esperar a que se abra la sección de entrenamiento
    await waitFor(() => {
      expect(screen.getByTestId('alumno-entrenamiento-section')).toBeInTheDocument();
    });

    // Verificar banner informativo de circuito
    expect(screen.getByTestId('circuito-info-banner')).toBeInTheDocument();
    expect(screen.getByTestId('circuito-info-banner')).toHaveTextContent(
      /Modalidad Circuito por Bloques/i,
    );
    expect(screen.getByTestId('circuito-info-banner')).toHaveTextContent(
      /son indicaciones informativas/i,
    );

    // Verificar checklist de la vuelta inicial y tildar serie como realizada
    expect(screen.getByTestId('checklist-vuelta-E1-1')).toHaveTextContent(/Checklist vuelta: 0\/1 completados/i);
    const btnRealizada11 = screen.getByTestId('btn-serie-realizada-1-1');
    expect(btnRealizada11).toHaveTextContent(/Tildar realizada/i);

    // Tildar serie 1 del ejercicio 1
    await user.click(btnRealizada11);
    expect(btnRealizada11).toHaveTextContent(/Realizada/i);
    expect(screen.getByTestId('checklist-vuelta-E1-1')).toHaveTextContent(/Vuelta completada/i);

    // Probar desmarcar serie del checklist y volver a tildar
    await user.click(screen.getByTestId('btn-serie-desmarcar-1-1'));
    expect(screen.getByTestId('estado-serie-1-1')).toHaveTextContent('PENDIENTE');
    expect(screen.getByTestId('checklist-vuelta-E1-1')).toHaveTextContent(/Checklist vuelta: 0\/1 completados/i);

    // Registrar serie realizada para Ejercicio 1 (Sentadilla)
    await user.click(screen.getByTestId('btn-serie-realizada-1-1'));
    await user.click(screen.getByTestId('btn-serie-realizada-1-2'));
    await user.click(screen.getByTestId('btn-serie-realizada-1-3'));
    await user.click(screen.getByTestId('btn-serie-realizada-1-4'));

    // Asignar percepción ADECUADA a Ejercicio 1
    await user.click(screen.getByTestId('btn-percepcion-1-ADECUADA'));

    // Registrar serie realizada para Ejercicio 2 (Plancha)
    await user.click(screen.getByTestId('btn-serie-realizada-2-1'));
    await user.click(screen.getByTestId('btn-serie-realizada-2-2'));
    await user.click(screen.getByTestId('btn-serie-realizada-2-3'));

    // Asignar percepción FACIL a Ejercicio 2
    await user.click(screen.getByTestId('btn-percepcion-2-FACIL'));

    // Finalizar sesión de entrenamiento
    await user.click(screen.getByTestId('finalizar-sesion-btn'));

    // Verificar resultado del semáforo
    await waitFor(() => {
      expect(screen.getByTestId('sesion-resumen-final')).toBeInTheDocument();
    });
    expect(screen.getByTestId('sesion-conteo-semaforo')).toHaveTextContent(/Verde: 2/i);
  });

  it('permite cambiar modalidad a CIRCUITO_SEMANAL, oculta inputs individuales, preserva cambios si falla el guardado y bloquea revertir', async () => {
    const alumno = {
      id: 'alu-1',
      nombre: 'Pablo Alumno',
      correo: 'pablo@gimnasio.local',
      estado: 'ACTIVA' as const,
      creadoEn: '2026-06-01T10:00:00.000Z',
    };

    const catalogoEjercicios = [
      {
        id: 'ej-1',
        nombre: 'Sentadilla con barra',
        grupoMuscular: 'Piernas',
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        indicaciones: 'Pies al ancho de hombros.',
        activo: true,
        creadoEn: '2026-06-01T10:00:00.000Z',
      },
    ];

    let planServidor: Record<string, unknown> = {
      id: 'plan-legado-1',
      alumnoId: 'alu-1',
      autorId: 'prof-1',
      autorNombre: 'Profesor Carlos',
      estado: 'BORRADOR',
      modalidad: 'INDIVIDUAL',
      nombre: 'Plan Legado',
      objetivoEntrenamiento: 'Objetivo tradicional',
      preparacionFisica: 'Calentamiento general',
      fechaInicio: '2026-11-01',
      fechaFin: null,
      semanas: 2,
      condicionVigencia: null,
      revision: 1,
      cantidadDias: 1,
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
              nombreEjercicio: 'Sentadilla con barra',
              grupoMuscular: 'Piernas',
              modalidad: 'REPETICIONES',
              admiteCarga: true,
              convencionCarga: 'TOTAL',
              indicaciones: 'Pies al ancho de hombros.',
              videoId: null,
              videoUrlEmbed: null,
              videoUrlExterna: null,
              ejercicioActivoEnCatalogo: true,
              bloque: null,
              cantidadSeries: 3,
              repeticionesPrescritas: 10,
              segundosPrescritos: null,
              descansoSegundos: 60,
              cargaKg: 50,
            },
          ],
        },
      ],
      configuracionEstructuras: undefined,
    };

    let simularFalloGuardado = false;

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method ?? 'GET').toUpperCase();

      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-prof-1' });
      }

      if (url.endsWith('/api/auth/me')) {
        return respuestaJson(200, {
          cuenta: {
            id: 'cta-prof-1',
            correo: 'profesor@gimnasio.local',
            rol: 'PROFESOR',
            estado: 'ACTIVA',
          },
          profesor: {
            id: 'prof-1',
            nombre: 'Profesor Carlos',
            correo: 'profesor@gimnasio.local',
          },
          csrfToken: 'csrf-prof-1',
        });
      }

      if (url.endsWith('/api/alumnos') && metodo === 'GET') {
        return respuestaJson(200, { alumnos: [alumno] });
      }

      if (url.includes('/api/ejercicios') && metodo === 'GET') {
        return respuestaJson(200, {
          ejercicios: catalogoEjercicios,
          gruposMusculares: ['Piernas'],
        });
      }

      if (url.endsWith('/api/alumnos/alu-1/planes') && metodo === 'GET') {
        return respuestaJson(200, {
          planes: [planServidor],
          fechaActualArgentina: '2026-11-01',
        });
      }

      if (url.includes('/api/planes/plan-legado-1') && metodo === 'GET') {
        return respuestaJson(200, { plan: planServidor });
      }

      if (url.includes('/api/planes/plan-legado-1') && metodo === 'PUT') {
        if (simularFalloGuardado) {
          return respuestaJson(500, {
            codigo: 'ERROR_SERVIDOR',
            mensaje: 'Fallo de red simulado al guardar',
          });
        }

        const payload = JSON.parse(init?.body as string);
        planServidor = {
          ...planServidor,
          ...payload,
          revision: (planServidor.revision as number) + 1,
        };
        return respuestaJson(200, { plan: planServidor });
      }

      return respuestaJson(404, { codigo: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada' });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    const user = userEvent.setup();

    // Iniciar desde Mis Alumnos
    await waitFor(() => {
      expect(screen.getByTestId('profesor-home')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('ver-planes-alumno-alu-1'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-planes-alumno-section')).toBeInTheDocument();
    });

    // Abrir borrador
    await user.click(screen.getByTestId('abrir-plan-plan-legado-1'));

    await waitFor(() => {
      expect(screen.getByTestId('editor-borrador-plan')).toBeInTheDocument();
    });

    // 1. Verificar estado inicial en INDIVIDUAL
    expect(screen.getByTestId('select-plan-modalidad')).toHaveValue('INDIVIDUAL');
    expect(screen.getByTestId('input-series-1-1')).toHaveValue('3');
    expect(screen.getByTestId('input-reps-1-1')).toHaveValue('10');
    expect(screen.getByTestId('input-descanso-1-1')).toHaveValue('60');
    expect(screen.getByTestId('input-carga-1-1')).toHaveValue('50');
    expect(screen.queryByTestId('matriz-prescripcion-semanal')).not.toBeInTheDocument();

    // 2. Cambiar a CIRCUITO_SEMANAL
    await user.selectOptions(screen.getByTestId('select-plan-modalidad'), 'CIRCUITO_SEMANAL');

    // Los inputs de series, reps y descanso deben desaparecer
    expect(screen.queryByTestId('input-series-1-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('input-reps-1-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('input-descanso-1-1')).not.toBeInTheDocument();

    // Aparecen la matriz semanal y el selector de semana
    expect(screen.getByTestId('matriz-prescripcion-semanal')).toBeInTheDocument();
    expect(screen.getByTestId('selector-semana-vista-previa')).toBeInTheDocument();
    expect(screen.getByTestId('select-bloque-ocurrencia-1-1')).toHaveValue('E1');

    // Inicialmente no hay prescripción configurada para E1
    expect(screen.getByTestId('prescripcion-pendiente-1-1')).toHaveTextContent(
      /Pendiente de configurar/i,
    );

    // 3. Configurar E1 en la matriz semanal
    await user.type(screen.getByTestId('input-vueltas-E1-1'), '4');
    await user.type(screen.getByTestId('input-reps-E1-1'), '12');
    await user.type(screen.getByTestId('input-rir-E1-1'), '2');
    await user.type(screen.getByTestId('input-micropausa-E1'), '30');

    // La fila de la planilla refleja inmediatamente la prescripción heredada
    expect(screen.getByTestId('prescripcion-heredada-1-1')).toHaveTextContent(
      /4 vueltas × 12 reps \(RIR 2\)/i,
    );

    // Modificar carga objetivo a 55 kg
    await user.clear(screen.getByTestId('input-carga-1-1'));
    await user.type(screen.getByTestId('input-carga-1-1'), '55');

    // 4. Probar que si falla el guardado, se conservan los cambios locales y no se muestra "Guardado"
    simularFalloGuardado = true;
    await user.click(screen.getByTestId('guardar-borrador-button'));

    await waitFor(() => {
      expect(screen.getByTestId('planes-profesor-feedback')).toHaveTextContent(
        /Fallo de red simulado al guardar/i,
      );
    });

    expect(screen.queryByText(/Borrador guardado correctamente/i)).not.toBeInTheDocument();

    // Los cambios locales deben permanecer intactos
    expect(screen.getByTestId('input-carga-1-1')).toHaveValue('55');
    expect(screen.getByTestId('input-vueltas-E1-1')).toHaveValue('4');
    expect(screen.getByTestId('select-plan-modalidad')).toHaveValue('CIRCUITO_SEMANAL');

    // 5. Guardado exitoso
    simularFalloGuardado = false;
    await user.click(screen.getByTestId('guardar-borrador-button'));

    await waitFor(() => {
      expect(screen.getByTestId('planes-profesor-feedback')).toHaveTextContent(
        /Borrador guardado correctamente \(revisión #2\)/i,
      );
    });

    // 6. Verificar que la opción de revertir a INDIVIDUAL está deshabilitada
    const opcionIndividual = screen.getByRole('option', {
      name: /Series individuales/i,
    }) as HTMLOptionElement;
    expect(opcionIndividual.disabled).toBe(true);
  });
});
