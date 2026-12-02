import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AlumnoMisPlanesSection } from './components/AlumnoMisPlanesSection';
import { CuentaAutenticada, VistaDetallePlanDto, VistaDetalleSesionDto } from './services/api';

function respuestaJson(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const cuentaAlumno: CuentaAutenticada = {
  id: 'alu-cta-1',
  nombre: 'Pablo Alumno',
  correo: 'pablo@gimnasio.local',
  rol: 'ALUMNO',
  estado: 'ACTIVA',
};

function construirPlan3Dias(overrides: Partial<VistaDetallePlanDto> = {}): VistaDetallePlanDto {
  return {
    id: 'plan-3d-v2',
    seriePlanId: 'plan-3d',
    versionNumero: 2,
    planBaseId: 'plan-3d-v1',
    reemplazadoPorPlanId: null,
    reemplazadoEn: null,
    motivoActualizacion: 'Ajuste de ejercicios',
    esBorradorActualizacion: false,
    esVersionVigente: true,
    esVersionAnterior: false,
    alumnoId: 'alu-1',
    autorId: 'prof-1',
    autorNombre: 'Profesor Carlos',
    estado: 'PUBLICADO',
    modalidad: 'CIRCUITO_SEMANAL',
    nombre: 'Plan Fuerza 3 Días',
    objetivoEntrenamiento: 'Fuerza general',
    preparacionFisica: 'Movilidad general',
    fechaInicio: '2026-06-01',
    fechaFin: '2026-06-28',
    semanas: 4,
    condicionVigencia: 'VIGENTE',
    revision: 2,
    cantidadDias: 3,
    publicadoEn: '2026-06-01T10:00:00.000Z',
    configuracionEstructuras: [
      {
        estructura: 'E1',
        micropausaSegundos: 30,
        macropausaSegundos: 90,
        semanas: [
          { semana: 1, vueltas: 3, repeticiones: 10, segundos: null, rirObjetivo: 2 },
          { semana: 2, vueltas: 3, repeticiones: 8, segundos: null, rirObjetivo: 2 },
          { semana: 3, vueltas: 4, repeticiones: 8, segundos: null, rirObjetivo: 1 },
          { semana: 4, vueltas: 4, repeticiones: 6, segundos: null, rirObjetivo: 1 },
        ],
      },
    ],
    dias: [
      {
        id: 'dia-real-1',
        orden: 1,
        etiqueta: 'Día 1',
        calentamiento: [
          {
            id: 'cal-1',
            ejercicioId: 'ej-cal-1',
            orden: 1,
            nombreEjercicio: 'Movilidad torácica',
            grupoMuscular: 'Movilidad',
            modalidad: 'TIEMPO',
            indicaciones: null,
            videoId: null,
            videoUrlEmbed: null,
            videoUrlExterna: null,
            ejercicioActivoEnCatalogo: true,
            cantidadSeries: 2,
            repeticionesPrescritas: null,
            segundosPrescritos: 30,
            notaCalentamiento: 'Lento',
          },
        ],
        ocurrencias: [
          {
            id: 'oc-d1-1',
            ejercicioId: 'ej-1',
            orden: 1,
            bloque: 'E1',
            nombreEjercicio: 'Sentadilla con barra',
            grupoMuscular: 'Piernas',
            modalidad: 'REPETICIONES',
            admiteCarga: true,
            convencionCarga: 'TOTAL',
            indicaciones: null,
            videoId: null,
            videoUrlEmbed: null,
            videoUrlExterna: null,
            ejercicioActivoEnCatalogo: true,
            cantidadSeries: null,
            repeticionesPrescritas: null,
            segundosPrescritos: null,
            descansoSegundos: null,
            cargaKg: 60,
          },
        ],
      },
      {
        id: 'dia-real-2',
        orden: 2,
        etiqueta: 'Día 2',
        calentamiento: [],
        ocurrencias: [
          {
            id: 'oc-d2-1',
            ejercicioId: 'ej-2',
            orden: 1,
            bloque: 'E1',
            nombreEjercicio: 'Remo con mancuerna',
            grupoMuscular: 'Espalda',
            modalidad: 'REPETICIONES',
            admiteCarga: true,
            convencionCarga: 'POR_MANCUERNA',
            indicaciones: null,
            videoId: null,
            videoUrlEmbed: null,
            videoUrlExterna: null,
            ejercicioActivoEnCatalogo: true,
            cantidadSeries: null,
            repeticionesPrescritas: null,
            segundosPrescritos: null,
            descansoSegundos: null,
            cargaKg: 20,
          },
        ],
      },
      {
        id: 'dia-real-3',
        orden: 3,
        etiqueta: 'Día 3',
        calentamiento: [],
        ocurrencias: [
          {
            id: 'oc-d3-1',
            ejercicioId: 'ej-3',
            orden: 1,
            bloque: 'E1',
            nombreEjercicio: 'Press militar',
            grupoMuscular: 'Hombros',
            modalidad: 'REPETICIONES',
            admiteCarga: true,
            convencionCarga: 'TOTAL',
            indicaciones: null,
            videoId: null,
            videoUrlEmbed: null,
            videoUrlExterna: null,
            ejercicioActivoEnCatalogo: true,
            cantidadSeries: null,
            repeticionesPrescritas: null,
            segundosPrescritos: null,
            descansoSegundos: null,
            cargaKg: 35,
          },
        ],
      },
    ],
    ...overrides,
  };
}

function construirSesionDesdeDia(
  plan: VistaDetallePlanDto,
  diaId: string,
  semana: number,
  estado: 'EN_CURSO' | 'FINALIZADA' = 'EN_CURSO',
): VistaDetalleSesionDto {
  const dia = plan.dias.find((d) => d.id === diaId)!;
  return {
    id: `ses-${dia.orden}-s${semana}`,
    alumnoId: 'alu-1',
    planId: plan.id,
    versionPlan: plan.versionNumero ?? 1,
    nombrePlan: plan.nombre ?? 'Plan',
    diaPlanId: dia.id,
    ordenDia: dia.orden,
    nombreDia: dia.etiqueta,
    modalidad: 'CIRCUITO_SEMANAL',
    semanaSeleccionada: semana,
    estado,
    revision: estado === 'FINALIZADA' ? 2 : 1,
    cantidadEjercicios: dia.ocurrencias.length,
    seriesRealizadas: 0,
    seriesOmitidas: 0,
    seriesPendientes: 0,
    resumenSemaforo:
      estado === 'FINALIZADA'
        ? { verdes: dia.ocurrencias.length, amarillos: 0, rojos: 0 }
        : { verdes: 0, amarillos: 0, rojos: 0 },
    motivoCancelacion: null,
    wellness: {
      fatiga: 4,
      fatigaTexto: 'Fresco',
      calidadSueno: 4,
      calidadSuenoTexto: 'Bueno',
      dolorMuscular: 4,
      dolorMuscularTexto: 'Bien',
      nivelEstres: 4,
      nivelEstresTexto: 'Relajado',
      estadoAnimico: 4,
      estadoAnimicoTexto: 'Buen humor',
      puntajeTotal: 20,
      promedio: 4,
      nivelAlerta: 'VERDE',
      registradaEn: '2026-06-10T10:00:00.000Z',
    },
    iniciadaEn: '2026-06-10T10:00:00.000Z',
    actualizadaEn: '2026-06-10T10:05:00.000Z',
    cerradaEn: estado === 'FINALIZADA' ? '2026-06-10T10:30:00.000Z' : null,
    calentamiento: [],
    ejercicios: dia.ocurrencias.map((oc) => ({
      id: `ej-ses-${oc.id}`,
      ocurrenciaPlanId: oc.id,
      ejercicioId: oc.ejercicioId,
      orden: oc.orden,
      bloque: oc.bloque ?? 'E1',
      nombreEjercicio: oc.nombreEjercicio,
      grupoMuscular: oc.grupoMuscular,
      modalidad: oc.modalidad,
      admiteCarga: oc.admiteCarga,
      convencionCarga: oc.convencionCarga,
      indicaciones: oc.indicaciones,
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
      cargaPrescritaKg: oc.cargaKg,
      cargaPrescritaTexto: oc.cargaKg ? `${oc.cargaKg} kg` : 'Sin carga',
      percepcion: estado === 'FINALIZADA' ? 'ADECUADA' : null,
      semaforo:
        estado === 'FINALIZADA'
          ? {
              color: 'VERDE',
              texto: 'Verde',
              explicacion: 'Rendimiento adecuado',
              motivosPorSerie: [],
            }
          : {
              color: null,
              texto: 'Pendiente',
              explicacion: '',
              motivosPorSerie: [],
            },
      series: [],
    })),
  };
}

describe('AlumnoMisPlanesSection — Selector compacto de días de entrenamiento', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('muestra todos los días reales (3 días, calentamiento separado), inicia Día 2 con su ID real, actualiza estado a Realizado al volver, cambia a Semana 3 e inicia Día 3, y ofrece acceso a todas las sesiones', async () => {
    const plan = construirPlan3Dias();
    let sesionEnCursoActual: VistaDetalleSesionDto | null = null;
    const sesionesGuardadas: VistaDetalleSesionDto[] = [];
    const iniciosRegistrados: Array<{ planId: string; diaPlanId: string; semana?: number }> = [];

    const construirEstadoDiasRespuesta = (planId: string, semana: number | null) => {
      const sesionesFiltradas = sesionesGuardadas.filter(
        (s) => s.planId === planId && s.semanaSeleccionada === semana,
      );
      return {
        planId,
        versionPlan: plan.versionNumero ?? 2,
        semana,
        dias: plan.dias.map((d) => {
          const delDia = sesionesFiltradas.filter((s) => s.diaPlanId === d.id);
          const enCurso = delDia.find((s) => s.estado === 'EN_CURSO') ?? null;
          const finalizadas = delDia.filter((s) => s.estado === 'FINALIZADA');
          return {
            diaPlanId: d.id,
            orden: d.orden,
            etiqueta: d.etiqueta,
            estado: enCurso ? 'EN_CURSO' : finalizadas.length > 0 ? 'REALIZADO' : 'SIN_REALIZAR',
            sesionEnCursoId: enCurso ? enCurso.id : null,
            ultimaSesionFinalizadaId: finalizadas[0] ? finalizadas[0].id : null,
            ultimaSesionFinalizadaEn: finalizadas[0] ? finalizadas[0].cerradaEn : null,
            cantidadFinalizadas: finalizadas.length,
          };
        }),
        sesiones: sesionesFiltradas,
      };
    };

    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      const metodo = (init?.method ?? 'GET').toUpperCase();

      if (url.endsWith('/api/auth/csrf')) {
        return respuestaJson(200, { csrfToken: 'csrf-sel' });
      }
      if (url.endsWith('/api/mis-planes') && metodo === 'GET') {
        return respuestaJson(200, { planes: [plan], fechaActualArgentina: '2026-06-10' });
      }
      if (url.endsWith(`/api/mis-planes/${plan.id}`) && metodo === 'GET') {
        return respuestaJson(200, { plan });
      }
      if (url.includes('/api/mis-sesiones/estado-plan/') && metodo === 'GET') {
        const parsed = new URL(url, 'http://localhost');
        const sem = parsed.searchParams.get('semana');
        return respuestaJson(
          200,
          construirEstadoDiasRespuesta(plan.id, sem ? Number(sem) : null),
        );
      }
      if (url.endsWith('/api/mis-sesiones/en-curso') && metodo === 'GET') {
        return respuestaJson(200, { sesion: sesionEnCursoActual });
      }
      if (url.includes('/api/mis-sesiones?') && metodo === 'GET') {
        return respuestaJson(200, {
          items: sesionesGuardadas,
          pagina: 1,
          tamanoPagina: 10,
          totalItems: sesionesGuardadas.length,
          totalPaginas: 1,
        });
      }
      if (url.endsWith('/api/mis-sesiones/iniciar') && metodo === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        iniciosRegistrados.push(body);
        sesionEnCursoActual = construirSesionDesdeDia(plan, body.diaPlanId, body.semana ?? 1);
        sesionesGuardadas.unshift(sesionEnCursoActual);
        return respuestaJson(201, { sesion: sesionEnCursoActual, retomada: false });
      }
      if (url.includes('/finalizar') && metodo === 'POST') {
        const finalizada = construirSesionDesdeDia(
          plan,
          sesionEnCursoActual!.diaPlanId,
          sesionEnCursoActual!.semanaSeleccionada ?? 1,
          'FINALIZADA',
        );
        const idx = sesionesGuardadas.findIndex((s) => s.id === sesionEnCursoActual!.id);
        if (idx >= 0) sesionesGuardadas[idx] = finalizada;
        sesionEnCursoActual = null;
        return respuestaJson(200, { sesion: finalizada });
      }
      return respuestaJson(404, { mensaje: `No mockeado: ${metodo} ${url}` });
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(
      <AlumnoMisPlanesSection cuentaAlumno={cuentaAlumno} onSesionExpirada={vi.fn()} />,
    );

    // 1. Verificar selector de los 3 días, estado inicial "Sin realizar" y sesiones cerca del selector
    await waitFor(() => {
      expect(screen.getByTestId('estado-dia-1')).toHaveTextContent(/Sin realizar/i);
    });
    expect(screen.getByText('Elegí qué día vas a entrenar')).toBeInTheDocument();
    expect(screen.getByTestId('selector-dias-subtitulo')).toHaveTextContent(
      /El entrenamiento usará la prescripción de la Semana 1 seleccionada/i,
    );
    expect(screen.getByTestId('selector-dia-calentamiento-1')).toHaveTextContent(
      /\+ 1 de calentamiento/i,
    );
    expect(screen.queryByTestId('selector-dia-fila-4')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('alumno-historial-sesiones-card')).toHaveLength(1);
    expect(screen.getByTestId('ver-todas-mis-sesiones-btn')).toBeInTheDocument();
    expect(iniciosRegistrados).toHaveLength(0);

    // 2. Iniciar Día 2 -> envía dia-real-2 y muestra sus ejercicios (Remo con mancuerna)
    await user.click(screen.getByTestId('iniciar-entrenamiento-dia-2'));
    await waitFor(() => {
      expect(screen.getByTestId('alumno-entrenamiento-section')).toBeInTheDocument();
    });
    expect(iniciosRegistrados[0]).toEqual({
      planId: 'plan-3d-v2',
      diaPlanId: 'dia-real-2',
      semana: 1,
    });
    expect(screen.getByTestId('rutina-ejercicio-1')).toHaveTextContent(/Remo con mancuerna/i);

    // 3. Finalizar Día 2 y pulsar "Volver a elegir día" -> Día 2 ahora aparece "✓ Realizado" con "Ver último resultado" y "Volver a entrenar"
    await user.click(screen.getByTestId('btn-percepcion-1-ADECUADA'));
    await user.click(screen.getByTestId('finalizar-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('volver-a-elegir-dia-btn')).toBeInTheDocument();
    });
    await user.click(screen.getByTestId('volver-a-elegir-dia-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('estado-dia-2')).toHaveTextContent(/✓ Realizado/i);
    });
    expect(screen.getByTestId('ver-ultimo-resultado-dia-2')).toBeInTheDocument();
    expect(screen.getByTestId('iniciar-entrenamiento-dia-2')).toHaveTextContent(
      /Volver a entrenar/i,
    );
    expect(screen.getByTestId('estado-dia-1')).toHaveTextContent(/Sin realizar/i);
    expect(screen.getByTestId('alumno-sesiones-list')).toHaveTextContent(/Día 2/i);

    // 4. Seleccionar Semana 3 -> Día 2 en Semana 3 figura "Sin realizar" -> iniciar Día 3
    await user.click(screen.getByTestId('btn-semana-3'));
    await waitFor(() => {
      expect(screen.getByTestId('estado-dia-2')).toHaveTextContent(/Sin realizar/i);
    });
    expect(screen.getByTestId('selector-dias-subtitulo')).toHaveTextContent(
      /El entrenamiento usará la prescripción de la Semana 3 seleccionada/i,
    );

    await user.click(screen.getByTestId('iniciar-entrenamiento-dia-3'));
    await waitFor(() => {
      expect(screen.getByTestId('alumno-entrenamiento-section')).toBeInTheDocument();
    });
    expect(iniciosRegistrados[1]).toEqual({
      planId: 'plan-3d-v2',
      diaPlanId: 'dia-real-3',
      semana: 3,
    });
    expect(screen.getByTestId('rutina-ejercicio-1')).toHaveTextContent(/Press militar/i);

    // 5. Finalizar Día 3 y volver -> conserva Semana 3, marca Día 3 realizado y permite ver todas las sesiones (Semana 1 + Semana 3)
    await user.click(screen.getByTestId('btn-percepcion-1-ADECUADA'));
    await user.click(screen.getByTestId('finalizar-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('volver-a-elegir-dia-btn')).toBeInTheDocument();
    });
    await user.click(screen.getByTestId('volver-a-elegir-dia-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('estado-dia-3')).toHaveTextContent(/✓ Realizado/i);
    });
    await user.click(screen.getByTestId('ver-todas-mis-sesiones-btn'));
    expect(screen.getByTestId('alumno-sesiones-list')).toHaveTextContent(/Día 2/i);
    expect(screen.getByTestId('alumno-sesiones-list')).toHaveTextContent(/Día 3/i);
  });

  it('con sesión abierta permite retomar el día en curso y bloquea iniciar otros días; en versión anterior o plan no vigente solo permite consultar', async () => {
    const planVigente = construirPlan3Dias();
    const planVersionAnterior = construirPlan3Dias({
      id: 'plan-3d-v1',
      versionNumero: 1,
      esVersionVigente: false,
      esVersionAnterior: true,
      reemplazadoPorPlanId: 'plan-3d-v2',
      nombre: 'Plan Fuerza 3 Días (v1)',
    });
    const sesionAbierta = construirSesionDesdeDia(planVigente, 'dia-real-2', 2, 'EN_CURSO');

    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/api/mis-planes')) {
        return respuestaJson(200, {
          planes: [planVigente, planVersionAnterior],
          fechaActualArgentina: '2026-06-10',
        });
      }
      if (url.endsWith(`/api/mis-planes/${planVigente.id}`)) {
        return respuestaJson(200, { plan: planVigente });
      }
      if (url.endsWith(`/api/mis-planes/${planVersionAnterior.id}`)) {
        return respuestaJson(200, { plan: planVersionAnterior });
      }
      if (url.endsWith('/api/mis-sesiones/en-curso')) {
        return respuestaJson(200, { sesion: sesionAbierta });
      }
      if (url.includes('/api/mis-sesiones/estado-plan/')) {
        const esV1 = url.includes(planVersionAnterior.id);
        const parsed = new URL(url, 'http://localhost');
        const sem = Number(parsed.searchParams.get('semana') ?? '1');
        return respuestaJson(200, {
          planId: esV1 ? planVersionAnterior.id : planVigente.id,
          versionPlan: esV1 ? 1 : 2,
          semana: sem,
          dias: planVigente.dias.map((d) => ({
            diaPlanId: d.id,
            orden: d.orden,
            etiqueta: d.etiqueta,
            estado: !esV1 && sem === 2 && d.id === 'dia-real-2' ? 'EN_CURSO' : 'SIN_REALIZAR',
            sesionEnCursoId:
              !esV1 && sem === 2 && d.id === 'dia-real-2' ? sesionAbierta.id : null,
            ultimaSesionFinalizadaId: null,
            ultimaSesionFinalizadaEn: null,
            cantidadFinalizadas: 0,
          })),
          sesiones: !esV1 && sem === 2 ? [sesionAbierta] : [],
        });
      }
      if (url.includes('/api/mis-sesiones?')) {
        return respuestaJson(200, {
          items: [],
          pagina: 1,
          tamanoPagina: 10,
          totalItems: 0,
          totalPaginas: 0,
        });
      }
      return respuestaJson(404, { mensaje: `No mockeado: ${url}` });
    });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(
      <AlumnoMisPlanesSection cuentaAlumno={cuentaAlumno} onSesionExpirada={vi.fn()} />,
    );

    // En Semana 1, la sesión abierta pertenece a Semana 2 -> todos los días de Semana 1 quedan bloqueados
    await waitFor(() => {
      expect(screen.getByTestId('selector-dias-sesion-abierta-aviso')).toBeInTheDocument();
    });
    expect(screen.getByTestId('selector-dias-sesion-abierta-aviso')).toHaveTextContent(
      /Día 2 • Semana 2/i,
    );
    expect(screen.getByTestId('bloqueo-otra-sesion-dia-1')).toHaveTextContent(
      /Finalizá o cancelá la sesión abierta primero/i,
    );

    // Al cambiar a Semana 2: Día 2 muestra estado "● En curso" y "Retomar entrenamiento", Día 3 bloqueado
    await user.click(screen.getByTestId('btn-semana-2'));
    await waitFor(() => {
      expect(screen.getByTestId('retomar-dia-2')).toHaveTextContent('Retomar entrenamiento');
    });
    expect(screen.getByTestId('estado-dia-2')).toHaveTextContent(/● En curso/i);
    expect(screen.getByTestId('bloqueo-otra-sesion-dia-3')).toHaveTextContent(
      /Finalizá o cancelá la sesión abierta primero/i,
    );
    expect(screen.queryByTestId('iniciar-entrenamiento-dia-1')).not.toBeInTheDocument();

    // Abrir la versión anterior (v1): no ofrece botones de iniciar, pero conserva "Ver ejercicios"
    await user.click(screen.getByTestId(`alumno-ver-plan-${planVersionAnterior.id}`));
    await waitFor(() => {
      expect(screen.getByTestId('alumno-plan-version-anterior-aviso')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('iniciar-entrenamiento-dia-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('retomar-dia-2')).not.toBeInTheDocument();
    expect(screen.getByTestId('ver-ejercicios-dia-1')).toBeInTheDocument();
  });
});
