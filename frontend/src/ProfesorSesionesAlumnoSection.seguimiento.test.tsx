import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProfesorSesionesAlumnoSection } from './components/ProfesorSesionesAlumnoSection';
import { AlumnoPropioDto } from './services/api';

function respuestaJson(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const alumnoMock: AlumnoPropioDto = {
  id: 'alu-1',
  cuentaId: 'cta-alu-1',
  nombre: 'Pablo Alumno',
  correo: 'pablo@gimnasio.local',
  estado: 'ACTIVA',
  profesorResponsableId: 'prof-1',
};

describe('ProfesorSesionesAlumnoSection — Seguimiento por plan, semana, Wellness y semáforo', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra progreso 4 de 4 en Semana 1, filtra sesiones por día, abre detalle con Wellness + DIFICIL/NO_COMPLETADO destacados + calentamiento separado, y conserva filtros al volver', async () => {
    const planV2 = {
      id: 'plan-v2',
      seriePlanId: 'plan-v1',
      versionNumero: 2,
      esVersionVigente: true,
      esVersionAnterior: false,
      reemplazadoPorPlanId: null,
      alumnoId: 'alu-1',
      autorId: 'prof-1',
      autorNombre: 'Profesor Carlos',
      estado: 'PUBLICADO',
      modalidad: 'CIRCUITO_SEMANAL',
      nombre: 'Plan Fuerza 4 Días',
      objetivoEntrenamiento: 'Fuerza',
      preparacionFisica: null,
      fechaInicio: '2026-06-01',
      fechaFin: '2026-06-14',
      semanas: 2,
      condicionVigencia: 'VIGENTE',
      revision: 2,
      cantidadDias: 4,
      publicadoEn: '2026-06-01T10:00:00.000Z',
    };

    const sesionResumenD1 = {
      id: 'ses-d1',
      alumnoId: 'alu-1',
      planId: 'plan-v2',
      versionPlan: 2,
      nombrePlan: 'Plan Fuerza 4 Días',
      diaPlanId: 'd1',
      ordenDia: 1,
      nombreDia: 'Día 1',
      modalidad: 'CIRCUITO_SEMANAL',
      semanaSeleccionada: 1,
      estado: 'FINALIZADA',
      revision: 2,
      cantidadEjercicios: 2,
      seriesRealizadas: 0,
      seriesOmitidas: 0,
      seriesPendientes: 0,
      resumenSemaforo: { verdes: 0, amarillos: 1, rojos: 1 },
      motivoCancelacion: null,
      wellness: {
        fatiga: 2,
        fatigaTexto: 'Algo cansado',
        calidadSueno: 3,
        calidadSuenoTexto: 'Normal',
        dolorMuscular: 2,
        dolorMuscularTexto: 'Aumento de dolor',
        nivelEstres: 3,
        nivelEstresTexto: 'Normal',
        estadoAnimico: 4,
        estadoAnimicoTexto: 'Buen humor',
        puntajeTotal: 14,
        promedio: 2.8,
        nivelAlerta: 'AMARILLO',
        registradaEn: '2026-06-10T10:00:00.000Z',
      },
      iniciadaEn: '2026-06-10T10:00:00.000Z',
      actualizadaEn: '2026-06-10T10:45:00.000Z',
      cerradaEn: '2026-06-10T10:45:00.000Z',
    };

    const sesionResumenD2EnCurso = {
      ...sesionResumenD1,
      id: 'ses-d2-curso',
      diaPlanId: 'd2',
      ordenDia: 2,
      nombreDia: 'Día 2',
      estado: 'EN_CURSO',
      wellness: null,
      cerradaEn: null,
      resumenSemaforo: { verdes: 0, amarillos: 0, rojos: 0 },
    };

    const sesionDetalleD1 = {
      ...sesionResumenD1,
      calentamiento: [
        {
          id: 'cal-1',
          ocurrenciaPlanId: 'oc-cal-1',
          ejercicioId: 'ej-cal',
          orden: 1,
          nombreEjercicio: 'Movilidad cadera',
          grupoMuscular: 'Movilidad',
          indicaciones: null,
          modalidad: 'TIEMPO',
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          cantidadSeries: 2,
          repeticionesPrescritas: null,
          segundosPrescritos: 30,
          notaCalentamiento: 'Suave',
        },
      ],
      ejercicios: [
        {
          id: 'ej-s-1',
          ocurrenciaPlanId: 'oc-1',
          ejercicioId: 'ej-1',
          orden: 1,
          bloque: 'E1',
          nombreEjercicio: 'Sentadilla',
          grupoMuscular: 'Piernas',
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'TOTAL',
          indicaciones: null,
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          cantidadSeries: 3,
          repeticionesPrescritas: 10,
          segundosPrescritos: null,
          descansoSegundos: 30,
          rirObjetivo: 2,
          micropausaSegundos: 30,
          macropausaSegundos: 90,
          cargaPrescritaKg: 60,
          cargaPrescritaTexto: '60 kg',
          percepcion: 'DIFICIL',
          semaforo: {
            color: 'AMARILLO',
            texto: 'Amarillo',
            explicacion: 'Percibido como difícil.',
            motivosPorSerie: [],
          },
          series: [],
        },
        {
          id: 'ej-s-2',
          ocurrenciaPlanId: 'oc-2',
          ejercicioId: 'ej-2',
          orden: 2,
          bloque: 'E2',
          nombreEjercicio: 'Estocadas',
          grupoMuscular: 'Piernas',
          modalidad: 'REPETICIONES',
          admiteCarga: true,
          convencionCarga: 'POR_MANCUERNA',
          indicaciones: null,
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          cantidadSeries: 3,
          repeticionesPrescritas: 10,
          segundosPrescritos: null,
          descansoSegundos: 30,
          rirObjetivo: 2,
          micropausaSegundos: 30,
          macropausaSegundos: 90,
          cargaPrescritaKg: 14,
          cargaPrescritaTexto: '14 kg',
          percepcion: 'NO_COMPLETADO',
          semaforo: {
            color: 'ROJO',
            texto: 'Rojo',
            explicacion: 'Ejercicio no completado.',
            motivosPorSerie: [],
          },
          series: [],
        },
      ],
    };

    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/api/alumnos/alu-1/planes')) {
        return respuestaJson(200, { planes: [planV2], fechaActualArgentina: '2026-06-10' });
      }
      if (url.includes('/api/alumnos/alu-1/planes/plan-v2/seguimiento')) {
        return respuestaJson(200, {
          alumnoId: 'alu-1',
          planId: 'plan-v2',
          nombrePlan: 'Plan Fuerza 4 Días',
          versionPlan: 2,
          modalidad: 'CIRCUITO_SEMANAL',
          semanasPlan: 2,
          semana: 1,
          diasTotales: 4,
          diasRealizados: 4,
          dias: [
            {
              diaPlanId: 'd1',
              orden: 1,
              etiqueta: 'Día 1',
              estado: 'REALIZADO',
              sesionEnCursoId: null,
              ultimaSesionFinalizadaId: 'ses-d1',
              ultimaSesionFinalizadaEn: '2026-06-10T10:45:00.000Z',
              cantidadFinalizadas: 2,
            },
            {
              diaPlanId: 'd2',
              orden: 2,
              etiqueta: 'Día 2',
              estado: 'EN_CURSO',
              sesionEnCursoId: 'ses-d2-curso',
              ultimaSesionFinalizadaId: 'ses-d2-ant',
              ultimaSesionFinalizadaEn: '2026-06-09T10:45:00.000Z',
              cantidadFinalizadas: 1,
            },
            {
              diaPlanId: 'd3',
              orden: 3,
              etiqueta: 'Día 3',
              estado: 'REALIZADO',
              sesionEnCursoId: null,
              ultimaSesionFinalizadaId: 'ses-d3',
              ultimaSesionFinalizadaEn: '2026-06-08T10:45:00.000Z',
              cantidadFinalizadas: 1,
            },
            {
              diaPlanId: 'd4',
              orden: 4,
              etiqueta: 'Día 4',
              estado: 'REALIZADO',
              sesionEnCursoId: null,
              ultimaSesionFinalizadaId: 'ses-d4',
              ultimaSesionFinalizadaEn: '2026-06-07T10:45:00.000Z',
              cantidadFinalizadas: 1,
            },
          ],
          sesiones: [sesionResumenD1, sesionResumenD2EnCurso],
        });
      }
      if (url.includes('/api/alumnos/alu-1/sesiones')) {
        return respuestaJson(200, {
          items: [sesionResumenD1, sesionResumenD2EnCurso],
          pagina: 1,
          tamanoPagina: 20,
          totalItems: 2,
          totalPaginas: 1,
        });
      }
      if (url.endsWith('/api/sesiones/ses-d1')) {
        return respuestaJson(200, { sesion: sesionDetalleD1 });
      }
      if (url.endsWith('/api/sesiones/ses-d2-curso')) {
        return respuestaJson(200, {
          sesion: { ...sesionResumenD2EnCurso, calentamiento: [], ejercicios: [] },
        });
      }
      return respuestaJson(404, { mensaje: `No mockeado: ${url}` });
    });

    vi.stubGlobal('fetch', fetchMock);
    const onModificarPlan = vi.fn();
    const user = userEvent.setup();

    render(
      <ProfesorSesionesAlumnoSection
        alumno={alumnoMock}
        planInicialId="plan-v2"
        etiquetaVolver="Volver al plan"
        onVolverAlumnos={vi.fn()}
        onModificarPlan={onModificarPlan}
        onSesionExpirada={vi.fn()}
      />,
    );

    // 1. Progreso 4 de 4 y tabla de días
    await waitFor(() => {
      expect(screen.getByTestId('profesor-progreso-semana')).toHaveTextContent(
        /Semana 1: 4 de 4 días realizados/i,
      );
    });
    expect(screen.getByTestId('profesor-seguimiento-dia-1')).toHaveTextContent(/✓ Realizado/i);
    expect(screen.getByTestId('profesor-seguimiento-dia-2')).toHaveTextContent(/● En curso/i);
    expect(screen.getByTestId('profesor-seguimiento-dia-2')).toHaveTextContent(/1 previa\(s\)/i);

    // 2. Filtrar sesiones por Día 1 -> solo aparece ses-d1
    await user.click(screen.getByTestId('profesor-ver-sesiones-dia-1'));
    expect(screen.getByTestId('profesor-sesion-item-ses-d1')).toBeInTheDocument();
    expect(screen.queryByTestId('profesor-sesion-item-ses-d2-curso')).not.toBeInTheDocument();

    // 3. Abrir "Ver encuestas y resultados" de ses-d1 -> muestra Wellness, calentamiento separado y DIFICIL/NO_COMPLETADO destacados
    await user.click(screen.getByTestId('profesor-ver-sesion-ses-d1'));
    await waitFor(() => {
      expect(screen.getByTestId('profesor-sesion-detalle')).toBeInTheDocument();
    });
    expect(screen.getByTestId('profesor-sesion-wellness')).toBeInTheDocument();
    expect(screen.getByTestId('profesor-sesion-calentamiento')).toHaveTextContent(
      /Movilidad cadera/i,
    );
    expect(screen.getByTestId('profesor-sesion-bloque-E1')).toBeInTheDocument();
    expect(screen.getByTestId('profesor-sesion-bloque-E2')).toBeInTheDocument();
    expect(screen.getByTestId('profesor-destacar-ejercicio-1')).toHaveTextContent(/difícil/i);
    expect(screen.getByTestId('profesor-destacar-ejercicio-2')).toHaveTextContent(/No completado/i);

    // 4. Volver al listado conserva el filtro de Día 1 activo
    await user.click(screen.getByTestId('profesor-volver-listado-sesiones-btn'));
    expect(screen.getByTestId('profesor-limpiar-filtro-dia-btn')).toBeInTheDocument();
    expect(screen.queryByTestId('profesor-sesion-item-ses-d2-curso')).not.toBeInTheDocument();

    // 5. Limpiar filtro y abrir sesión en curso sin Wellness -> muestra "Sin registro" y aviso de sesión en curso sin semáforo definitivo
    await user.click(screen.getByTestId('profesor-limpiar-filtro-dia-btn'));
    await user.click(screen.getByTestId('profesor-ver-sesion-ses-d2-curso'));
    await waitFor(() => {
      expect(screen.getByTestId('profesor-sesion-wellness-sin-registro')).toHaveTextContent(
        /Sin registro/i,
      );
    });
    expect(screen.getByTestId('profesor-sesion-en-curso-aviso')).toHaveTextContent(
      /no cuenta con un semáforo de rendimiento definitivo/i,
    );

    // 6. Botón "Modificar plan" dispara el flujo versionado existente sin modificar automáticamente
    await user.click(screen.getByTestId('seguimiento-modificar-plan-btn'));
    expect(onModificarPlan).toHaveBeenCalledWith('plan-v2');
  });
});
