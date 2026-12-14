import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlumnoEntrenamientoSection } from './components/AlumnoEntrenamientoSection';
import { ProfesorSesionesAlumnoSection } from './components/ProfesorSesionesAlumnoSection';
import { ProfesorSeguimientoAlumnoSection } from './components/ProfesorSeguimientoAlumnoSection';
import {
  AlumnoPropioDto,
  apiIdentidad,
  VistaAlumnoProfesor,
  VistaDetalleSesionDto,
} from './services/api';

describe('Funcionalidad Encuesta de Bienestar (Wellness) — McLean et al. (2010)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const sesionSinWellness: VistaDetalleSesionDto = {
    id: 'sesion-test-1',
    alumnoId: 'alumno-1',
    planId: 'plan-1',
    versionPlan: 1,
    nombrePlan: 'Plan Hipertrofia',
    diaPlanId: 'dia-1',
    ordenDia: 1,
    nombreDia: 'Día 1 - Torso',
    modalidad: 'INDIVIDUAL',
    semanaSeleccionada: null,
    estado: 'EN_CURSO',
    revision: 1,
    cantidadEjercicios: 1,
    seriesRealizadas: 0,
    seriesOmitidas: 0,
    seriesPendientes: 2,
    resumenSemaforo: { verdes: 0, amarillos: 0, rojos: 0 },
    motivoCancelacion: null,
    wellness: null,
    iniciadaEn: '2026-11-02T10:00:00.000Z',
    actualizadaEn: '2026-11-02T10:00:00.000Z',
    cerradaEn: null,
    ejercicios: [
      {
        id: 'ej-ses-1',
        ocurrenciaPlanId: 'oc-1',
        ejercicioId: 'ej-1',
        orden: 1,
        nombreEjercicio: 'Press Plano',
        grupoMuscular: 'Pecho',
        indicaciones: null,
        modalidad: 'REPETICIONES',
        admiteCarga: true,
        convencionCarga: 'TOTAL',
        videoId: null,
        videoUrlEmbed: null,
        videoUrlExterna: null,
        cantidadSeries: 2,
        repeticionesPrescritas: 10,
        segundosPrescritos: null,
        descansoSegundos: 90,
        cargaPrescritaKg: 50,
        cargaPrescritaTexto: '50 kg',
        percepcion: null,
        semaforo: {
          color: null,
          texto: 'Pendiente',
          explicacion: 'Pendiente',
          motivosPorSerie: [],
        },
        series: [
          {
            ordinal: 1,
            estado: 'PENDIENTE',
            cumplioObjetivo: null,
            cargaKg: null,
            cargaTexto: null,
            motivoOmision: null,
          },
          {
            ordinal: 2,
            estado: 'PENDIENTE',
            cumplioObjetivo: null,
            cargaKg: null,
            cargaTexto: null,
            motivoOmision: null,
          },
        ],
      },
    ],
  };

  const sesionConWellness: VistaDetalleSesionDto = {
    ...sesionSinWellness,
    revision: 2,
    wellness: {
      fatiga: 4,
      fatigaTexto: 'Baja',
      calidadSueno: 5,
      calidadSuenoTexto: 'Muy descansado',
      dolorMuscular: 4,
      dolorMuscularTexto: 'Bajo',
      nivelEstres: 4,
      nivelEstresTexto: 'Relajado',
      estadoAnimico: 5,
      estadoAnimicoTexto: 'Muy positivo',
      puntajeTotal: 22,
      promedio: 4.4,
      nivelAlerta: 'VERDE',
      registradaEn: '2026-11-02T10:05:00.000Z',
    },
  };

  it('permite al alumno completar y registrar la encuesta Wellness con las 5 dimensiones de McLean et al. (2010)', async () => {
    const user = userEvent.setup();
    const mockActualizarSesion = vi.fn();
    const mockVolver = vi.fn();
    const mockExpirada = vi.fn();

    vi.spyOn(apiIdentidad, 'registrarWellnessSesion').mockResolvedValueOnce({
      sesion: sesionConWellness,
    });

    render(
      <AlumnoEntrenamientoSection
        sesionInicial={sesionSinWellness}
        onActualizarSesion={mockActualizarSesion}
        onVolver={mockVolver}
        onSesionExpirada={mockExpirada}
      />,
    );

    // Debe mostrar la sección de formulario de la encuesta
    expect(screen.getByTestId('seccion-encuesta-wellness')).toBeInTheDocument();
    expect(screen.getByText(/Encuesta de Bienestar \(Wellness\)/i)).toBeInTheDocument();

    // El botón de confirmación está deshabilitado hasta responder las 5
    const btnConfirmar = screen.getByTestId('guardar-encuesta-wellness-btn');
    expect(btnConfirmar).toBeDisabled();

    // Seleccionar opciones para las 5 dimensiones
    await user.click(screen.getByTestId('wellness-opcion-fatiga-4')); // Baja
    await user.click(screen.getByTestId('wellness-opcion-calidadSueno-5')); // Muy descansado
    await user.click(screen.getByTestId('wellness-opcion-dolorMuscular-4')); // Bajo
    await user.click(screen.getByTestId('wellness-opcion-nivelEstres-4')); // Relajado
    await user.click(screen.getByTestId('wellness-opcion-estadoAnimico-5')); // Muy positivo

    // Se calcula el promedio en tiempo real
    expect(screen.getByTestId('wellness-preview-promedio')).toHaveTextContent(/4.40 \/ 5.00/);
    expect(btnConfirmar).toBeEnabled();

    // Enviar encuesta
    await user.click(btnConfirmar);

    expect(apiIdentidad.registrarWellnessSesion).toHaveBeenCalledWith('sesion-test-1', {
      revisionEsperada: 1,
      fatiga: 4,
      calidadSueno: 5,
      dolorMuscular: 4,
      nivelEstres: 4,
      estadoAnimico: 5,
    });

    // Cambia al resumen de bienestar
    await waitFor(() => {
      expect(screen.getByTestId('resumen-wellness-card')).toBeInTheDocument();
    });
    expect(screen.getByText(/Promedio: 4.40 \/ 5.00/i)).toBeInTheDocument();
  });

  it('permite al profesor auditar la encuesta Wellness en el historial de sesiones y en el detalle', async () => {
    const user = userEvent.setup();
    const alumnoPropio: AlumnoPropioDto = {
      id: 'alumno-1',
      cuentaId: 'cuenta-1',
      nombre: 'Carlos Alumno',
      correo: 'carlos@gym.com',
      estado: 'ACTIVA',
      profesorResponsableId: 'prof-1',
    };

    vi.spyOn(apiIdentidad, 'listarSesionesAlumnoProfesor').mockResolvedValueOnce({
      items: [
        {
          id: 'sesion-test-1',
          alumnoId: 'alumno-1',
          planId: 'plan-1',
          versionPlan: 1,
          nombrePlan: 'Plan Hipertrofia',
          diaPlanId: 'dia-1',
          ordenDia: 1,
          nombreDia: 'Día 1 - Torso',
          modalidad: 'INDIVIDUAL',
          semanaSeleccionada: null,
          estado: 'FINALIZADA',
          revision: 2,
          cantidadEjercicios: 1,
          seriesRealizadas: 2,
          seriesOmitidas: 0,
          seriesPendientes: 0,
          resumenSemaforo: { verdes: 1, amarillos: 0, rojos: 0 },
          motivoCancelacion: null,
          wellness: {
            fatiga: 5,
            fatigaTexto: 'Muy baja',
            calidadSueno: 5,
            calidadSuenoTexto: 'Muy descansado',
            dolorMuscular: 4,
            dolorMuscularTexto: 'Bajo',
            nivelEstres: 4,
            nivelEstresTexto: 'Relajado',
            estadoAnimico: 4,
            estadoAnimicoTexto: 'Bien en general',
            puntajeTotal: 22,
            promedio: 4.4,
            nivelAlerta: 'VERDE',
            registradaEn: '2026-11-02T10:00:00.000Z',
          },
          iniciadaEn: '2026-11-02T10:00:00.000Z',
          actualizadaEn: '2026-11-02T11:00:00.000Z',
          cerradaEn: '2026-11-02T11:00:00.000Z',
        },
      ],
      pagina: 1,
      tamanoPagina: 20,
      totalItems: 1,
      totalPaginas: 1,
    });

    vi.spyOn(apiIdentidad, 'obtenerSesionProfesor').mockResolvedValueOnce({
      ...sesionConWellness,
      estado: 'FINALIZADA',
    });

    render(
      <ProfesorSesionesAlumnoSection
        alumno={alumnoPropio}
        onVolverAlumnos={vi.fn()}
        onSesionExpirada={vi.fn()}
      />,
    );

    // Muestra el indicador de wellness en la lista
    await waitFor(() => {
      expect(screen.getByText(/Wellness: 4.40 \(VERDE\)/i)).toBeInTheDocument();
    });

    // Consultar resultado
    await user.click(screen.getByTestId('profesor-ver-sesion-sesion-test-1'));

    // Verifica que en el detalle se muestra la tarjeta de monitoreo Wellness
    await waitFor(() => {
      expect(screen.getByTestId('profesor-sesion-wellness')).toBeInTheDocument();
    });
    expect(screen.getByText(/Monitoreo Wellness del Alumno/i)).toBeInTheDocument();
  });

  it('permite al profesor visualizar el historial consolidado de Wellness en la pestaña de seguimiento', async () => {
    const user = userEvent.setup();
    const alumno: VistaAlumnoProfesor = {
      id: 'alumno-1',
      cuentaId: 'cuenta-1',
      nombre: 'Carlos Alumno',
      correo: 'carlos@gym.com',
      estado: 'ACTIVA',
      profesorResponsableId: 'prof-1',
    };

    vi.spyOn(apiIdentidad, 'listarSesionesAlumnoProfesor').mockResolvedValueOnce({
      items: [
        {
          id: 'sesion-test-1',
          alumnoId: 'alumno-1',
          planId: 'plan-1',
          versionPlan: 1,
          nombrePlan: 'Plan Hipertrofia',
          diaPlanId: 'dia-1',
          ordenDia: 1,
          nombreDia: 'Día 1 - Torso',
          modalidad: 'INDIVIDUAL',
          semanaSeleccionada: null,
          estado: 'FINALIZADA',
          revision: 2,
          cantidadEjercicios: 1,
          seriesRealizadas: 2,
          seriesOmitidas: 0,
          seriesPendientes: 0,
          resumenSemaforo: { verdes: 1, amarillos: 0, rojos: 0 },
          motivoCancelacion: null,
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
            promedio: 4.0,
            nivelAlerta: 'VERDE',
            registradaEn: '2026-11-02T10:00:00.000Z',
          },
          iniciadaEn: '2026-11-02T10:00:00.000Z',
          actualizadaEn: '2026-11-02T11:00:00.000Z',
          cerradaEn: '2026-11-02T11:00:00.000Z',
        },
      ],
      pagina: 1,
      tamanoPagina: 20,
      totalItems: 1,
      totalPaginas: 1,
    });

    render(<ProfesorSeguimientoAlumnoSection alumno={alumno} onVolver={vi.fn()} />);

    // Click en la subpestaña Bienestar / Wellness
    await user.click(screen.getByTestId('tab-profesor-wellness'));

    await waitFor(() => {
      expect(screen.getByTestId('profesor-seguimiento-wellness-section')).toBeInTheDocument();
    });

    expect(screen.getByText(/Promedio histórico de bienestar/i)).toBeInTheDocument();
    expect(screen.getByText(/4.00 \/ 5.00/i)).toBeInTheDocument();
    expect(screen.getByTestId('tabla-wellness-profesor')).toBeInTheDocument();
    expect(screen.getByTestId('fila-wellness-sesion-test-1')).toBeInTheDocument();
  });
});
