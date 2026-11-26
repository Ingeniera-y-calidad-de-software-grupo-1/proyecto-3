import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlumnoEntrenamientoSection } from './components/AlumnoEntrenamientoSection';
import { apiIdentidad, VistaDetalleSesionDto, VistaEjercicioEnSesionDto } from './services/api';

function crearEjercicioMock(
  overrides: Partial<VistaEjercicioEnSesionDto> & {
    id: string;
    ocurrenciaPlanId: string;
    ejercicioId: string;
    orden: number;
    nombreEjercicio: string;
  },
): VistaEjercicioEnSesionDto {
  const cantidadSeries = overrides.cantidadSeries ?? 3;
  return {
    bloque: 'E1',
    rirObjetivo: 2,
    micropausaSegundos: 120,
    macropausaSegundos: 240,
    grupoMuscular: 'Espalda',
    indicaciones: 'Controlar el movimiento',
    modalidad: 'REPETICIONES',
    admiteCarga: true,
    convencionCarga: 'TOTAL',
    videoId: null,
    videoUrlEmbed: null,
    videoUrlExterna: null,
    cantidadSeries,
    repeticionesPrescritas: 8,
    segundosPrescritos: null,
    descansoSegundos: 120,
    cargaPrescritaKg: null,
    cargaPrescritaTexto: 'Sin carga objetivo',
    percepcion: null,
    semaforo: {
      color: null,
      texto: 'Pendiente',
      explicacion: 'El semáforo se calcula al finalizar el entrenamiento.',
      motivosPorSerie: [],
    },
    series: Array.from({ length: cantidadSeries }, (_, i) => ({
      ordinal: i + 1,
      estado: 'PENDIENTE' as const,
      cumplioObjetivo: null,
      cargaKg: null,
      cargaTexto: null,
      motivoOmision: null,
    })),
    ...overrides,
  };
}

describe('AlumnoEntrenamientoSection — Rutina sin repetición por vueltas (Wellness + ejercicios una vez + valoración final)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const sesionSeisEjerciciosTresVueltas: VistaDetalleSesionDto = {
    id: 'ses-circuito-6ej',
    alumnoId: 'alu-1',
    planId: 'plan-1',
    versionPlan: 1,
    nombrePlan: 'Plan Circuito Semanal',
    diaPlanId: 'dia-1',
    ordenDia: 1,
    nombreDia: 'Día 1 - Tren Superior',
    modalidad: 'CIRCUITO_SEMANAL',
    semanaSeleccionada: 1,
    estado: 'EN_CURSO',
    revision: 1,
    cantidadEjercicios: 6,
    seriesRealizadas: 0,
    seriesOmitidas: 0,
    seriesPendientes: 18,
    resumenSemaforo: { verdes: 0, amarillos: 0, rojos: 0 },
    motivoCancelacion: null,
    wellness: null,
    iniciadaEn: '2026-11-25T10:00:00.000Z',
    actualizadaEn: '2026-11-25T10:00:00.000Z',
    cerradaEn: null,
    ejercicios: [
      crearEjercicioMock({
        id: 'ej-1',
        ocurrenciaPlanId: 'oc-1',
        ejercicioId: 'cat-jalon',
        orden: 1,
        bloque: 'E1',
        nombreEjercicio: 'Jalón al pecho',
        videoId: 'abc12345678',
        videoUrlEmbed: 'https://www.youtube.com/embed/abc12345678',
        videoUrlExterna: 'https://www.youtube.com/watch?v=abc12345678',
      }),
      crearEjercicioMock({
        id: 'ej-2',
        ocurrenciaPlanId: 'oc-2',
        ejercicioId: 'cat-remo',
        orden: 2,
        bloque: 'E1',
        nombreEjercicio: 'Remo con barra',
      }),
      crearEjercicioMock({
        id: 'ej-3',
        ocurrenciaPlanId: 'oc-3',
        ejercicioId: 'cat-polea',
        orden: 3,
        bloque: 'E1',
        nombreEjercicio: 'Remo polea baja',
      }),
      // Mismo ejercicioId del catálogo ('cat-jalon') incorporado intencionalmente en E2
      crearEjercicioMock({
        id: 'ej-4',
        ocurrenciaPlanId: 'oc-4',
        ejercicioId: 'cat-jalon',
        orden: 4,
        bloque: 'E2',
        nombreEjercicio: 'Jalón al pecho',
      }),
      crearEjercicioMock({
        id: 'ej-5',
        ocurrenciaPlanId: 'oc-5',
        ejercicioId: 'cat-press',
        orden: 5,
        bloque: 'E2',
        grupoMuscular: 'Pecho',
        nombreEjercicio: 'Press inclinado',
      }),
      crearEjercicioMock({
        id: 'ej-6',
        ocurrenciaPlanId: 'oc-6',
        ejercicioId: 'cat-plancha',
        orden: 6,
        bloque: 'E2',
        grupoMuscular: 'Core',
        modalidad: 'TIEMPO',
        admiteCarga: false,
        convencionCarga: null,
        rirObjetivo: null,
        repeticionesPrescritas: null,
        segundosPrescritos: 45,
        nombreEjercicio: 'Plancha frontal',
      }),
    ],
  };

  it('un día con 6 ocurrencias (incluyendo 2 del mismo ejercicioId) y 3 vueltas muestra exactamente 6 ejercicios en la rutina (no 18), sin encabezados de vueltas ni controles por serie, y conserva Wellness + valoración + finalización', async () => {
    const user = userEvent.setup();
    const onActualizarSesion = vi.fn();

    const sesionConWellness: VistaDetalleSesionDto = {
      ...sesionSeisEjerciciosTresVueltas,
      wellness: {
        fatiga: 4,
        fatigaTexto: 'Baja',
        calidadSueno: 4,
        calidadSuenoTexto: 'Bien',
        dolorMuscular: 4,
        dolorMuscularTexto: 'Bajo',
        nivelEstres: 4,
        nivelEstresTexto: 'Relajado',
        estadoAnimico: 4,
        estadoAnimicoTexto: 'Bien en general',
        puntajeTotal: 20,
        promedio: 4,
        nivelAlerta: 'VERDE',
        registradaEn: '2026-11-25T10:02:00.000Z',
      },
    };

    const sesionGuardada: VistaDetalleSesionDto = {
      ...sesionConWellness,
      revision: 2,
      ejercicios: sesionConWellness.ejercicios.map((ej, idx) => ({
        ...ej,
        percepcion: idx === 0 ? 'FACIL' : idx === 1 ? 'DIFICIL' : idx === 5 ? 'NO_COMPLETADO' : 'ADECUADA',
      })),
    };

    const sesionFinalizada: VistaDetalleSesionDto = {
      ...sesionGuardada,
      estado: 'FINALIZADA',
      revision: 3,
      cerradaEn: '2026-11-25T10:40:00.000Z',
      resumenSemaforo: { verdes: 4, amarillos: 1, rojos: 1 },
      ejercicios: sesionGuardada.ejercicios.map((ej) => ({
        ...ej,
        semaforo:
          ej.percepcion === 'NO_COMPLETADO'
            ? {
                color: 'ROJO',
                texto: 'Rojo',
                explicacion: 'Autovaloración del alumno: no logró completarlo o no lo realizó.',
                motivosPorSerie: [],
              }
            : ej.percepcion === 'DIFICIL'
              ? {
                  color: 'AMARILLO',
                  texto: 'Amarillo',
                  explicacion: 'Autovaloración del alumno: le costó, pero lo completó (Difícil).',
                  motivosPorSerie: [],
                }
              : {
                  color: 'VERDE',
                  texto: 'Verde',
                  explicacion: 'Autovaloración del alumno: lo completó bien, sin problemas.',
                  motivosPorSerie: [],
                },
      })),
    };

    vi.spyOn(apiIdentidad, 'registrarWellnessSesion').mockResolvedValueOnce({
      sesion: sesionConWellness,
    });
    vi.spyOn(apiIdentidad, 'guardarAvanceSesion').mockResolvedValueOnce(sesionGuardada);
    vi.spyOn(apiIdentidad, 'finalizarSesion').mockResolvedValueOnce(sesionFinalizada);

    const { rerender } = render(
      <AlumnoEntrenamientoSection
        sesionInicial={sesionSeisEjerciciosTresVueltas}
        onActualizarSesion={onActualizarSesion}
        onVolver={vi.fn()}
        onSesionExpirada={vi.fn()}
      />,
    );

    // Exactamente 6 tarjetas de rutina (E1: 3 + E2: 3), NO 18
    const tarjetasRutina = screen.getAllByTestId(/^rutina-ejercicio-/);
    expect(tarjetasRutina).toHaveLength(6);

    // Ambas ocurrencias intencionales del mismo ejercicioId ('cat-jalon') aparecen por separado (#1 y #4)
    expect(screen.getByTestId('rutina-ejercicio-1')).toHaveTextContent(/#1 • Jalón al pecho/i);
    expect(screen.getByTestId('rutina-ejercicio-4')).toHaveTextContent(/#4 • Jalón al pecho/i);
    expect(screen.getByTestId('percepcion-container-ej-1')).toBeInTheDocument();
    expect(screen.getByTestId('percepcion-container-ej-4')).toBeInTheDocument();

    // Cero encabezados de vueltas, insignias de vuelta, tarjetas de micropausa entre vueltas o controles por serie
    expect(screen.queryByTestId('vuelta-E1-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('vuelta-E1-2')).not.toBeInTheDocument();
    expect(screen.queryByTestId('micropausa-E1-vuelta-1')).not.toBeInTheDocument();
    expect(screen.queryByText(/Vuelta #1/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/3 vuelta\(s\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tildar realizada/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Checklist vuelta/i)).not.toBeInTheDocument();

    // Pausas compactas en la cabecera de cada estructura + video
    expect(screen.getByTestId('sesion-bloque-card-E1')).toHaveTextContent(/Micropausa: 120 seg/i);
    expect(screen.getByTestId('sesion-bloque-card-E1')).toHaveTextContent(
      /Macropausa al finalizar bloque: 240 seg/i,
    );
    expect(screen.getByRole('button', { name: /Ver video/i })).toBeInTheDocument();

    // Completar Wellness
    await user.click(screen.getByTestId('wellness-opcion-fatiga-4'));
    await user.click(screen.getByTestId('wellness-opcion-calidadSueno-4'));
    await user.click(screen.getByTestId('wellness-opcion-dolorMuscular-4'));
    await user.click(screen.getByTestId('wellness-opcion-nivelEstres-4'));
    await user.click(screen.getByTestId('wellness-opcion-estadoAnimico-4'));
    await user.click(screen.getByTestId('guardar-encuesta-wellness-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('resumen-wellness-card')).toBeInTheDocument();
    });

    // Valorar las 6 ocurrencias por separado
    await user.click(screen.getByTestId('btn-percepcion-1-FACIL'));
    await user.click(screen.getByTestId('btn-percepcion-2-DIFICIL'));
    await user.click(screen.getByTestId('btn-percepcion-3-ADECUADA'));
    await user.click(screen.getByTestId('btn-percepcion-4-ADECUADA'));
    await user.click(screen.getByTestId('btn-percepcion-5-ADECUADA'));
    await user.click(screen.getByTestId('btn-percepcion-6-NO_COMPLETADO'));

    // Guardar y simular retoma/recarga -> sigue sin vueltas y conserva valoraciones
    await user.click(screen.getByTestId('guardar-avance-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('sesion-guardado-exito')).toBeInTheDocument();
    });

    rerender(
      <AlumnoEntrenamientoSection
        sesionInicial={sesionGuardada}
        retomadaInicial
        onActualizarSesion={onActualizarSesion}
        onVolver={vi.fn()}
        onSesionExpirada={vi.fn()}
      />,
    );
    expect(screen.getAllByTestId(/^rutina-ejercicio-/)).toHaveLength(6);
    expect(screen.queryByText(/Vuelta #1/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('btn-percepcion-1-FACIL')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('btn-percepcion-6-NO_COMPLETADO')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Finalizar y comprobar semáforo
    await user.click(screen.getByTestId('finalizar-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('sesion-resumen-final')).toBeInTheDocument();
    });
    expect(screen.getByTestId('semaforo-badge-ej-1')).toHaveTextContent(/Semáforo: Verde/i);
    expect(screen.getByTestId('semaforo-badge-ej-2')).toHaveTextContent(/Semáforo: Amarillo/i);
    expect(screen.getByTestId('semaforo-badge-ej-6')).toHaveTextContent(/Semáforo: Rojo/i);
  });

  it('en plan individual al retomar: no muestra series ni vueltas ni controles por serie', () => {
    const sesionIndividual: VistaDetalleSesionDto = {
      ...sesionSeisEjerciciosTresVueltas,
      modalidad: 'INDIVIDUAL',
      semanaSeleccionada: null,
      cantidadEjercicios: 1,
      ejercicios: [sesionSeisEjerciciosTresVueltas.ejercicios[0]],
    };

    render(
      <AlumnoEntrenamientoSection
        sesionInicial={sesionIndividual}
        retomadaInicial
        onActualizarSesion={vi.fn()}
        onVolver={vi.fn()}
        onSesionExpirada={vi.fn()}
      />,
    );

    expect(screen.queryByText(/3 series/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Vuelta #1/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tildar realizada/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('btn-percepcion-1-FACIL')).toBeEnabled();
    expect(screen.getByTestId('btn-percepcion-1-NO_COMPLETADO')).toBeEnabled();
  });

  it('muestra error útil junto al botón Finalizar si falta valoración o falla el backend, conserva las respuestas y permite finalizar directo sin pulsar Guardar avance', async () => {
    const user = userEvent.setup();
    const sesionUnEj: VistaDetalleSesionDto = {
      ...sesionSeisEjerciciosTresVueltas,
      cantidadEjercicios: 2,
      ejercicios: [
        sesionSeisEjerciciosTresVueltas.ejercicios[0],
        sesionSeisEjerciciosTresVueltas.ejercicios[1],
      ],
      wellness: {
        fatiga: 4,
        fatigaTexto: 'Baja',
        calidadSueno: 4,
        calidadSuenoTexto: 'Bien',
        dolorMuscular: 4,
        dolorMuscularTexto: 'Bajo',
        nivelEstres: 4,
        nivelEstresTexto: 'Relajado',
        estadoAnimico: 4,
        estadoAnimicoTexto: 'Bien en general',
        puntajeTotal: 20,
        promedio: 4,
        nivelAlerta: 'VERDE',
        registradaEn: '2026-11-25T10:02:00.000Z',
      },
    };

    const sesionFinalizada: VistaDetalleSesionDto = {
      ...sesionUnEj,
      estado: 'FINALIZADA',
      revision: 2,
      cerradaEn: '2026-11-25T10:30:00.000Z',
      resumenSemaforo: { verdes: 1, amarillos: 0, rojos: 1 },
      ejercicios: [
        {
          ...sesionUnEj.ejercicios[0],
          percepcion: 'FACIL',
          semaforo: {
            color: 'VERDE',
            texto: 'Verde',
            explicacion: 'Autovaloración del alumno: lo completó bien, sin problemas (Fácil).',
            motivosPorSerie: [],
          },
        },
        {
          ...sesionUnEj.ejercicios[1],
          percepcion: 'NO_COMPLETADO',
          semaforo: {
            color: 'ROJO',
            texto: 'Rojo',
            explicacion: 'Autovaloración del alumno: no logró completarlo o no lo realizó.',
            motivosPorSerie: [],
          },
        },
      ],
    };

    const spyGuardar = vi.spyOn(apiIdentidad, 'guardarAvanceSesion');
    const spyFinalizar = vi
      .spyOn(apiIdentidad, 'finalizarSesion')
      .mockRejectedValueOnce(new Error('No se pudo finalizar por conflicto temporal.'))
      .mockResolvedValueOnce(sesionFinalizada);

    render(
      <AlumnoEntrenamientoSection
        sesionInicial={sesionUnEj}
        onActualizarSesion={vi.fn()}
        onVolver={vi.fn()}
        onSesionExpirada={vi.fn()}
      />,
    );

    // Solo responde el #1 e intenta finalizar -> error visible junto al botón identificando el #2
    await user.click(screen.getByTestId('btn-percepcion-1-FACIL'));
    await user.click(screen.getByTestId('finalizar-sesion-btn'));
    expect(screen.getByTestId('sesion-error-acciones')).toHaveTextContent(/#2 Remo con barra/i);
    expect(screen.getByTestId('btn-percepcion-1-FACIL')).toHaveAttribute('aria-pressed', 'true');

    // Completa el #2 e intenta finalizar directo (sin Guardar avance) -> primer intento falla, conserva respuestas
    await user.click(screen.getByTestId('btn-percepcion-2-NO_COMPLETADO'));
    await user.click(screen.getByTestId('finalizar-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('sesion-error-acciones')).toHaveTextContent(
        /conflicto temporal/i,
      );
    });
    expect(screen.getByTestId('btn-percepcion-1-FACIL')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('btn-percepcion-2-NO_COMPLETADO')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Reintentar finalizar directo -> éxito sin haber pulsado Guardar avance
    await user.click(screen.getByTestId('finalizar-sesion-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('sesion-resumen-final')).toBeInTheDocument();
    });
    expect(spyGuardar).not.toHaveBeenCalled();
    expect(spyFinalizar).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('semaforo-badge-ej-1')).toHaveTextContent(/Semáforo: Verde/i);
    expect(screen.getByTestId('semaforo-badge-ej-2')).toHaveTextContent(/Semáforo: Rojo/i);
  });
});
