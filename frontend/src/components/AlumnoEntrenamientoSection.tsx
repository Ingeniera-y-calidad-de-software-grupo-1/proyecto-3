import React, { useState, useEffect } from 'react';
import {
  apiIdentidad,
  ColorSemaforo,
  ConvencionCarga,
  DatosEntradaWellnessDto,
  EntradaEjercicioAvanceDto,
  ErrorApi,
  PercepcionEsfuerzo,
  VistaDetalleSesionDto,
} from '../services/api';
import { EncuestaWellnessFormulario, EncuestaWellnessResumen } from './EncuestaWellnessCard';
import { VolverButton } from './VolverButton';

interface AlumnoEntrenamientoSectionProps {
  sesionInicial: VistaDetalleSesionDto;
  retomadaInicial?: boolean;
  onActualizarSesion: (sesion: VistaDetalleSesionDto) => void;
  onVolver: () => void;
  onSesionExpirada: (mensaje: string) => void;
}

const OPCIONES_VALORACION: PercepcionEsfuerzo[] = [
  'FACIL',
  'ADECUADA',
  'DIFICIL',
  'NO_COMPLETADO',
];

function construirPercepcionesDesdeSesion(
  sesion: VistaDetalleSesionDto,
): Record<string, PercepcionEsfuerzo | null> {
  const mapa: Record<string, PercepcionEsfuerzo | null> = {};
  for (const ej of sesion.ejercicios) {
    mapa[ej.id] = ej.percepcion;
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
    case 'NO_COMPLETADO':
      return 'No completado';
    default:
      return 'Sin informar';
  }
}

function claseBotonPercepcion(opcion: PercepcionEsfuerzo, seleccionada: boolean): string {
  const variante =
    opcion === 'FACIL'
      ? 'percepcion-btn-facil'
      : opcion === 'ADECUADA'
        ? 'percepcion-btn-adecuada'
        : opcion === 'DIFICIL'
          ? 'percepcion-btn-dificil'
          : 'percepcion-btn-no-completado';
  return `percepcion-btn ${variante}${seleccionada ? ' percepcion-btn-selected' : ''}`;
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

function sanitizarMensajeError(err: unknown, fallback: string): string {
  const crudo = err instanceof Error ? err.message : '';
  const limpio = crudo.trim();
  if (!limpio) return fallback;
  if (
    /SQLSTATE|ER_CHECK_CONSTRAINT|SELECTs+|UPDATEs+|INSERTs+|QueryFailedError|TypeORM|stack/i.test(
      limpio,
    )
  ) {
    return fallback;
  }
  return limpio;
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
  const [percepcionPorEjercicio, setPercepcionPorEjercicio] = useState<
    Record<string, PercepcionEsfuerzo | null>
  >(() => construirPercepcionesDesdeSesion(sesionInicial));
  const [hayCambiosSinGuardar, setHayCambiosSinGuardar] = useState(false);
  const [resaltarFaltantesFinalizacion, setResaltarFaltantesFinalizacion] = useState(false);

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
    setSesion((prevSesion) => {
      const mismaSesionEnCurso =
        prevSesion.id === sesionInicial.id && sesionInicial.estado === 'EN_CURSO';
      if (mismaSesionEnCurso) {
        setPercepcionPorEjercicio((prevPercepciones) => {
          const desdeServidor = construirPercepcionesDesdeSesion(sesionInicial);
          const combinadas: Record<string, PercepcionEsfuerzo | null> = {};
          for (const ej of sesionInicial.ejercicios) {
            combinadas[ej.id] = prevPercepciones[ej.id] ?? desdeServidor[ej.id] ?? null;
          }
          return combinadas;
        });
      } else {
        setPercepcionPorEjercicio(construirPercepcionesDesdeSesion(sesionInicial));
        setHayCambiosSinGuardar(false);
        setResaltarFaltantesFinalizacion(false);
      }
      return sesionInicial;
    });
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

  const cambiarPercepcionEjercicio = (ejercicioId: string, nuevaPercepcion: PercepcionEsfuerzo) => {
    if (!esEnCurso) return;
    setErrorOperacion(null);
    setMensajeExito(null);
    setHayCambiosSinGuardar(true);
    setPercepcionPorEjercicio((prev) => ({
      ...prev,
      [ejercicioId]: nuevaPercepcion,
    }));
  };

  const construirPayloadAvance = (): EntradaEjercicioAvanceDto[] => {
    return sesion.ejercicios.map((ej) => ({
      ejercicioEnSesionId: ej.id,
      percepcion: percepcionPorEjercicio[ej.id] ?? null,
    }));
  };

  const manejarGuardarAvance = async (): Promise<boolean> => {
    if (guardandoAvance || finalizando || cancelando) return false;
    setGuardandoAvance(true);
    setErrorOperacion(null);
    setMensajeExito(null);

    try {
      const actualizada = await apiIdentidad.guardarAvanceSesion(sesion.id, {
        revisionEsperada: sesion.revision,
        ejercicios: construirPayloadAvance(),
      });
      setSesion(actualizada);
      setPercepcionPorEjercicio(construirPercepcionesDesdeSesion(actualizada));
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
        sanitizarMensajeError(err, 'No se pudo guardar el avance de la sesión. Intentá nuevamente.'),
      );
      return false;
    } finally {
      setGuardandoAvance(false);
    }
  };

  const manejarFinalizar = async () => {
    if (guardandoAvance || finalizando || cancelando) return;

    const ejerciciosSinValorar = sesion.ejercicios.filter(
      (ej) => (percepcionPorEjercicio[ej.id] ?? null) === null,
    );

    if (ejerciciosSinValorar.length > 0) {
      setResaltarFaltantesFinalizacion(true);
      setMensajeExito(null);
      setErrorOperacion(
        `Falta completar la valoración final en: ${ejerciciosSinValorar
          .map((ej) => `#${ej.orden} ${ej.nombreEjercicio}`)
          .join(', ')}.`,
      );
      return;
    }

    setFinalizando(true);
    setErrorOperacion(null);
    setMensajeExito(null);

    try {
      const finalizada = await apiIdentidad.finalizarSesion(sesion.id, {
        revisionEsperada: sesion.revision,
        ejercicios: construirPayloadAvance(),
      });
      setSesion(finalizada);
      setPercepcionPorEjercicio(construirPercepcionesDesdeSesion(finalizada));
      setHayCambiosSinGuardar(false);
      setResaltarFaltantesFinalizacion(false);
      setMensajeExito(
        '¡Entrenamiento finalizado! Revisá el semáforo de rendimiento según tu autovaloración.',
      );
      onActualizarSesion(finalizada);
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 401) {
        onSesionExpirada('Su sesión ha expirado. Ingrese nuevamente.');
        return;
      }
      setErrorOperacion(
        sanitizarMensajeError(
          err,
          'No se pudo finalizar el entrenamiento. Revisá tus respuestas e intentá nuevamente.',
        ),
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
      setPercepcionPorEjercicio(construirPercepcionesDesdeSesion(cancelada));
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
      <VolverButton
        etiqueta="Volver a mis planes"
        onClick={intentarVolver}
        testId="volver-desde-sesion-btn"
      />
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
        </div>
      </div>

      {/* Aviso si el plan fue actualizado mientras esta sesión ya estaba en curso */}
      {esEnCurso && sesion.planActualizadoDisponible && (
        <div
          className="alert alert-warning"
          role="status"
          style={{
            background: '#fffbeb',
            border: '1px solid #f59e0b',
            color: '#92400e',
            margin: '0.5rem 0',
          }}
          data-testid="aviso-plan-actualizado-en-curso"
        >
          <strong>
            Hay una actualización disponible del plan (v
            {sesion.planActualizadoDisponible.versionVigente})
          </strong>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.88rem' }}>
            Esta sesión comenzó con la versión v{sesion.versionPlan} y conserva su contenido
            original. Para aplicar la actualización inmediatamente, cancelá esta sesión e iniciá una
            nueva desde la versión vigente.
            {sesion.planActualizadoDisponible.motivoActualizacion
              ? ` Motivo: "${sesion.planActualizadoDisponible.motivoActualizacion}".`
              : ''}
          </p>
        </div>
      )}

      {/* Banner informativo de modalidad Circuito por Bloques (RIR y pausas no bloqueantes) */}
      {sesion.modalidad === 'CIRCUITO_SEMANAL' && (
        <div
          className="alert alert-info"
          style={{ margin: '0.75rem 0' }}
          data-testid="circuito-info-banner"
        >
          <strong>Modalidad Circuito por Bloques (Semana {sesion.semanaSeleccionada ?? 1})</strong>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem' }}>
            Consultá los ejercicios de cada estructura en el orden del plan. Las pausas y el RIR
            objetivo son indicaciones informativas: no imponen cronómetros bloqueantes. Al finalizar
            el entrenamiento, completá tu autovaloración de cada ejercicio para generar el semáforo.
          </p>
        </div>
      )}

      {/* Modal de aviso de cambios sin guardar al intentar salir (MCA-07.2) */}
      {mostrarAvisoSalidaSinGuardar && (
        <div
          className="card form-stack entrenamiento-modal-aviso"
          role="dialog"
          aria-labelledby="titulo-cambios-sin-guardar"
          data-testid="modal-cambios-sin-guardar"
        >
          <h3 id="titulo-cambios-sin-guardar">Tenés cambios sin guardar en tu sesión</h3>
          <p className="card-helper">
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

      {/* Resumen final de semáforo cuando la sesión está FINALIZADA */}
      {sesion.estado === 'FINALIZADA' && (
        <div className="account-summary" data-testid="sesion-resumen-final">
          <div className="summary-row">
            <span className="summary-label">Resumen del semáforo de la sesión:</span>
            <span className="summary-value" data-testid="sesion-conteo-semaforo">
              🟢 Verde: {sesion.resumenSemaforo.verdes} • 🟡 Amarillo:{' '}
              {sesion.resumenSemaforo.amarillos} • 🔴 Rojo: {sesion.resumenSemaforo.rojos}
            </span>
          </div>
          <div className="form-actions" style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onVolver}
              data-testid="volver-a-elegir-dia-btn"
            >
              Volver a elegir día
            </button>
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

      {/* Sección de Calentamiento (solo consulta, una vez por ocurrencia, sin seguimiento ni semáforo) */}
      {(sesion.calentamiento?.length ?? 0) > 0 && (
        <div className="plan-warmup-box" data-testid="sesion-calentamiento-section">
          <div className="plan-warmup-header">
            <div>
              <strong style={{ color: '#92400e', fontSize: '1rem' }}>
                Calentamiento ({sesion.calentamiento!.length} ejercicio(s))
              </strong>
              <p className="card-helper" style={{ margin: '0.2rem 0 0 0', color: '#92400e' }}>
                Referencia previa a los bloques principales. No requiere registro por serie ni
                valoración final.
              </p>
            </div>
          </div>
          <div className="form-stack" style={{ gap: '0.6rem' }}>
            {sesion.calentamiento!.map((cal) => {
              const videoAbiertoCal = videoAbiertoId === `cal-${cal.id}`;
              return (
                <div
                  key={cal.id}
                  className="profesor-item"
                  style={{
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    gap: '0.5rem',
                    background: '#ffffff',
                    borderColor: '#fde68a',
                    padding: '0.75rem 0.9rem',
                  }}
                  data-testid={`sesion-calentamiento-item-${cal.orden}`}
                >
                  <div className="list-header" style={{ marginBottom: 0 }}>
                    <div>
                      <div className="profesor-title-row">
                        <span className="profesor-name">
                          {cal.orden}. {cal.nombreEjercicio}
                        </span>
                        <span className="status-pill pill-info">{cal.grupoMuscular}</span>
                      </div>
                      <p
                        className="card-helper"
                        style={{ margin: '0.25rem 0 0 0', color: '#0f172a', fontWeight: 600 }}
                      >
                        {cal.cantidadSeries} serie(s) ×{' '}
                        {cal.modalidad === 'REPETICIONES'
                          ? `${cal.repeticionesPrescritas} repeticiones`
                          : `${cal.segundosPrescritos} segundos`}
                        {cal.notaCalentamiento ? ` • ${cal.notaCalentamiento}` : ''}
                      </p>
                      {cal.indicaciones && (
                        <p className="card-helper" style={{ margin: '0.2rem 0 0 0' }}>
                          <strong>Indicaciones:</strong> {cal.indicaciones}
                        </p>
                      )}
                    </div>
                    {cal.videoUrlEmbed && (
                      <div className="form-actions" style={{ margin: 0 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm entrenamiento-btn-video"
                          onClick={() =>
                            setVideoAbiertoId(videoAbiertoCal ? null : `cal-${cal.id}`)
                          }
                          data-testid={`sesion-calentamiento-video-btn-${cal.orden}`}
                        >
                          {videoAbiertoCal ? 'Ocultar video' : 'Ver video'}
                        </button>
                        {cal.videoUrlExterna && (
                          <a
                            href={cal.videoUrlExterna}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-outline btn-sm entrenamiento-link-youtube"
                          >
                            YouTube ↗
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                  {videoAbiertoCal && cal.videoUrlEmbed && (
                    <div>
                      <iframe
                        title={`Video de calentamiento: ${cal.nombreEjercicio}`}
                        src={cal.videoUrlEmbed}
                        width="100%"
                        height="220"
                        style={{ border: 0, borderRadius: '6px' }}
                        allowFullScreen
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Rutina de consulta y valoración final por ejercicio */}
      {sesion.modalidad === 'CIRCUITO_SEMANAL' ? (
        /* Organización por Estructura y Vueltas: Bloque → Vuelta → Ejercicios (consulta) + Valoración final */
        <div className="form-stack" data-testid="entrenamiento-circuito-container">
          {(['E1', 'E2', 'E3'] as const)
            .filter((bloque) => sesion.ejercicios.some((e) => (e.bloque ?? 'E1') === bloque))
            .map((bloque, bIdx, arrBloques) => {
              const ejsBloque = sesion.ejercicios.filter((e) => (e.bloque ?? 'E1') === bloque);
              const micropausa = ejsBloque[0]?.micropausaSegundos ?? 0;
              const macropausa = ejsBloque[0]?.macropausaSegundos ?? 0;
              const esUltimoBloque = bIdx === arrBloques.length - 1;

              return (
                <div
                  key={bloque}
                  className="card form-stack entrenamiento-bloque-card"
                  data-testid={`sesion-bloque-card-${bloque}`}
                >
                  {/* Cabecera compacta de la Estructura */}
                  <div className="list-header entrenamiento-bloque-header">
                    <div>
                      <div className="profesor-title-row">
                        <span className="status-pill pill-secondary entrenamiento-bloque-badge">
                          Estructura {bloque}
                        </span>
                        <span className="card-helper" style={{ fontSize: '0.9rem' }}>
                          {ejsBloque.length} ejercicio(s)
                        </span>
                      </div>
                      <p className="card-helper" style={{ margin: '0.35rem 0 0 0' }}>
                        ⏸ Micropausa: <strong>{micropausa} seg</strong>
                        {!esUltimoBloque ? (
                          <>
                            {' '}
                            • ⏸ Macropausa al finalizar bloque: <strong>{macropausa} seg</strong>
                          </>
                        ) : (
                          ' • Bloque final del entrenamiento'
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Ejercicios del día en esta estructura (una sola vez por ocurrencia) */}
                  <div className="form-stack" style={{ gap: '0.75rem' }}>
                    {ejsBloque.map((ej) => {
                      const reproduciendoVideo = videoAbiertoId === ej.id;

                      return (
                        <div
                          key={ej.id}
                          className="profesor-item entrenamiento-ejercicio-card"
                          data-testid={`rutina-ejercicio-${ej.orden}`}
                        >
                          <div className="list-header entrenamiento-ejercicio-header">
                            <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                              <div className="profesor-title-row">
                                <span className="profesor-name entrenamiento-ejercicio-nombre">
                                  #{ej.orden} • {ej.nombreEjercicio}
                                </span>
                                <span className="status-pill pill-info">{ej.grupoMuscular}</span>
                                {ej.modalidad === 'REPETICIONES' && ej.rirObjetivo !== null && (
                                  <span className="status-pill pill-info">
                                    RIR objetivo: {ej.rirObjetivo}
                                  </span>
                                )}
                              </div>
                              <p className="card-helper entrenamiento-prescripcion">
                                <strong>Prescripción:</strong>{' '}
                                {ej.modalidad === 'REPETICIONES'
                                  ? `${ej.repeticionesPrescritas} repeticiones`
                                  : `${ej.segundosPrescritos} segundos`}{' '}
                                • {ej.cargaPrescritaTexto} (
                                {formatearConvencionCarga(ej.admiteCarga, ej.convencionCarga)})
                              </p>
                              {ej.indicaciones && (
                                <p className="card-helper entrenamiento-indicaciones">
                                  <strong>Indicaciones:</strong> {ej.indicaciones}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Video demostrativo opcional */}
                          {ej.videoUrlEmbed && (
                            <div className="entrenamiento-video-section">
                              <div className="form-actions" style={{ margin: '0.25rem 0 0 0' }}>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm entrenamiento-btn-video"
                                  onClick={() =>
                                    setVideoAbiertoId(reproduciendoVideo ? null : ej.id)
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
                        </div>
                      );
                    })}
                  </div>

                  {/* Sección de Autovaloración final y Semáforo de rendimiento por ejercicio en el Bloque */}
                  <div className="form-stack entrenamiento-percepcion-bloque">
                    <h4>Valoración final y Semáforo de rendimiento — Estructura {bloque}</h4>
                    <p className="card-helper" style={{ margin: 0 }}>
                      Indicá cómo resultó cada ejercicio al completar el bloque. Esta autovaloración
                      define el semáforo al finalizar: Fácil o Adecuada (Verde), Difícil (Amarillo)
                      o No completado (Rojo).
                    </p>
                    {ejsBloque.map((ej) => {
                      const percepcionLocal = percepcionPorEjercicio[ej.id] ?? null;
                      const faltaValoracion =
                        esEnCurso && resaltarFaltantesFinalizacion && percepcionLocal === null;

                      return (
                        <div
                          key={`percepcion-${ej.id}`}
                          className={`card form-stack entrenamiento-percepcion-card${faltaValoracion ? ' percepcion-faltante' : ''}`}
                          data-testid={`sesion-ejercicio-card-${ej.orden}`}
                        >
                          <div className="list-header" style={{ marginBottom: 0 }}>
                            <div>
                              <span className="profesor-name" style={{ fontSize: '0.95rem' }}>
                                #{ej.orden} • {ej.nombreEjercicio}
                              </span>
                              {ej.semaforo && (
                                <div className="entrenamiento-semaforo-row">
                                  <span className="entrenamiento-semaforo-label">
                                    Semáforo de rendimiento:
                                  </span>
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

                            {/* Autovaloración del ejercicio */}
                            <div
                              className="account-summary entrenamiento-percepcion-controls"
                              data-testid={`percepcion-container-ej-${ej.orden}`}
                            >
                              <span className="entrenamiento-percepcion-label">
                                Percepción de dificultad:
                              </span>
                              {esEnCurso ? (
                                <div
                                  className="form-actions"
                                  role="group"
                                  aria-label={`Percepción de dificultad para ${ej.nombreEjercicio}`}
                                  style={{ display: 'inline-flex', margin: 0, gap: '0.4rem' }}
                                >
                                  {OPCIONES_VALORACION.map((opcion) => {
                                    const seleccionada = percepcionLocal === opcion;
                                    return (
                                      <button
                                        key={opcion}
                                        type="button"
                                        className={claseBotonPercepcion(opcion, seleccionada)}
                                        aria-pressed={seleccionada}
                                        onClick={() => cambiarPercepcionEjercicio(ej.id, opcion)}
                                        data-testid={`btn-percepcion-${ej.orden}-${opcion}`}
                                      >
                                        {seleccionada && (
                                          <span className="percepcion-btn-check" aria-hidden="true">
                                            ✓
                                          </span>
                                        )}
                                        <span>{formatearPercepcion(opcion)}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                <span
                                  className="status-pill pill-secondary"
                                  data-testid={`percepcion-lectura-ej-${ej.orden}`}
                                >
                                  {formatearPercepcion(percepcionLocal)}
                                </span>
                              )}
                            </div>
                          </div>

                          {faltaValoracion && (
                            <span className="entrenamiento-campo-faltante">
                              Seleccioná una valoración para este ejercicio antes de finalizar.
                            </span>
                          )}

                          {/* Explicación semáforo */}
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
                              <strong>Semáforo de rendimiento ({ej.semaforo.texto}):</strong>{' '}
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
        /* Presentación individual (consulta de rutina + valoración final por ejercicio) */
        <div className="form-stack">
          {sesion.ejercicios.map((ej) => {
            const percepcionLocal = percepcionPorEjercicio[ej.id] ?? null;
            const reproduciendoVideo = videoAbiertoId === ej.id;
            const faltaValoracion =
              esEnCurso && resaltarFaltantesFinalizacion && percepcionLocal === null;

            return (
              <div
                key={ej.id}
                className={`card form-stack entrenamiento-bloque-card${faltaValoracion ? ' percepcion-faltante' : ''}`}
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
                      <strong>Prescripción:</strong>{' '}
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
                    <span className="entrenamiento-semaforo-label">Semáforo de rendimiento</span>
                    <span
                      className="status-pill"
                      style={estilosBadgeSemaforo(ej.semaforo.color)}
                      data-testid={`semaforo-badge-ej-${ej.orden}`}
                    >
                      {iconoSemaforo(ej.semaforo.color)} Semáforo: {ej.semaforo.texto}
                    </span>
                  </div>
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

                <div
                  className="account-summary entrenamiento-percepcion-controls"
                  data-testid={`percepcion-container-ej-${ej.orden}`}
                >
                  <div className="list-header" style={{ width: '100%' }}>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        Percepción de dificultad:
                      </strong>
                      <p className="card-helper">
                        Autovaloración del ejercicio para el semáforo: Fácil o Adecuada (Verde),
                        Difícil (Amarillo) o No completado (Rojo).
                      </p>
                    </div>

                    {esEnCurso ? (
                      <div
                        className="form-actions"
                        role="group"
                        aria-label={`Percepción de dificultad para ${ej.nombreEjercicio}`}
                        style={{ gap: '0.4rem' }}
                      >
                        {OPCIONES_VALORACION.map((opcion) => {
                          const seleccionada = percepcionLocal === opcion;
                          return (
                            <button
                              key={opcion}
                              type="button"
                              className={claseBotonPercepcion(opcion, seleccionada)}
                              aria-pressed={seleccionada}
                              onClick={() => cambiarPercepcionEjercicio(ej.id, opcion)}
                              data-testid={`btn-percepcion-${ej.orden}-${opcion}`}
                            >
                              {seleccionada && (
                                <span className="percepcion-btn-check" aria-hidden="true">
                                  ✓
                                </span>
                              )}
                              <span>{formatearPercepcion(opcion)}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span
                        className="status-pill pill-secondary"
                        data-testid={`percepcion-lectura-ej-${ej.orden}`}
                      >
                        {formatearPercepcion(percepcionLocal)}
                      </span>
                    )}
                  </div>
                </div>

                {faltaValoracion && (
                  <span className="entrenamiento-campo-faltante">
                    Seleccioná una valoración para este ejercicio antes de finalizar.
                  </span>
                )}

                <div
                  className="account-summary"
                  style={{ ...estilosBadgeSemaforo(ej.semaforo.color), fontSize: '0.85rem' }}
                  data-testid={`semaforo-explicacion-ej-${ej.orden}`}
                >
                  <strong>Semáforo de rendimiento ({ej.semaforo.texto}):</strong>{' '}
                  {ej.semaforo.explicacion}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Acciones de la sesión en curso (Guardar avance, Finalizar, Cancelar) */}
      {esEnCurso && (
        <div
          className="card form-stack entrenamiento-footer-card"
          data-testid="acciones-sesion-en-curso"
        >
          {errorOperacion && (
            <div
              className="alert alert-error"
              role="alert"
              data-testid="sesion-error-acciones"
            >
              {errorOperacion}
            </div>
          )}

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
              className="card form-stack entrenamiento-modal-cancelar"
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
