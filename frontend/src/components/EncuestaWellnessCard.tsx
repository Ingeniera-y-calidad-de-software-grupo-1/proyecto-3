import React, { useState, useMemo } from 'react';
import { DatosEntradaWellnessDto, NivelAlertaWellness, VistaWellnessDto } from '../services/api';

export const TEXTOS_WELLNESS = {
  fatiga: {
    5: 'Muy baja',
    4: 'Baja',
    3: 'Normal',
    2: 'Más cansado que lo normal',
    1: 'Muy fatigado',
  },
  calidadSueno: {
    5: 'Muy descansado',
    4: 'Bien',
    3: 'Dificultad para dormir',
    2: 'Sueño sin descanso',
    1: 'Insomnio',
  },
  dolorMuscular: {
    5: 'Muy bajo',
    4: 'Bajo',
    3: 'Normal',
    2: 'Aumento dolor / tensión',
    1: 'Muy dolorido/a',
  },
  nivelEstres: {
    5: 'Muy relajado',
    4: 'Relajado',
    3: 'Normal',
    2: 'Me siento estresado',
    1: 'Muy estresado',
  },
  estadoAnimico: {
    5: 'Muy positivo',
    4: 'Bien en general',
    3: 'Menos interesado en distintas actividades',
    2: 'Irritable con compañeros de equipo, familia y trabajo',
    1: 'Muy molesto, irritable, decaído',
  },
} as const;

type DimensionClave = keyof typeof TEXTOS_WELLNESS;

const DIMENSIONES: { clave: DimensionClave; titulo: string; icono: string }[] = [
  { clave: 'fatiga', titulo: 'Fatiga', icono: '⚡' },
  { clave: 'calidadSueno', titulo: 'Calidad del sueño', icono: '🌙' },
  { clave: 'dolorMuscular', titulo: 'Dolor muscular', icono: '💪' },
  { clave: 'nivelEstres', titulo: 'Nivel de estrés', icono: '🧠' },
  { clave: 'estadoAnimico', titulo: 'Estado anímico', icono: '😊' },
];

const COLORES_RESUMEN_VALOR: Record<number, string> = {
  5: '#15803d',
  4: '#15803d',
  3: '#854d0e',
  2: '#c2410c',
  1: '#b91c1c',
};

export function calcularAlertaWellness(promedio: number): NivelAlertaWellness {
  if (promedio >= 4.0) return 'VERDE';
  if (promedio >= 2.6) return 'AMARILLO';
  return 'ROJO';
}

export function formatearNivelAlerta(nivel: NivelAlertaWellness): {
  etiqueta: string;
  color: string;
  bgColor: string;
  icono: string;
} {
  switch (nivel) {
    case 'VERDE':
      return {
        etiqueta: 'Óptimo / Alta Recuperación',
        color: '#15803d',
        bgColor: '#dcfce7',
        icono: '🟢',
      };
    case 'AMARILLO':
      return {
        etiqueta: 'Moderado / Monitorear',
        color: '#854d0e',
        bgColor: '#fef9c3',
        icono: '🟡',
      };
    case 'ROJO':
      return {
        etiqueta: 'Alerta / Fatiga Alta',
        color: '#b91c1c',
        bgColor: '#fee2e2',
        icono: '🔴',
      };
  }
}

interface EncuestaWellnessFormularioProps {
  onGuardar: (datos: DatosEntradaWellnessDto) => Promise<void>;
  cargando?: boolean;
  onCancelar?: () => void;
}

export const EncuestaWellnessFormulario: React.FC<EncuestaWellnessFormularioProps> = ({
  onGuardar,
  cargando = false,
  onCancelar,
}) => {
  const [respuestas, setRespuestas] = useState<Partial<Record<DimensionClave, number>>>({});
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null);

  const totalRespondidas = Object.keys(respuestas).length;
  const estaCompleta = totalRespondidas === 5;

  const { total, promedio, nivelAlerta } = useMemo(() => {
    if (!estaCompleta) {
      return { total: 0, promedio: 0, nivelAlerta: 'AMARILLO' as NivelAlertaWellness };
    }
    const suma = Object.values(respuestas).reduce((acc, v) => acc + (v ?? 0), 0);
    const prom = Number((suma / 5).toFixed(2));
    return {
      total: suma,
      promedio: prom,
      nivelAlerta: calcularAlertaWellness(prom),
    };
  }, [respuestas, estaCompleta]);

  const seleccionarOpcion = (dimension: DimensionClave, valor: number) => {
    setErrorValidacion(null);
    setRespuestas((prev) => ({ ...prev, [dimension]: valor }));
  };

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!estaCompleta) {
      setErrorValidacion('Por favor responde las 5 preguntas antes de confirmar.');
      return;
    }

    try {
      await onGuardar({
        fatiga: respuestas.fatiga!,
        calidadSueno: respuestas.calidadSueno!,
        dolorMuscular: respuestas.dolorMuscular!,
        nivelEstres: respuestas.nivelEstres!,
        estadoAnimico: respuestas.estadoAnimico!,
      });
    } catch (err) {
      setErrorValidacion(err instanceof Error ? err.message : 'Error al registrar encuesta.');
    }
  };

  const alertaInfo = formatearNivelAlerta(nivelAlerta);

  return (
    <form
      onSubmit={manejarEnvio}
      className="card form-stack wellness-card"
      data-testid="seccion-encuesta-wellness"
    >
      <div className="list-header" style={{ marginBottom: '0.25rem' }}>
        <div>
          <span className="badge-system">
            Cuestionario Pre-Entrenamiento • McLean et al. (2010)
          </span>
          <h3 className="wellness-card-title">Encuesta de Bienestar (Wellness)</h3>
          <p className="card-helper" style={{ margin: 0 }}>
            Evalúa tu estado antes de iniciar el entrenamiento. La escala va de{' '}
            <strong>5 (Muy bien)</strong> a <strong>1 (Crítico)</strong>.
          </p>
        </div>
      </div>

      {errorValidacion && (
        <div className="alert alert-error" role="alert" data-testid="wellness-error-validacion">
          {errorValidacion}
        </div>
      )}

      <div className="wellness-questions-list">
        {DIMENSIONES.map(({ clave, titulo, icono }) => {
          const valorSeleccionado = respuestas[clave];
          const labelId = `wellness-label-${clave}`;
          return (
            <div key={clave} className="wellness-question-box" data-testid={`wellness-fila-${clave}`}>
              <div className="wellness-question-header">
                <span id={labelId} className="wellness-question-label">
                  {icono} {titulo}
                </span>
                {valorSeleccionado && (
                  <span className="wellness-selected-value">
                    {TEXTOS_WELLNESS[clave][valorSeleccionado as 1 | 2 | 3 | 4 | 5]} (
                    {valorSeleccionado})
                  </span>
                )}
              </div>

              <div className="wellness-options-grid" role="group" aria-labelledby={labelId}>
                {([5, 4, 3, 2, 1] as const).map((num) => {
                  const textoOpcion = TEXTOS_WELLNESS[clave][num];
                  const estaActiva = valorSeleccionado === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={cargando}
                      aria-pressed={estaActiva}
                      onClick={() => seleccionarOpcion(clave, num)}
                      data-testid={`wellness-opcion-${clave}-${num}`}
                      className={`wellness-option-btn${estaActiva ? ' wellness-option-selected' : ''}`}
                    >
                      <span className="wellness-option-num-row">
                        {estaActiva && (
                          <span className="wellness-option-check" aria-hidden="true">
                            ✓
                          </span>
                        )}
                        <span>{num}</span>
                      </span>
                      <span className="wellness-option-desc">{textoOpcion}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Indicador de cálculo en tiempo real */}
      {estaCompleta && (
        <div
          className="wellness-preview-box"
          style={{
            backgroundColor: alertaInfo.bgColor,
            border: `1px solid ${alertaInfo.color}`,
          }}
          data-testid="wellness-preview-promedio"
        >
          <div>
            <strong>Índice de Bienestar Calculado: </strong>
            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: alertaInfo.color }}>
              {promedio.toFixed(2)} / 5.00
            </span>{' '}
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              (Puntaje Total: {total} / 25)
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontWeight: 700,
              color: alertaInfo.color,
            }}
          >
            <span>{alertaInfo.icono}</span>
            <span>{alertaInfo.etiqueta}</span>
          </div>
        </div>
      )}

      <div className="form-actions" style={{ marginTop: '0.25rem' }}>
        {onCancelar && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={cargando}
            onClick={onCancelar}
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={!estaCompleta || cargando}
          data-testid="guardar-encuesta-wellness-btn"
        >
          {cargando ? 'Registrando...' : 'Confirmar Encuesta Wellness'}
        </button>
      </div>
    </form>
  );
};

interface EncuestaWellnessResumenProps {
  wellness: VistaWellnessDto;
  titulo?: string;
  dataTestId?: string;
}

export const EncuestaWellnessResumen: React.FC<EncuestaWellnessResumenProps> = ({
  wellness,
  titulo = 'Encuesta de Bienestar (Wellness) del Día',
  dataTestId = 'resumen-wellness-card',
}) => {
  const alertaInfo = formatearNivelAlerta(wellness.nivelAlerta);

  const itemsResumen = [
    {
      clave: 'fatiga',
      etiqueta: '⚡ Fatiga',
      valor: wellness.fatiga,
      texto: wellness.fatigaTexto,
    },
    {
      clave: 'calidadSueno',
      etiqueta: '🌙 Calidad del sueño',
      valor: wellness.calidadSueno,
      texto: wellness.calidadSuenoTexto,
    },
    {
      clave: 'dolorMuscular',
      etiqueta: '💪 Dolor muscular',
      valor: wellness.dolorMuscular,
      texto: wellness.dolorMuscularTexto,
    },
    {
      clave: 'nivelEstres',
      etiqueta: '🧠 Nivel de estrés',
      valor: wellness.nivelEstres,
      texto: wellness.nivelEstresTexto,
    },
    {
      clave: 'estadoAnimico',
      etiqueta: '😊 Estado anímico',
      valor: wellness.estadoAnimico,
      texto: wellness.estadoAnimicoTexto,
    },
  ];

  return (
    <div
      className="card wellness-resumen-card"
      data-testid={dataTestId}
      style={{ borderTop: `3px solid ${alertaInfo.color}` }}
    >
      <div className="wellness-resumen-header">
        <div>
          <span className="badge-system">Monitoreo Wellness • McLean et al. (2010)</span>
          <h4 style={{ margin: '0.2rem 0', color: '#0f172a' }}>{titulo}</h4>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Registrada: {new Date(wellness.registradaEn).toLocaleString('es-AR')}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: alertaInfo.bgColor,
            padding: '0.45rem 0.85rem',
            borderRadius: '0.5rem',
            border: `1px solid ${alertaInfo.color}`,
          }}
        >
          <span style={{ fontSize: '1.1rem' }}>{alertaInfo.icono}</span>
          <div>
            <div style={{ fontWeight: 800, color: alertaInfo.color, fontSize: '0.95rem' }}>
              Promedio: {wellness.promedio.toFixed(2)} / 5.00
            </div>
            <div style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 500 }}>
              Total: {wellness.puntajeTotal} / 25 • {alertaInfo.etiqueta}
            </div>
          </div>
        </div>
      </div>

      <div className="wellness-resumen-grid">
        {itemsResumen.map((item) => (
          <div key={item.clave} className="wellness-resumen-item">
            <span className="wellness-resumen-dim">{item.etiqueta}</span>
            <strong
              className="wellness-resumen-val"
              style={{ color: COLORES_RESUMEN_VALOR[item.valor] ?? '#0f172a' }}
            >
              {item.valor} — {item.texto}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
};
