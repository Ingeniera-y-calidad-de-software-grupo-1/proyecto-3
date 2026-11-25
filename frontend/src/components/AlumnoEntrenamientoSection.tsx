import React, { useState, useEffect } from 'react';
import {
  apiIdentidad,
  ColorSemaforo,
  ConvencionCarga,
  DatosEntradaWellnessDto,
  EntradaEjercicioAvanceDto,
  ErrorApi,
  EstadoSerie,
  PercepcionEsfuerzo,
  VistaDetalleSesionDto,
} from '../services/api';
import { EncuestaWellnessFormulario, EncuestaWellnessResumen } from './EncuestaWellnessCard';

interface AlumnoEntrenamientoSectionProps {
  sesionInicial: VistaDetalleSesionDto;
  retomadaInicial?: boolean;
  onActualizarSesion: (sesion: VistaDetalleSesionDto) => void;
  onVolver: () => void;
  onSesionExpirada: (mensaje: string) => void;
}

interface SerieEditableLocal {
  ordinal: number;
  estado: EstadoSerie;
  cumplioObjetivo: boolean | null;
  cargaKgTexto: string;
  motivoOmisionTexto: string;
}

interface EjercicioEditableLocal {
  ejercicioEnSesionId: string;
  percepcion: PercepcionEsfuerzo | null;
  series: SerieEditableLocal[];
}

function construirEstadoEditableDesdeSesion(
  sesion: VistaDetalleSesionDto,
): Record<string, EjercicioEditableLocal> {
  const mapa: Record<string, EjercicioEditableLocal> = {};
  for (const ej of sesion.ejercicios) {
    mapa[ej.id] = {
      ejercicioEnSesionId: ej.id,
      percepcion: ej.percepcion,
      series: ej.series.map((s) => ({
        ordinal: s.ordinal,
        estado: s.estado,
        cumplioObjetivo: s.cumplioObjetivo,
        cargaKgTexto:
          s.cargaKg !== null && s.cargaKg !== undefined
            ? String(s.cargaKg)
            : ej.admiteCarga && ej.cargaPrescritaKg !== null
              ? String(ej.cargaPrescritaKg)
              : '',
        motivoOmisionTexto: s.motivoOmision ?? '',
      })),
    };
  }
  return mapa;
}

function formatearConvencionCarga(
  admiteCarga: boolean,
  convencion: ConvencionCarga | null,
): string {
  if (!admiteCarga) {
    return 'Sin carga externa';
  }
  switch (convencion) {
    case 'TOTAL':
      return 'Carga total';
    case 'POR_MANCUERNA':
      return 'Por mancuerna';
    case 'MAQUINA':
      return 'Selector en máquina';
    default:
      return 'Con carga';
  }
}

function formatearEstadoSesion(estado: VistaDetalleSesionDto['estado']): string {
  switch (estado) {
    case 'EN_CURSO':
      return 'En curso';
    case 'FINALIZADA':
      return 'Finalizada';
    case 'CANCELADA':
      return 'Cancelada';
  }
}

function formatearPercepcion(percepcion: PercepcionEsfuerzo | null): string {
  switch (percepcion) {
    case 'FACIL':
      return 'Fácil';
    case 'ADECUADA':
      return 'Adecuada';
    case 'DIFICIL':
      return 'Difícil';
    default:
      return 'Sin informar';
  }
}

function estilosBadgeSemaforo(color: ColorSemaforo | null): React.CSSProperties {
  if (color === 'VERDE') {
    return {
      backgroundColor: '#dcfce7',
      color: '#166534',
      border: '1px solid #86efac',
      fontWeight: 700,
    };
  }
  if (color === 'AMARILLO') {
    return {
      backgroundColor: '#fef9c3',
      color: '#854d0e',
      border: '1px solid #fde047',
      fontWeight: 700,
    };
  }
  if (color === 'ROJO') {
    return {
      backgroundColor: '#fee2e2',
      color: '#991b1b',
      border: '1px solid #fca5a5',
      fontWeight: 700,
    };
  }
  return {
    backgroundColor: '#f1f5f9',
    color: '#334155',
    border: '1px solid #cbd5e1',
    fontWeight: 600,
  };
}

function iconoSemaforo(color: ColorSemaforo | null): string {
  if (color === 'VERDE') return '🟢';
  if (color === 'AMARILLO') return '🟡';
  if (color === 'ROJO') return '🔴';
  return '⚪';
}

export const AlumnoEntrenamientoSection: React.FC<AlumnoEntrenamientoSectionProps> = ({
  sesionInicial,
  retomadaInicial = false,
  onActualizarSesion,
  onVolver,
  onSesionExpirada,
}) => {
  const [sesion, setSesion] = useState<VistaDetalleSesionDto>(sesionInicial);
  const [edicionPorEjercicio, setEdicionPorEjercicio] = useState<
    Record<string, EjercicioEditableLocal>
  >(() => construirEstadoEditableDesdeSesion(sesionInicial));
  const [hayCambiosSinGuardar, setHayCambiosSinGuardar] = useState(false);

  const [guardandoAvance, setGuardandoAvance] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [cancelando, setCancelando] = useState(false);

  const [mensajeExito, setMensajeExito] = useState<string | null>(
    retomadaInicial ? 'Se retomó tu sesión de entrenamiento que ya estaba en curso.' : null,
  );
  const [errorOperacion, setErrorOperacion] = useState<string | null>(null);

  // Modal de cancelación con motivo obligatorio (MCA-07.4)
  const [mostrarModalCancelar, setMostrarModalCancelar] = useState(false);
  const [motivoCancelacionTexto, setMotivoCancelacionTexto] = useState('');

  // Modal de advertencia al salir con cambios sin guardar (MCA-07.2)
  const [mostrarAvisoSalidaSinGuardar, setMostrarAvisoSalidaSinGuardar] = useState(false);

  // Reproductor de video bajo demanda por ejercicio en sesión
  const [videoAbiertoId, setVideoAbiertoId] = useState<string | null>(null);

  // Registro de encuesta Wellness
  const [registrandoWellness, setRegistrandoWellness] = useState(false);

  const manejarRegistrarWellness = async (datos: DatosEntradaWellnessDto) => {
    setRegistrandoWellness(true);
    setErrorOperacion(null);
    try {
      const respuesta = await apiIdentidad.registrarWellnessSesion(sesion.id, datos);
      setSesion(respuesta.sesion);
      onActualizarSesion(respuesta.sesion);
      setMensajeExito('Encuesta Wellness registrada correctamente. ¡Buen entrenamiento!');
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorOperacion(
        err instanceof Error ? err.message : 'Error al registrar encuesta Wellness.',
      );
    } finally {
      setRegistrandoWellness(false);
    }
  };

  useEffect(() => {
    setSesion(sesionInicial);
    setEdicionPorEjercicio(construirEstadoEditableDesdeSesion(sesionInicial));
    setHayCambiosSinGuardar(false);
  }, [sesionInicial]);

  useEffect(() => {
    if (!hayCambiosSinGuardar || sesion.estado !== 'EN_CURSO') {
      return undefined;
    }
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hayCambiosSinGuardar, sesion.estado]);

  const esEnCurso = sesion.estado === 'EN_CURSO';

  const marcarSerieRealizada = (
    ejercicioId: string,
    ordinal: number,
    admiteCarga: boolean,
    cargaPrescritaKg: number | null,
  ) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);

    setEdicionPorEjercicio((prev) => {
      const actual = prev[ejercicioId];
      if (!actual) return prev;
      return {
        ...prev,
        [ejercicioId]: {
          ...actual,
          series: actual.series.map((s) => {
            if (s.ordinal !== ordinal) return s;
            const cargaPorDefecto = admiteCarga
              ? s.cargaKgTexto.trim() !== ''
                ? s.cargaKgTexto
                : cargaPrescritaKg !== null
                  ? String(cargaPrescritaKg)
                  : ''
              : '0';
            return {
              ...s,
              estado: 'REALIZADA',
              cumplioObjetivo: s.cumplioObjetivo ?? true,
              cargaKgTexto: cargaPorDefecto,
              motivoOmisionTexto: '',
            };
          }),
        },
      };
    });
  };

  const marcarSerieOmitida = (ejercicioId: string, ordinal: number) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);

    setEdicionPorEjercicio((prev) => {
      const actual = prev[ejercicioId];
      if (!actual) return prev;
      const nuevasSeries = actual.series.map((s) =>
        s.ordinal === ordinal
          ? {
              ...s,
              estado: 'OMITIDA' as EstadoSerie,
              cumplioObjetivo: null,
              cargaKgTexto: '',
            }
          : s,
      );
      const quedaAlgunaRealizada = nuevasSeries.some((s) => s.estado === 'REALIZADA');
      return {
        ...prev,
        [ejercicioId]: {
          ...actual,
          percepcion: quedaAlgunaRealizada ? actual.percepcion : null,
          series: nuevasSeries,
        },
      };
    });
  };

  const desmarcarSerie = (ejercicioId: string, ordinal: number) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);

    setEdicionPorEjercicio((prev) => {
      const actual = prev[ejercicioId];
      if (!actual) return prev;
      const nuevasSeries = actual.series.map((s) =>
        s.ordinal === ordinal
          ? {
              ...s,
              estado: 'PENDIENTE' as EstadoSerie,
              cumplioObjetivo: null,
              cargaKgTexto: '',
              motivoOmisionTexto: '',
            }
          : s,
      );
      const quedaAlgunaRealizada = nuevasSeries.some((s) => s.estado === 'REALIZADA');
      return {
        ...prev,
        [ejercicioId]: {
          ...actual,
          percepcion: quedaAlgunaRealizada ? actual.percepcion : null,
          series: nuevasSeries,
        },
      };
    });
  };

  const cambiarCumplioObjetivoSerie = (ejercicioId: string, ordinal: number, cumplio: boolean) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);

    setEdicionPorEjercicio((prev) => {
      const actual = prev[ejercicioId];
      if (!actual) return prev;
      return {
        ...prev,
        [ejercicioId]: {
          ...actual,
          series: actual.series.map((s) =>
            s.ordinal === ordinal ? { ...s, cumplioObjetivo: cumplio } : s,
          ),
        },
      };
    });
  };

  const cambiarCargaSerieTexto = (ejercicioId: string, ordinal: number, nuevoTexto: string) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);

    setEdicionPorEjercicio((prev) => {
      const actual = prev[ejercicioId];
      if (!actual) return prev;
      return {
        ...prev,
        [ejercicioId]: {
          ...actual,
          series: actual.series.map((s) =>
            s.ordinal === ordinal ? { ...s, cargaKgTexto: nuevoTexto } : s,
          ),
        },
      };
    });
  };

  const cambiarMotivoOmisionSerie = (ejercicioId: string, ordinal: number, nuevoMotivo: string) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);

    setEdicionPorEjercicio((prev) => {
      const actual = prev[ejercicioId];
      if (!actual) return prev;
      return {
        ...prev,
        [ejercicioId]: {
          ...actual,
          series: actual.series.map((s) =>
            s.ordinal === ordinal ? { ...s, motivoOmisionTexto: nuevoMotivo } : s,
          ),
        },
      };
    });
  };

  const cambiarPercepcionEjercicio = (ejercicioId: string, nuevaPercepcion: PercepcionEsfuerzo) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);

    setEdicionPorEjercicio((prev) => {
      const actual = prev[ejercicioId];
      if (!actual) return prev;
      return {
        ...prev,
        [ejercicioId]: {
          ...actual,
          percepcion: nuevaPercepcion,
        },
      };
    });
  };

  const construirPayloadAvance = (): EntradaEjercicioAvanceDto[] => {
    return sesion.ejercicios.map((ej) => {
      const local = edicionPorEjercicio[ej.id];
      if (!local) {
        return {
          ejercicioEnSesionId: ej.id,
          percepcion: ej.percepcion,
          series: ej.series.map((s) => ({
            ordinal: s.ordinal,
            estado: s.estado,
            cumplioObjetivo: s.cumplioObjetivo,
            cargaKg: s.cargaKg,
            motivoOmision: s.motivoOmision,
          })),
        };
      }

      return {
        ejercicioEnSesionId: ej.id,
        percepcion: local.percepcion,
        series: local.series.map((s) => ({
          ordinal: s.ordinal,
          estado: s.estado,
          cumplioObjetivo: s.estado === 'REALIZADA' ? s.cumplioObjetivo : null,
          cargaKg:
            s.estado === 'REALIZADA'
              ? ej.admiteCarga
                ? s.cargaKgTexto.trim() === ''
                  ? null
                  : s.cargaKgTexto.trim()
                : 0
              : null,
          motivoOmision: s.estado === 'OMITIDA' ? s.motivoOmisionTexto : null,
        })),
      };
    });
  };

  const manejarGuardarAvance = async (): Promise<boolean> => {
    setGuardandoAvance(true);
    setErrorOperacion(null);
    setMensajeExito(null);

    try {
      const actualizada = await apiIdentidad.guardarAvanceSesion(sesion.id, {
        revisionEsperada: sesion.revision,
        ejercicios: construirPayloadAvance(),
      });
      setSesion(actualizada);
      setEdicionPorEjercicio(construirEstadoEditableDesdeSesion(actualizada));
      setHayCambiosSinGuardar(false);
      setMensajeExito('Avance de la sesión guardado correctamente.');
      onActualizarSesion(actualizada);
      return true;
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return false;
      }
      setErrorOperacion(
        err instanceof Error ? err.message : 'No se pudo guardar el avance de la sesión.',
      );
      return false;
    } finally {
      setGuardandoAvance(false);
    }
  };

  const manejarFinalizar = async () => {
    setFinalizando(true);
    setErrorOperacion(null);
    setMensajeExito(null);

    try {
      const finalizada = await apiIdentidad.finalizarSesion(sesion.id, {
        revisionEsperada: sesion.revision,
        ejercicios: construirPayloadAvance(),
      });
      setSesion(finalizada);
      setEdicionPorEjercicio(construirEstadoEditableDesdeSesion(finalizada));
      setHayCambiosSinGuardar(false);
      setMensajeExito(
        '¡Entrenamiento finalizado! Revisá el resultado del semáforo de cada ejercicio.',
      );
      onActualizarSesion(finalizada);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorOperacion(
        err instanceof Error ? err.message : 'No se pudo finalizar el entrenamiento.',
      );
    } finally {
      setFinalizando(false);
    }
  };

  const manejarConfirmarCancelacion = async (e: React.FormEvent) => {
    e.preventDefault();
    setCancelando(true);
    setErrorOperacion(null);
    setMensajeExito(null);

    try {
      const cancelada = await apiIdentidad.cancelarSesion(sesion.id, {
        motivo: motivoCancelacionTexto,
        revisionEsperada: sesion.revision,
      });
      setSesion(cancelada);
      setEdicionPorEjercicio(construirEstadoEditableDesdeSesion(cancelada));
      setHayCambiosSinGuardar(false);
      setMostrarModalCancelar(false);
      setMotivoCancelacionTexto('');
      setMensajeExito('La sesión fue cancelada conservando el avance parcial.');
      onActualizarSesion(cancelada);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorOperacion(err instanceof Error ? err.message : 'No se pudo cancelar la sesión.');
    } finally {
      setCancelando(false);
    }
  };

  const intentarVolver = () => {
    if (esEnCurso && hayCambiosSinGuardar) {
      setMostrarAvisoSalidaSinGuardar(true);
      return;
    }
    onVolver();
  };

  const guardarYSalir = async () => {
    const ok = await manejarGuardarAvance();
    if (ok) {
      setMostrarAvisoSalidaSinGuardar(false);
      onVolver();
    }
  };

  return (
    <div
      className="card form-stack alumno-entrenamiento-view"
      data-testid="alumno-entrenamiento-section"
    >
      <div className="list-header">
        <div>
          <div className="badge-system">
            Sesión de Entrenamiento • {sesion.nombrePlan} (v{sesion.versionPlan})
            {sesion.modalidad === 'CIRCUITO_SEMANAL' && sesion.semanaSeleccionada
              ? ` • Semana ${sesion.semanaSeleccionada} (Circuito)`
              : ''}
          </div>
          <h2 data-testid="sesion-titulo-dia">
            {sesion.nombreDia} — {formatearEstadoSesion(sesion.estado)}
          </h2>
          <p className="card-helper">
            Iniciada: {new Date(sesion.iniciadaEn).toLocaleString('es-AR')}
            {sesion.cerradaEn
              ? ` • Cerrada: ${new Date(sesion.cerradaEn).toLocaleString('es-AR')}`
              : ''}{' '}
            • Revisión #{sesion.revision}
          </p>
        </div>

        <div className="form-actions">
          <span
            className={`status-pill ${
              sesion.estado === 'FINALIZADA'
                ? 'pill-active'
                : sesion.estado === 'EN_CURSO'
                  ? 'pill-info'
                  : 'pill-inactive'
            }`}
            data-testid="sesion-estado-pill"
          >
            {formatearEstadoSesion(sesion.estado)}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={intentarVolver}
            data-testid="volver-desde-sesion-btn"
          >
            ← Volver a mis planes
          </button>
        </div>
      </div>

      {/* Banner informativo de modalidad Circuito por Bloques (RIR y pausas no bloqueantes) */}
      {sesion.modalidad === 'CIRCUITO_SEMANAL' && (
        <div
          className="alert alert-info"
          style={{
            margin: '0.75rem 0',
          }}
          data-testid="circuito-info-banner"
        >
          <strong>Modalidad Circuito por Bloques (Semana {sesion.semanaSeleccionada ?? 1})</strong>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem' }}>
            1 vuelta consiste en realizar 1 serie de cada ejercicio del bloque en el orden
            prescrito. Las micropausas entre vueltas, las macropausas entre bloques y el RIR
            objetivo son indicaciones informativas: no imponen cronómetros bloqueantes ni alteran el
            cálculo del semáforo de ejecución.
          </p>
        </div>
      )}

      {/* Modal de aviso de cambios sin guardar al intentar salir (MCA-07.2) */}
      {mostrarAvisoSalidaSinGuardar && (
        <div
          className="card form-stack"
          style={{
            border: '2px solid rgba(245, 158, 11, 0.7)',
            background: 'rgba(245, 158, 11, 0.12)',
            color: 'var(--text-primary)',
          }}
          role="dialog"
          aria-labelledby="titulo-cambios-sin-guardar"
          data-testid="modal-cambios-sin-guardar"
        >
          <h3 id="titulo-cambios-sin-guardar" style={{ color: 'var(--text-primary)' }}>
            Tenés cambios sin guardar en tu sesión
          </h3>
          <p className="card-helper" style={{ color: 'var(--text-secondary)' }}>
            ¿Deseás guardar el avance registrado antes de salir, descartar los cambios no guardados
            o permanecer en la sesión?
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={guardarYSalir}
              disabled={guardandoAvance}
              data-testid="cambios-sin-guardar-guardar-btn"
            >
              Guardar y salir
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm entrenamiento-btn-outline"
              onClick={() => {
                setMostrarAvisoSalidaSinGuardar(false);
                setHayCambiosSinGuardar(false);
                onVolver();
              }}
              data-testid="cambios-sin-guardar-descartar-btn"
            >
              Descartar cambios
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm entrenamiento-btn-secondary"
              onClick={() => setMostrarAvisoSalidaSinGuardar(false)}
              data-testid="cambios-sin-guardar-permanecer-btn"
            >
              Permanecer en la sesión
            </button>
          </div>
        </div>
      )}

      {mensajeExito && (
        <div className="alert alert-exito" role="status" data-testid="sesion-guardado-exito">
          {mensajeExito}
        </div>
      )}

      {errorOperacion && (
        <div className="alert alert-error" role="alert" data-testid="sesion-error">
          {errorOperacion}
        </div>
      )}

      {/* Resumen final de semáforo cuando la sesión está FINALIZADA (MCA-07.5) */}
      {sesion.estado === 'FINALIZADA' && (
        <div
          className="account-summary"
          data-testid="sesion-resumen-final"
          style={{ background: 'var(--surface-elevated)', border: '1px solid rgba(255, 255, 255, 0.15)' }}
        >
          <div className="summary-row">
            <span className="summary-label">Resumen del semáforo de la sesión:</span>
            <span className="summary-value" data-testid="sesion-conteo-semaforo">
              🟢 Verde: {sesion.resumenSemaforo.verdes} • 🟡 Amarillo:{' '}
              {sesion.resumenSemaforo.amarillos} • 🔴 Rojo: {sesion.resumenSemaforo.rojos}
            </span>
          </div>
        </div>
      )}

      {/* Motivo de cancelación cuando la sesión está CANCELADA */}
      {sesion.estado === 'CANCELADA' && sesion.motivoCancelacion && (
        <div className="account-summary" data-testid="sesion-motivo-cancelacion">
          <div className="summary-row">
            <span className="summary-label">Motivo de cancelación:</span>
            <span className="summary-value">{sesion.motivoCancelacion}</span>
          </div>
        </div>
      )}

      {/* Encuesta Wellness del alumno */}
      {sesion.wellness ? (
        <EncuestaWellnessResumen wellness={sesion.wellness} />
      ) : esEnCurso ? (
        <EncuestaWellnessFormulario
          onGuardar={manejarRegistrarWellness}
          cargando={registrandoWellness}
        />
      ) : null}

      {/* Lista de ocurrencias de ejercicios en la sesión */}
      {sesion.modalidad === 'CIRCUITO_SEMANAL' ? (
        /* Organización por Estructura y Vueltas: Bloque → Vuelta → Ejercicios (HU-06/HU-07 circuitos) */
        <div className="form-stack" data-testid="entrenamiento-circuito-container">
          {(['E1', 'E2', 'E3'] as const)
            .filter((bloque) => sesion.ejercicios.some((e) => (e.bloque ?? 'E1') === bloque))
            .map((bloque, bIdx, arrBloques) => {
              const ejsBloque = sesion.ejercicios.filter((e) => (e.bloque ?? 'E1') === bloque);
              const totalVueltas = Math.max(...ejsBloque.map((e) => e.cantidadSeries), 1);
              const micropausa = ejsBloque[0]?.micropausaSegundos ?? 0;
              const macropausa = ejsBloque[0]?.macropausaSegundos ?? 0;
              const esUltimoBloque = bIdx === arrBloques.length - 1;

              return (
                <div
                  key={bloque}
                  className="card form-stack"
                  style={{
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    padding: '1.25rem',
                    background: 'var(--surface-bg)',
                  }}
                  data-testid={`sesion-bloque-card-${bloque}`}
                >
                  {/* Cabecera del Bloque */}
                  <div
                    className="list-header"
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
                      paddingBottom: '0.75rem',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <div>
                      <div className="profesor-title-row">
                        <span className="status-pill pill-secondary entrenamiento-bloque-badge">
                          Estructura {bloque}
                        </span>
                        <span className="card-helper" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                          {ejsBloque.length} ejercicio(s) • {totalVueltas} vuelta(s)
                        </span>
                      </div>
                      <p className="card-helper" style={{ margin: '0.35rem 0 0 0', color: 'var(--text-secondary)' }}>
                        ⏸ Micropausa entre vueltas: <strong>{micropausa} seg</strong>
                        {!esUltimoBloque ? (
                          <>
                            {' '}
                            • ⏸ Macropausa al finalizar bloque: <strong>{macropausa} seg</strong>
                          </>
                        ) : (
                          ' • Bloque final del entrenamiento (sin macropausa posterior)'
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Vueltas 1..totalVueltas dentro del Bloque */}
                  <div className="form-stack" style={{ gap: '1.25rem' }}>
                    {Array.from({ length: totalVueltas }, (_, i) => i + 1).map((numVuelta) => {
                      const esUltimaVuelta = numVuelta === totalVueltas;

                      // Estadísticas de checklist para esta vuelta
                      const seriesVuelta = ejsBloque
                        .map((ej) => edicionPorEjercicio[ej.id]?.series.find((s) => s.ordinal === numVuelta))
                        .filter(Boolean) as SerieEditableLocal[];
                      const completadasVuelta = seriesVuelta.filter(
                        (s) => s.estado === 'REALIZADA' || s.estado === 'OMITIDA',
                      ).length;
                      const totalEjerciciosVuelta = ejsBloque.length;
                      const vueltaCompleta = completadasVuelta === totalEjerciciosVuelta;

                      return (
                        <div
                          key={numVuelta}
                          className="form-stack"
                          style={{
                            background: 'rgba(15, 23, 42, 0.45)',
                            padding: '1rem',
                            borderRadius: '8px',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            gap: '0.85rem',
                          }}
                          data-testid={`vuelta-${bloque}-${numVuelta}`}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
                              paddingBottom: '0.5rem',
                              flexWrap: 'wrap',
                              gap: '0.5rem',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontWeight: 700,
                                  color: 'var(--text-primary)',
                                  fontSize: '1rem',
                                  letterSpacing: '0.01em',
                                }}
                              >
                                Estructura {bloque} — Vuelta #{numVuelta} de {totalVueltas}
                              </span>
                              <span
                                className={`status-pill ${vueltaCompleta ? 'pill-active' : 'pill-info'}`}
                                style={{ fontSize: '0.75rem' }}
                                data-testid={`checklist-vuelta-${bloque}-${numVuelta}`}
                              >
                                {vueltaCompleta
                                  ? '✓ Vuelta completada'
                                  : `Checklist vuelta: ${completadasVuelta}/${totalEjerciciosVuelta} completados`}
                              </span>
                            </div>
                            <span className="status-pill pill-secondary">Vuelta #{numVuelta}</span>
                          </div>

                          {/* Ejercicios del bloque para esta vuelta */}
                          <div className="form-stack" style={{ gap: '0.75rem' }}>
                            {ejsBloque.map((ej) => {
                              const localEj = edicionPorEjercicio[ej.id];
                              const seriesLocales = localEj?.series ?? [];
                              const serie = seriesLocales.find((s) => s.ordinal === numVuelta);
                              if (!serie) return null;

                              const reproduciendoVideo =
                                videoAbiertoId === `${ej.id}-v${numVuelta}`;

                              const estaRealizada = serie.estado === 'REALIZADA';
                              const estaOmitida = serie.estado === 'OMITIDA';

                              return (
                                <div
                                  key={`${ej.id}-v${numVuelta}`}
                                  className="profesor-item"
                                  style={{
                                    flexDirection: 'column',
                                    alignItems: 'stretch',
                                    gap: '0.75rem',
                                    background: estaRealizada
                                      ? 'rgba(16, 185, 129, 0.08)'
                                      : estaOmitida
                                        ? 'rgba(239, 68, 68, 0.08)'
                                        : 'var(--surface-elevated)',
                                    border: estaRealizada
                                      ? '1px solid rgba(16, 185, 129, 0.45)'
                                      : estaOmitida
                                        ? '1px solid rgba(239, 68, 68, 0.45)'
                                        : '1px solid rgba(255, 255, 255, 0.12)',
                                    borderRadius: '8px',
                                    padding: '0.85rem',
                                    boxShadow: estaRealizada
                                      ? '0 0 0 1px rgba(16, 185, 129, 0.2)'
                                      : estaOmitida
                                        ? '0 0 0 1px rgba(239, 68, 68, 0.2)'
                                        : 'none',
                                    transition: 'all 0.15s ease',
                                  }}
                                  data-testid={`sesion-ej-${ej.orden}-serie-${numVuelta}`}
                                >
                                  <div className="list-header entrenamiento-ejercicio-header">
                                    <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                                      <div className="profesor-title-row">
                                        <span
                                          style={{
                                            fontWeight: 700,
                                            fontSize: '1rem',
                                            color: 'var(--text-primary)',
                                          }}
                                        >
                                          #{ej.orden} • {ej.nombreEjercicio}
                                        </span>
                                        <span className="status-pill pill-info">
                                          {ej.grupoMuscular}
                                        </span>
                                        {ej.modalidad === 'REPETICIONES' &&
                                          ej.rirObjetivo !== null && (
                                            <span className="status-pill pill-info">
                                              RIR objetivo: {ej.rirObjetivo}
                                            </span>
                                          )}
                                      </div>
                                      <p
                                        className="card-helper"
                                        style={{
                                          margin: '0.25rem 0 0 0',
                                          fontSize: '0.85rem',
                                          color: 'var(--text-secondary)',
                                        }}
                                      >
                                        <strong>Prescripción:</strong>{' '}
                                        {ej.modalidad === 'REPETICIONES'
                                          ? `${ej.repeticionesPrescritas} repeticiones`
                                          : `${ej.segundosPrescritos} segundos`}{' '}
                                        • {ej.cargaPrescritaTexto} (
                                        {formatearConvencionCarga(
                                          ej.admiteCarga,
                                          ej.convencionCarga,
                                        )}
                                        )
                                      </p>
                                      {ej.indicaciones && (
                                        <p
                                          className="card-helper"
                                          style={{
                                            margin: '0.2rem 0 0 0',
                                            fontSize: '0.8rem',
                                            color: 'var(--text-muted)',
                                          }}
                                        >
                                          <strong>Indicaciones:</strong> {ej.indicaciones}
                                        </p>
                                      )}
                                    </div>

                                    {/* Checklist: Estado y acciones de la serie en esta vuelta */}
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        flexWrap: 'wrap',
                                      }}
                                    >
                                      <span
                                        className={`status-pill ${
                                          estaRealizada
                                            ? 'pill-active'
                                            : estaOmitida
                                              ? 'pill-inactive'
                                              : 'pill-pending'
                                        }`}
                                        data-testid={`estado-serie-${ej.orden}-${serie.ordinal}`}
                                      >
                                        {serie.estado}
                                      </span>

                                      {esEnCurso && (
                                        <div className="form-actions" style={{ margin: 0, gap: '0.4rem' }}>
                                          <button
                                            type="button"
                                            className="btn btn-sm"
                                            style={{
                                              background: estaRealizada
                                                ? '#10b981'
                                                : 'rgba(16, 185, 129, 0.18)',
                                              color: estaRealizada ? '#ffffff' : '#34d399',
                                              border: estaRealizada
                                                ? '1px solid #059669'
                                                : '1px solid rgba(16, 185, 129, 0.55)',
                                              fontWeight: 700,
                                              cursor: 'pointer',
                                              boxShadow: estaRealizada
                                                ? '0 2px 4px rgba(16, 185, 129, 0.3)'
                                                : 'none',
                                            }}
                                            onClick={() =>
                                              marcarSerieRealizada(
                                                ej.id,
                                                serie.ordinal,
                                                ej.admiteCarga,
                                                ej.cargaPrescritaKg,
                                              )
                                            }
                                            data-testid={`btn-serie-realizada-${ej.orden}-${serie.ordinal}`}
                                            title={
                                              estaRealizada
                                                ? 'Serie completada en el checklist'
                                                : 'Tildar serie como realizada en el checklist'
                                            }
                                          >
                                            {estaRealizada ? '✓ Realizada' : '☐ Tildar realizada'}
                                          </button>
                                          <button
                                            type="button"
                                            className="btn btn-sm"
                                            style={{
                                              background: estaOmitida
                                                ? '#ef4444'
                                                : 'rgba(239, 68, 68, 0.12)',
                                              color: estaOmitida ? '#ffffff' : '#fca5a5',
                                              border: estaOmitida
                                                ? '1px solid #dc2626'
                                                : '1px solid rgba(239, 68, 68, 0.45)',
                                              fontWeight: 600,
                                              cursor: 'pointer',
                                            }}
                                            onClick={() => marcarSerieOmitida(ej.id, serie.ordinal)}
                                            data-testid={`btn-serie-omitida-${ej.orden}-${serie.ordinal}`}
                                            title={estaOmitida ? 'Serie omitida' : 'Omitir serie'}
                                          >
                                            {estaOmitida ? '✕ Omitida' : '✕ Omitir'}
                                          </button>
                                          {(estaRealizada || estaOmitida) && (
                                            <button
                                              type="button"
                                              className="btn btn-sm btn-outline"
                                              style={{
                                                padding: '0.3rem 0.55rem',
                                                fontSize: '0.75rem',
                                                color: 'var(--text-muted)',
                                                borderColor: 'rgba(255, 255, 255, 0.2)',
                                              }}
                                              onClick={() => desmarcarSerie(ej.id, serie.ordinal)}
                                              data-testid={`btn-serie-desmarcar-${ej.orden}-${serie.ordinal}`}
                                              title="Volver a estado pendiente"
                                            >
                                              ↩ Desmarcar
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Video demostrativo opcional */}
                                  {ej.videoUrlEmbed && (
                                    <div className="entrenamiento-video-section">
                                      <div
                                        className="form-actions"
                                        style={{ margin: '0.25rem 0 0 0' }}
                                      >
                                        <button
                                          type="button"
                                          className="btn btn-secondary btn-sm entrenamiento-btn-video"
                                          onClick={() =>
                                            setVideoAbiertoId(
                                              reproduciendoVideo ? null : `${ej.id}-v${numVuelta}`,
                                            )
                                          }
                                        >
                                          {reproduciendoVideo ? 'Ocultar video' : 'Ver video'}
                                        </button>
                                        {ej.videoUrlExterna && (
                                          <a
                                            href={ej.videoUrlExterna}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-outline btn-sm entrenamiento-link-youtube"
                                          >
                                            Abrir en YouTube ↗
                                          </a>
                                        )}
                                      </div>
                                      {reproduciendoVideo && (
                                        <div style={{ marginTop: '0.5rem' }}>
                                          <iframe
                                            title={`Video de ${ej.nombreEjercicio}`}
                                            src={ej.videoUrlEmbed}
                                            width="100%"
                                            height="220"
                                            style={{ border: 0, borderRadius: '6px' }}
                                            allowFullScreen
                                          />
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Serie REALIZADA */}
                                  {serie.estado === 'REALIZADA' && (
                                    <div
                                      style={{
                                        background: 'rgba(15, 23, 42, 0.6)',
                                        padding: '0.75rem',
                                        borderRadius: '6px',
                                        border: '1px solid rgba(16, 185, 129, 0.25)',
                                      }}
                                    >
                                      {esEnCurso ? (
                                        <div
                                          style={{
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            gap: '0.85rem',
                                            alignItems: 'flex-end',
                                          }}
                                        >
                                          <div
                                            className="form-field entrenamiento-form-field"
                                            style={{ minWidth: '200px', margin: 0 }}
                                          >
                                            <label
                                              htmlFor={`cumplio-${ej.id}-${serie.ordinal}`}
                                              style={{
                                                fontSize: '0.8rem',
                                                fontWeight: 600,
                                                color: 'var(--text-secondary)',
                                                marginBottom: '0.2rem',
                                              }}
                                            >
                                              ¿Cumplió{' '}
                                              {ej.modalidad === 'REPETICIONES'
                                                ? `${ej.repeticionesPrescritas} reps`
                                                : `${ej.segundosPrescritos} seg`}
                                              ?
                                            </label>
                                            <select
                                              id={`cumplio-${ej.id}-${serie.ordinal}`}
                                              className="entrenamiento-control"
                                              value={serie.cumplioObjetivo === false ? 'NO' : 'SI'}
                                              onChange={(e) =>
                                                cambiarCumplioObjetivoSerie(
                                                  ej.id,
                                                  serie.ordinal,
                                                  e.target.value === 'SI',
                                                )
                                              }
                                              data-testid={`select-cumplio-${ej.orden}-${serie.ordinal}`}
                                              style={{
                                                fontSize: '0.85rem',
                                                padding: '0.35rem 0.6rem',
                                                background: 'var(--surface-elevated)',
                                                color: 'var(--text-primary)',
                                                border: '1px solid rgba(255, 255, 255, 0.18)',
                                                borderRadius: '0.45rem',
                                              }}
                                            >
                                              <option value="SI">Sí, alcanzó lo prescrito</option>
                                              <option value="NO">No alcanzó lo prescrito</option>
                                            </select>
                                          </div>

                                          {ej.admiteCarga ? (
                                            <div
                                              className="form-field"
                                              style={{ minWidth: '160px', margin: 0 }}
                                            >
                                              <label
                                                htmlFor={`carga-${ej.id}-${serie.ordinal}`}
                                                style={{
                                                  fontSize: '0.8rem',
                                                  fontWeight: 600,
                                                  color: 'var(--text-secondary)',
                                                  marginBottom: '0.2rem',
                                                }}
                                              >
                                                Carga utilizada (kg)
                                              </label>
                                              <input
                                                id={`carga-${ej.id}-${serie.ordinal}`}
                                                type="text"
                                                inputMode="decimal"
                                                className="entrenamiento-control"
                                                placeholder="Ej: 60"
                                                value={serie.cargaKgTexto}
                                                onChange={(e) =>
                                                  cambiarCargaSerieTexto(
                                                    ej.id,
                                                    serie.ordinal,
                                                    e.target.value,
                                                  )
                                                }
                                                data-testid={`input-carga-${ej.orden}-${serie.ordinal}`}
                                                style={{
                                                  fontSize: '0.85rem',
                                                  padding: '0.35rem 0.6rem',
                                                  background: 'var(--surface-elevated)',
                                                  color: 'var(--text-primary)',
                                                  border: '1px solid rgba(255, 255, 255, 0.18)',
                                                  borderRadius: '0.45rem',
                                                }}
                                              />
                                            </div>
                                          ) : (
                                            <span
                                              className="card-helper"
                                              style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}
                                            >
                                              Sin carga externa (0 kg).
                                            </span>
                                          )}
                                        </div>
                                      ) : (
                                        <p
                                          className="card-helper"
                                          style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}
                                        >
                                          Cumplimiento:{' '}
                                          <strong style={{ color: 'var(--text-primary)' }}>
                                          <strong style={{ color: 'var(--text-primary)' }}>
                                            {serie.cumplioObjetivo
                                              ? 'Sí cumplió el objetivo'
                                              : 'No alcanzó el objetivo'}
                                          </strong>{' '}
                                          • Carga utilizada:{' '}
                                          <strong style={{ color: 'var(--text-primary)' }}>
                                          <strong style={{ color: 'var(--text-primary)' }}>
                                            {serie.cargaKgTexto !== ''
                                              ? `${serie.cargaKgTexto} kg`
                                              : '0 kg'}
                                          </strong>
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {/* Serie OMITIDA */}
                                  {serie.estado === 'OMITIDA' && (
                                    <div
                                      style={{
                                        background: 'rgba(15, 23, 42, 0.6)',
                                        padding: '0.75rem',
                                        borderRadius: '6px',
                                        border: '1px solid rgba(239, 68, 68, 0.25)',
                                      }}
                                    >
                                      {esEnCurso ? (
                                        <div className="form-field" style={{ margin: 0 }}>
                                          <label
                                            htmlFor={`motivo-${ej.id}-${serie.ordinal}`}
                                            style={{
                                              fontSize: '0.8rem',
                                              fontWeight: 600,
                                              color: 'var(--text-secondary)',
                                              marginBottom: '0.2rem',
                                            }}
                                          >
                                            Motivo de omisión (obligatorio, 1 a 500 caracteres)
                                          </label>
                                          <input
                                            id={`motivo-${ej.id}-${serie.ordinal}`}
                                            type="text"
                                            maxLength={500}
                                            className="entrenamiento-control"
                                            placeholder="Ej: Fatiga o molestia"
                                            value={serie.motivoOmisionTexto}
                                            onChange={(e) =>
                                              cambiarMotivoOmisionSerie(
                                                ej.id,
                                                serie.ordinal,
                                                e.target.value,
                                              )
                                            }
                                            data-testid={`input-motivo-omision-${ej.orden}-${serie.ordinal}`}
                                            style={{
                                              fontSize: '0.85rem',
                                              padding: '0.35rem 0.6rem',
                                              background: 'var(--surface-elevated)',
                                              color: 'var(--text-primary)',
                                              border: '1px solid rgba(255, 255, 255, 0.18)',
                                              borderRadius: '0.45rem',
                                            }}
                                          />
                                        </div>
                                      ) : (
                                        <p
                                          className="card-helper"
                                          style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}
                                        >
                                          Motivo de omisión:{' '}
                                          <strong style={{ color: 'var(--text-primary)' }}>
                                          <strong style={{ color: 'var(--text-primary)' }}>
                                            {serie.motivoOmisionTexto || 'Sin motivo'}
                                          </strong>
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Pausa posterior a la Vuelta (informativa, no bloqueante) */}
                          {
                            !esUltimaVuelta ? (
                              <div
                                className="account-summary"
                                style={{
                                  background: 'rgba(16, 185, 129, 0.12)',
                                  borderColor: 'rgba(16, 185, 129, 0.35)',
                                  color: '#6ee7b7',
                                  margin: '0.25rem 0 0 0',
                                  padding: '0.6rem 0.85rem',
                                  borderRadius: '6px',
                                }}
                                data-testid={`micropausa-${bloque}-vuelta-${numVuelta}`}
                              >
                                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                                  ⏸ Micropausa post-Vuelta {numVuelta}: {micropausa} segundos de
                                  descanso
                                </span>
                                <span
                                  style={{
                                    fontSize: '0.75rem',
                                    color: '#a7f3d0',
                                    marginLeft: '0.5rem',
                                  }}
                                >
                                  (Pausa informativa antes de la Vuelta {numVuelta + 1})
                                </span>
                              </div>
                            ) : !esUltimoBloque ? (
                              <div
                                className="account-summary"
                                style={{
                                  background: 'rgba(245, 158, 11, 0.12)',
                                  borderColor: 'rgba(245, 158, 11, 0.35)',
                                  color: '#fcd34d',
                                  margin: '0.25rem 0 0 0',
                                  padding: '0.6rem 0.85rem',
                                  borderRadius: '6px',
                                }}
                                data-testid={`macropausa-${bloque}`}
                              >
                                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                                  ⏸ Macropausa post-Estructura {bloque}: {macropausa} segundos de
                                  descanso
                                </span>
                                <span
                                  style={{
                                    fontSize: '0.75rem',
                                    color: '#fde68a',
                                    marginLeft: '0.5rem',
                                  }}
                                >
                                  (Pausa informativa antes del siguiente bloque)
                                </span>
                              </div>
                            ) : null /* Última vuelta del último bloque: sin pausa posterior */
                          }
                        </div>
                      );
                    })}
                  </div>

                  {/* Sección de Percepción de esfuerzo y Semáforo por ejercicio en el Bloque */}
                  <div
                    className="form-stack"
                    style={{
                      marginTop: '0.75rem',
                      borderTop: '1px solid rgba(255, 255, 255, 0.12)',
                      paddingTop: '0.75rem',
                      gap: '0.75rem',
                    }}
                  >
                    <h4 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                      Percepción y Rendimiento — Estructura {bloque}
                    </h4>
                    {ejsBloque.map((ej) => {
                      const localEj = edicionPorEjercicio[ej.id];
                      const seriesLocales = localEj?.series ?? [];
                      const percepcionLocal = localEj ? localEj.percepcion : ej.percepcion;
                      const tieneAlgunaRealizada = seriesLocales.some(
                        (s) => s.estado === 'REALIZADA',
                      );

                      return (
                        <div
                          key={`percepcion-${ej.id}`}
                          className="card form-stack"
                          style={{
                            background: 'var(--surface-elevated)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            padding: '0.75rem',
                          }}
                          data-testid={`sesion-ejercicio-card-${ej.orden}`}
                        >
                          <div className="list-header" style={{ marginBottom: 0 }}>
                            <div>
                              <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                                #{ej.orden} • {ej.nombreEjercicio}
                              </span>
                              {ej.semaforo && (
                                <div style={{ marginTop: '0.25rem' }}>
                                  <span
                                    className="status-pill"
                                    style={estilosBadgeSemaforo(ej.semaforo.color)}
                                    data-testid={`semaforo-badge-ej-${ej.orden}`}
                                  >
                                    {iconoSemaforo(ej.semaforo.color)} Semáforo: {ej.semaforo.texto}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Percepción del ejercicio */}
                            <div
                              className="account-summary entrenamiento-percepcion-controls"
                              data-testid={`percepcion-container-ej-${ej.orden}`}
                            >
                              <span className="entrenamiento-percepcion-label">Percepción:</span>
                              {esEnCurso ? (
                                <div
                                  className="form-actions"
                                  style={{ display: 'inline-flex', margin: 0, gap: '0.35rem' }}
                                >
                                  {(['FACIL', 'ADECUADA', 'DIFICIL'] as PercepcionEsfuerzo[]).map(
                                    (opcion) => (
                                      <button
                                        key={opcion}
                                        type="button"
                                        className={`btn btn-sm ${
                                          percepcionLocal === opcion
                                            ? 'btn-primary'
                                            : 'btn-secondary entrenamiento-btn-secondary'
                                        }`}
                                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
                                        disabled={!tieneAlgunaRealizada}
                                        onClick={() => cambiarPercepcionEjercicio(ej.id, opcion)}
                                        data-testid={`btn-percepcion-${ej.orden}-${opcion}`}
                                      >
                                        {formatearPercepcion(opcion)}
                                      </button>
                                    ),
                                  )}
                                </div>
                              ) : (
                                <span
                                  className="status-pill pill-info"
                                  data-testid={`percepcion-lectura-ej-${ej.orden}`}
                                >
                                  {formatearPercepcion(percepcionLocal)}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Explicación semáforo si finalizada */}
                          {ej.semaforo && (
                            <div
                              className="account-summary"
                              style={{
                                ...estilosBadgeSemaforo(ej.semaforo.color),
                                marginTop: '0.5rem',
                                fontSize: '0.85rem',
                              }}
                              data-testid={`semaforo-explicacion-ej-${ej.orden}`}
                            >
                              <strong>Resultado ({ej.semaforo.texto}):</strong>{' '}
                              {ej.semaforo.explicacion}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        /* Presentación individual original (legado) */
        <div className="form-stack">
          {sesion.ejercicios.map((ej) => {
            const localEj = edicionPorEjercicio[ej.id];
            const seriesLocales = localEj?.series ?? [];
            const percepcionLocal = localEj ? localEj.percepcion : ej.percepcion;
            const tieneAlgunaRealizada = seriesLocales.some((s) => s.estado === 'REALIZADA');
            const reproduciendoVideo = videoAbiertoId === ej.id;

            return (
              <div
                key={ej.id}
                className="card form-stack entrenamiento-bloque-card"
                data-testid={`sesion-ejercicio-card-${ej.orden}`}
              >
                <div className="list-header entrenamiento-bloque-header">
                  <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <div className="profesor-title-row">
                      <span className="profesor-name entrenamiento-ejercicio-nombre">
                        #{ej.orden} • {ej.nombreEjercicio}
                      </span>
                      <span className="status-pill pill-info">{ej.grupoMuscular}</span>
                    </div>
                    <p
                      className="card-helper entrenamiento-prescripcion"
                      style={{ marginTop: '0.25rem' }}
                    >
                      <strong>Prescripción:</strong> {ej.cantidadSeries} series ×{' '}
                      {ej.modalidad === 'REPETICIONES'
                        ? `${ej.repeticionesPrescritas} repeticiones`
                        : `${ej.segundosPrescritos} segundos`}{' '}
                      • Descanso: {ej.descansoSegundos} seg • {ej.cargaPrescritaTexto} (
                      {formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)})
                    </p>
                    {ej.indicaciones && (
                      <p className="card-helper entrenamiento-indicaciones">
                        <strong>Indicaciones:</strong> {ej.indicaciones}
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      gap: '0.25rem',
                    }}
                  >
                    <span
                      className="status-pill"
                      style={estilosBadgeSemaforo(ej.semaforo.color)}
                      data-testid={`semaforo-badge-ej-${ej.orden}`}
                    >
                      {iconoSemaforo(ej.semaforo.color)} Semáforo: {ej.semaforo.texto}
                    </span>
                  </div>
                </div>

                <div
                  className="account-summary"
                  style={{ ...estilosBadgeSemaforo(ej.semaforo.color), fontSize: '0.85rem' }}
                  data-testid={`semaforo-explicacion-ej-${ej.orden}`}
                >
                  <strong>Resultado ({ej.semaforo.texto}):</strong> {ej.semaforo.explicacion}
                </div>

                {ej.videoUrlEmbed && (
                  <div className="entrenamiento-video-section">
                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm entrenamiento-btn-video"
                        onClick={() => setVideoAbiertoId(reproduciendoVideo ? null : ej.id)}
                        data-testid={`sesion-toggle-video-ej-${ej.orden}`}
                      >
                        {reproduciendoVideo
                          ? 'Ocultar video demostrativo'
                          : 'Ver video demostrativo'}
                      </button>
                      {ej.videoUrlExterna && (
                        <a
                          href={ej.videoUrlExterna}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline btn-sm entrenamiento-link-youtube"
                        >
                          Abrir en YouTube ↗
                        </a>
                      )}
                    </div>
                    {reproduciendoVideo && (
                      <div style={{ marginTop: '0.75rem' }}>
                        <iframe
                          title={`Video demostrativo de ${ej.nombreEjercicio}`}
                          src={ej.videoUrlEmbed}
                          width="100%"
                          height="280"
                          style={{ border: 0, borderRadius: '8px' }}
                          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="form-stack">
                  <h4 style={{ color: 'var(--text-primary)' }}>
                    Registro por serie ({ej.cantidadSeries} serie(s))
                  </h4>
                  <ul className="profesor-list">
                    {seriesLocales.map((serie) => {
                      const estaRealizada = serie.estado === 'REALIZADA';
                      const estaOmitida = serie.estado === 'OMITIDA';

                      return (
                        <li
                          key={serie.ordinal}
                          className="profesor-item"
                          style={{
                            flexDirection: 'column',
                            alignItems: 'stretch',
                            gap: '0.75rem',
                            background: estaRealizada
                              ? 'rgba(16, 185, 129, 0.08)'
                              : estaOmitida
                                ? 'rgba(239, 68, 68, 0.08)'
                                : 'var(--surface-elevated)',
                            border: estaRealizada
                              ? '1px solid rgba(16, 185, 129, 0.45)'
                              : estaOmitida
                                ? '1px solid rgba(239, 68, 68, 0.45)'
                                : '1px solid rgba(255, 255, 255, 0.12)',
                            borderRadius: '8px',
                            padding: '0.85rem',
                            boxShadow: estaRealizada
                              ? '0 0 0 1px rgba(16, 185, 129, 0.2)'
                              : estaOmitida
                                ? '0 0 0 1px rgba(239, 68, 68, 0.2)'
                                : 'none',
                            transition: 'all 0.15s ease',
                          }}
                          data-testid={`sesion-ej-${ej.orden}-serie-${serie.ordinal}`}
                        >
                          <div className="list-header" style={{ marginBottom: 0 }}>
                            <div className="profesor-title-row">
                              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                                Serie #{serie.ordinal}
                              </span>
                              <span
                                className={`status-pill ${
                                  estaRealizada
                                    ? 'pill-active'
                                    : estaOmitida
                                      ? 'pill-inactive'
                                      : 'pill-info'
                                }`}
                                data-testid={`estado-serie-${ej.orden}-${serie.ordinal}`}
                              >
                                {serie.estado}
                              </span>
                            </div>

                            {esEnCurso && (
                              <div className="form-actions" style={{ margin: 0, gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  style={{
                                    background: estaRealizada
                                      ? '#10b981'
                                      : 'rgba(16, 185, 129, 0.18)',
                                    color: estaRealizada ? '#ffffff' : '#34d399',
                                    border: estaRealizada
                                      ? '1px solid #059669'
                                      : '1px solid rgba(16, 185, 129, 0.55)',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    boxShadow: estaRealizada
                                      ? '0 2px 4px rgba(16, 185, 129, 0.3)'
                                      : 'none',
                                  }}
                                  onClick={() =>
                                    marcarSerieRealizada(
                                      ej.id,
                                      serie.ordinal,
                                      ej.admiteCarga,
                                      ej.cargaPrescritaKg,
                                    )
                                  }
                                  data-testid={`btn-serie-realizada-${ej.orden}-${serie.ordinal}`}
                                  title={
                                    estaRealizada
                                      ? 'Serie completada en el checklist'
                                      : 'Tildar serie como realizada en el checklist'
                                  }
                                >
                                  {estaRealizada ? '✓ Realizada' : '☐ Tildar realizada'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  style={{
                                    background: estaOmitida
                                      ? '#ef4444'
                                      : 'rgba(239, 68, 68, 0.12)',
                                    color: estaOmitida ? '#ffffff' : '#fca5a5',
                                    border: estaOmitida
                                      ? '1px solid #dc2626'
                                      : '1px solid rgba(239, 68, 68, 0.45)',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => marcarSerieOmitida(ej.id, serie.ordinal)}
                                  data-testid={`btn-serie-omitida-${ej.orden}-${serie.ordinal}`}
                                  title={estaOmitida ? 'Serie omitida' : 'Omitir serie'}
                                >
                                  {estaOmitida ? '✕ Omitida' : '✕ Omitir'}
                                </button>
                                {(estaRealizada || estaOmitida) && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline"
                                    style={{
                                      padding: '0.3rem 0.55rem',
                                      fontSize: '0.75rem',
                                      color: 'var(--text-muted)',
                                      borderColor: 'rgba(255, 255, 255, 0.2)',
                                    }}
                                    onClick={() => desmarcarSerie(ej.id, serie.ordinal)}
                                    data-testid={`btn-serie-desmarcar-${ej.orden}-${serie.ordinal}`}
                                    title="Volver a estado pendiente"
                                  >
                                    ↩ Desmarcar
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {serie.estado === 'REALIZADA' && (
                            <div
                              className="form-stack"
                              style={{
                                background: 'rgba(15, 23, 42, 0.6)',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                border: '1px solid rgba(16, 185, 129, 0.25)',
                              }}
                            >
                              {esEnCurso ? (
                                <div
                                  style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '1rem',
                                    alignItems: 'flex-end',
                                  }}
                                >
                                  <div className="form-field" style={{ minWidth: '220px' }}>
                                    <label htmlFor={`cumplio-${ej.id}-${serie.ordinal}`}>
                                      ¿Cumplió{' '}
                                      {ej.modalidad === 'REPETICIONES'
                                        ? `${ej.repeticionesPrescritas} repeticiones`
                                        : `${ej.segundosPrescritos} segundos`}
                                      ?
                                    </label>
                                    <select
                                      id={`cumplio-${ej.id}-${serie.ordinal}`}
                                      value={serie.cumplioObjetivo === false ? 'NO' : 'SI'}
                                      onChange={(e) =>
                                        cambiarCumplioObjetivoSerie(
                                          ej.id,
                                          serie.ordinal,
                                          e.target.value === 'SI',
                                        )
                                      }
                                      data-testid={`select-cumplio-${ej.orden}-${serie.ordinal}`}
                                    >
                                      <option value="SI">Sí, alcanzó lo prescrito</option>
                                      <option value="NO">No alcanzó lo prescrito</option>
                                    </select>
                                  </div>

                                  {ej.admiteCarga ? (
                                    <div className="form-field" style={{ minWidth: '180px' }}>
                                      <label htmlFor={`carga-${ej.id}-${serie.ordinal}`}>
                                        Carga utilizada (kg)
                                      </label>
                                      <input
                                        id={`carga-${ej.id}-${serie.ordinal}`}
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="Ej: 60 o 62.5"
                                        value={serie.cargaKgTexto}
                                        onChange={(e) =>
                                          cambiarCargaSerieTexto(ej.id, serie.ordinal, e.target.value)
                                        }
                                        data-testid={`input-carga-${ej.orden}-${serie.ordinal}`}
                                      />
                                    </div>
                                  ) : (
                                    <span className="card-helper">
                                      Sin carga externa (se registra 0 kg).
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <p className="card-helper">
                                  Cumplimiento:{' '}
                                  <strong>
                                    {serie.cumplioObjetivo
                                      ? 'Sí cumplió el objetivo'
                                      : 'No alcanzó el objetivo'}
                                  </strong>{' '}
                                  • Carga utilizada:{' '}
                                  <strong>
                                    {serie.cargaKgTexto !== '' ? `${serie.cargaKgTexto} kg` : '0 kg'}
                                  </strong>
                                </p>
                              )}
                            </div>
                          )}

                          {serie.estado === 'OMITIDA' && (
                            <div
                              className="form-stack"
                              style={{
                                background: 'rgba(15, 23, 42, 0.6)',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                border: '1px solid rgba(239, 68, 68, 0.25)',
                              }}
                            >
                              {esEnCurso ? (
                                <div className="form-field">
                                  <label htmlFor={`motivo-${ej.id}-${serie.ordinal}`}>
                                    Motivo de omisión (obligatorio, 1 a 500 caracteres)
                                  </label>
                                  <input
                                    id={`motivo-${ej.id}-${serie.ordinal}`}
                                    type="text"
                                    maxLength={500}
                                    placeholder="Ej: Molestia articular o máquina ocupada"
                                    value={serie.motivoOmisionTexto}
                                    onChange={(e) =>
                                      cambiarMotivoOmisionSerie(ej.id, serie.ordinal, e.target.value)
                                    }
                                    data-testid={`input-motivo-omision-${ej.orden}-${serie.ordinal}`}
                                  />
                                </div>
                              ) : (
                                <p className="card-helper">
                                  Motivo de omisión:{' '}
                                  <strong>{serie.motivoOmisionTexto || 'Sin motivo'}</strong>
                                </p>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div
                  className="account-summary entrenamiento-percepcion-controls"
                  data-testid={`percepcion-container-ej-${ej.orden}`}
                >
                  <div className="list-header" style={{ width: '100%' }}>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        Percepción de esfuerzo del ejercicio:
                      </strong>
                      <p className="card-helper">
                        {tieneAlgunaRealizada
                          ? 'Obligatoria para finalizar cuando el ejercicio tiene al menos una serie realizada.'
                          : 'Se habilita al registrar al menos una serie realizada en este ejercicio.'}
                      </p>
                    </div>

                    {esEnCurso ? (
                      <div className="form-actions" style={{ gap: '0.35rem' }}>
                        {(['FACIL', 'ADECUADA', 'DIFICIL'] as PercepcionEsfuerzo[]).map(
                          (opcion) => (
                            <button
                              key={opcion}
                              type="button"
                              className={`btn btn-sm ${
                                percepcionLocal === opcion
                                  ? 'btn-primary'
                                  : 'btn-secondary entrenamiento-btn-secondary'
                              }`}
                              disabled={!tieneAlgunaRealizada}
                              onClick={() => cambiarPercepcionEjercicio(ej.id, opcion)}
                              data-testid={`btn-percepcion-${ej.orden}-${opcion}`}
                            >
                              {formatearPercepcion(opcion)}
                            </button>
                          ),
                        )}
                      </div>
                    ) : (
                      <span
                        className="status-pill pill-info"
                        data-testid={`percepcion-lectura-ej-${ej.orden}`}
                      >
                        {formatearPercepcion(percepcionLocal)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Acciones de la sesión en curso (Guardar avance, Finalizar, Cancelar) */}
      {esEnCurso && (
        <div
          className="card form-stack"
          style={{
            background: 'var(--surface-elevated)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
          }}
          data-testid="acciones-sesion-en-curso"
        >
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary entrenamiento-btn-secondary"
              onClick={() => void manejarGuardarAvance()}
              disabled={guardandoAvance || finalizando || cancelando}
              data-testid="guardar-avance-sesion-btn"
            >
              {guardandoAvance ? 'Guardando avance...' : 'Guardar avance'}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void manejarFinalizar()}
              disabled={guardandoAvance || finalizando || cancelando}
              data-testid="finalizar-sesion-btn"
            >
              {finalizando
                ? 'Finalizando entrenamiento...'
                : 'Finalizar entrenamiento y ver semáforo'}
            </button>

            <button
              type="button"
              className="btn btn-outline entrenamiento-btn-outline"
              onClick={() => setMostrarModalCancelar(true)}
              disabled={guardandoAvance || finalizando || cancelando}
              data-testid="abrir-cancelar-sesion-btn"
            >
              Cancelar entrenamiento
            </button>
          </div>

          {mostrarModalCancelar && (
            <form
              onSubmit={manejarConfirmarCancelacion}
              className="card form-stack"
              style={{
                border: '1px solid rgba(239, 68, 68, 0.5)',
                background: 'rgba(239, 68, 68, 0.12)',
              }}
              data-testid="modal-cancelar-sesion"
            >
              <h4>Confirmar cancelación del entrenamiento</h4>
              <p className="card-helper">
                Al cancelar se conservará el avance registrado hasta el momento y podrás iniciar
                otro entrenamiento cuando lo necesites. Indicá el motivo de cancelación
                (obligatorio, 1 a 500 caracteres).
              </p>
              <div className="form-field entrenamiento-form-field">
                <label htmlFor="input-motivo-cancelacion-sesion">Motivo de cancelación</label>
                <input
                  id="input-motivo-cancelacion-sesion"
                  type="text"
                  maxLength={500}
                  className="entrenamiento-control"
                  placeholder="Ej: Falta de tiempo o malestar físico"
                  value={motivoCancelacionTexto}
                  onChange={(e) => setMotivoCancelacionTexto(e.target.value)}
                  disabled={cancelando}
                  required
                  data-testid="input-motivo-cancelar-sesion"
                />
              </div>
              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={cancelando}
                  data-testid="confirmar-cancelar-sesion-btn"
                >
                  {cancelando ? 'Cancelando...' : 'Confirmar cancelación'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm entrenamiento-btn-secondary"
                  onClick={() => setMostrarModalCancelar(false)}
                  disabled={cancelando}
                  data-testid="cerrar-modal-cancelar-sesion-btn"
                >
                  Volver a la sesión
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
