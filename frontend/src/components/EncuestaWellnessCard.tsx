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

const COLORES_OPCION: Record<
  number,
  { bg: string; border: string; text: string; darkText: string }
> = {
  5: { bg: '#dcfce7', border: '#22c55e', text: '#15803d', darkText: '#ffffff' },
  4: { bg: '#ecfdf5', border: '#4ade80', text: '#16a34a', darkText: '#ffffff' },
  3: { bg: '#fef9c3', border: '#facc15', text: '#854d0e', darkText: '#1c1917' },
  2: { bg: '#ffedd5', border: '#fb923c', text: '#c2410c', darkText: '#ffffff' },
  1: { bg: '#fee2e2', border: '#f87171', text: '#b91c1c', darkText: '#ffffff' },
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
      className="card form-stack"
      data-testid="seccion-encuesta-wellness"
      style={{
        border: '2px solid #3b82f6',
        backgroundColor: '#f8fafc',
        borderRadius: '8px',
        padding: '1.25rem',
      }}
    >
      <div className="list-header" style={{ marginBottom: '0.75rem' }}>
        <div>
          <span className="badge-system">
            Cuestionario Pre-Entrenamiento • McLean et al. (2010)
          </span>
          <h3 style={{ margin: '0.25rem 0', color: '#1e293b' }}>
            Encuesta de Bienestar (Wellness)
          </h3>
          <p className="card-helper" style={{ margin: 0 }}>
            Evalúa tu estado antes de iniciar el entrenamiento. La escala va de{' '}
            <strong>5 (Muy bien)</strong> a <strong>1 (Crítico)</strong>.
          </p>
        </div>
      </div>

      {errorValidacion && (
        <div className="alert alert-danger" data-testid="wellness-error-validacion">
          {errorValidacion}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {DIMENSIONES.map(({ clave, titulo, icono }) => {
          const valorSeleccionado = respuestas[clave];
          return (
            <div
              key={clave}
              style={{
                background: 'var(--surface-elevated)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '6px',
                padding: '0.75rem 1rem',
              }}
              data-testid={`wellness-fila-${clave}`}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.5rem',
                }}
              >
                <label style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {icono} {titulo}
                </label>
                {valorSeleccionado && (
                  <span
                    style={{
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: COLORES_OPCION[valorSeleccionado].text,
                    }}
                  >
                    {TEXTOS_WELLNESS[clave][valorSeleccionado as 1 | 2 | 3 | 4 | 5]} (
                    {valorSeleccionado})
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '0.5rem',
                }}
              >
                {([5, 4, 3, 2, 1] as const).map((num) => {
                  const textoOpcion = TEXTOS_WELLNESS[clave][num];
                  const estaActiva = valorSeleccionado === num;
                  const colores = COLORES_OPCION[num];
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={cargando}
                      onClick={() => seleccionarOpcion(clave, num)}
                      data-testid={`wellness-opcion-${clave}-${num}`}
                      style={{
                        padding: '0.5rem 0.4rem',
                        fontSize: '0.8rem',
                        textAlign: 'center',
                        borderRadius: '6px',
                        cursor: cargando ? 'not-allowed' : 'pointer',
                        border: estaActiva ? `2px solid ${colores.border}` : '1px solid rgba(255, 255, 255, 0.18)',
                        backgroundColor: estaActiva ? colores.bg : 'rgba(15, 23, 42, 0.5)',
                        fontWeight: estaActiva ? 700 : 500,
                        color: estaActiva ? colores.text : 'var(--text-secondary)',
                        boxShadow: estaActiva ? '0 0 0 2px rgba(59, 130, 246, 0.2)' : 'none',
                        transition: 'all 0.15s ease-in-out',
                      }}
                    >
                      <div style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '2px' }}>
                        {num}
                      </div>
                      <div style={{ fontSize: '0.75rem', lineHeight: 1.2 }}>{textoOpcion}</div>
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
          style={{
            background: alertaInfo.bgColor,
            border: `1px solid ${alertaInfo.color}`,
            borderRadius: '6px',
            padding: '0.75rem 1rem',
            marginTop: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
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

      <div className="form-actions" style={{ marginTop: '0.75rem' }}>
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

  return (
    <div
      className="card"
      data-testid={dataTestId}
      style={{
        border: `1px solid ${alertaInfo.color}`,
        backgroundColor: 'var(--surface-elevated)',
        borderRadius: '8px',
        padding: '1rem',
        marginBottom: '1rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '0.5rem',
          marginBottom: '0.75rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          paddingBottom: '0.5rem',
        }}
      >
        <div>
          <span className="badge-system">Monitoreo Wellness • McLean et al. (2010)</span>
          <h4 style={{ margin: '0.2rem 0', color: 'var(--text-primary)' }}>{titulo}</h4>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Registrada: {new Date(wellness.registradaEn).toLocaleString('es-AR')}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: alertaInfo.bgColor,
            padding: '0.4rem 0.8rem',
            borderRadius: '6px',
            border: `1px solid ${alertaInfo.color}`,
          }}
        >
          <span style={{ fontSize: '1.1rem' }}>{alertaInfo.icono}</span>
          <div>
            <div style={{ fontWeight: 800, color: alertaInfo.color, fontSize: '0.95rem' }}>
              Promedio: {wellness.promedio.toFixed(2)} / 5.00
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Total: {wellness.puntajeTotal} / 25 • {alertaInfo.etiqueta}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '0.5rem',
        }}
      >
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.45)',
            padding: '0.5rem',
            borderRadius: '4px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>⚡ Fatiga</span>
          <strong style={{ fontSize: '0.85rem', color: COLORES_OPCION[wellness.fatiga]?.text }}>
            {wellness.fatiga} — {wellness.fatigaTexto}
          </strong>
        </div>

        <div
          style={{
            background: 'rgba(15, 23, 42, 0.45)',
            padding: '0.5rem',
            borderRadius: '4px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
            🌙 Calidad del sueño
          </span>
          <strong
            style={{ fontSize: '0.85rem', color: COLORES_OPCION[wellness.calidadSueno]?.text }}
          >
            {wellness.calidadSueno} — {wellness.calidadSuenoTexto}
          </strong>
        </div>

        <div
          style={{
            background: 'rgba(15, 23, 42, 0.45)',
            padding: '0.5rem',
            borderRadius: '4px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
            💪 Dolor muscular
          </span>
          <strong
            style={{ fontSize: '0.85rem', color: COLORES_OPCION[wellness.dolorMuscular]?.text }}
          >
            {wellness.dolorMuscular} — {wellness.dolorMuscularTexto}
          </strong>
        </div>

        <div
          style={{
            background: 'rgba(15, 23, 42, 0.45)',
            padding: '0.5rem',
            borderRadius: '4px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
            🧠 Nivel de estrés
          </span>
          <strong
            style={{ fontSize: '0.85rem', color: COLORES_OPCION[wellness.nivelEstres]?.text }}
          >
            {wellness.nivelEstres} — {wellness.nivelEstresTexto}
          </strong>
        </div>

        <div
          style={{
            background: 'rgba(15, 23, 42, 0.45)',
            padding: '0.5rem',
            borderRadius: '4px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
            😊 Estado anímico
          </span>
          <strong
            style={{ fontSize: '0.85rem', color: COLORES_OPCION[wellness.estadoAnimico]?.text }}
          >
            {wellness.estadoAnimico} — {wellness.estadoAnimicoTexto}
          </strong>
        </div>
      </div>
    </div>
  );
};
