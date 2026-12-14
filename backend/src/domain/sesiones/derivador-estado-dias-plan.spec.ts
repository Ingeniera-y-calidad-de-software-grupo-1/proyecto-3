import { DiaPlan } from '../planes/dia-plan.entity';
import { ModalidadPlan } from '../planes/modalidad-plan.enum';
import { DerivadorEstadoDiasPlan } from './derivador-estado-dias-plan.service';
import { EstadoSesion } from './estado-sesion.enum';
import { VistaResumenSesion } from './repositorio-sesion-entrenamiento.interface';

function crearResumen(
  overrides: Partial<VistaResumenSesion> & { id: string; diaPlanId: string; estado: EstadoSesion },
): VistaResumenSesion {
  return {
    id: overrides.id,
    alumnoId: 'al-1',
    planId: 'plan-1',
    versionPlan: 1,
    nombrePlan: 'Plan Test',
    diaPlanId: overrides.diaPlanId,
    ordenDia: 1,
    nombreDia: 'Día 1',
    modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
    semanaSeleccionada: 1,
    estado: overrides.estado,
    revision: 1,
    cantidadEjercicios: 2,
    seriesRealizadas: 0,
    seriesOmitidas: 0,
    seriesPendientes: 6,
    resumenSemaforo: { verdes: 1, amarillos: 0, rojos: 1 },
    motivoCancelacion: null,
    wellness: null,
    iniciadaEn: overrides.iniciadaEn ?? new Date('2026-11-10T10:00:00.000Z'),
    actualizadaEn: overrides.actualizadaEn ?? new Date('2026-11-10T10:30:00.000Z'),
    cerradaEn: overrides.cerradaEn ?? null,
  };
}

describe('DerivadorEstadoDiasPlan (servicio puro de dominio — DDD-01)', () => {
  it('deriva SIN_REALIZAR, REALIZADO, EN_CURSO (prioritario sobre REALIZADO) y cuenta días distintos sin contar CANCELADA', () => {
    const dias = [
      DiaPlan.crear('dia-2', 2, []),
      DiaPlan.crear('dia-1', 1, []),
      DiaPlan.crear('dia-3', 3, []),
    ];

    const sesiones: VistaResumenSesion[] = [
      // Día 1: 2 finalizadas + 1 en curso -> estado EN_CURSO, cantidadFinalizadas = 2, suma 1 a diasRealizados
      crearResumen({
        id: 'ses-1c',
        diaPlanId: 'dia-1',
        estado: EstadoSesion.EN_CURSO,
      }),
      crearResumen({
        id: 'ses-1b',
        diaPlanId: 'dia-1',
        estado: EstadoSesion.FINALIZADA,
        cerradaEn: new Date('2026-11-12T12:00:00.000Z'),
      }),
      crearResumen({
        id: 'ses-1a',
        diaPlanId: 'dia-1',
        estado: EstadoSesion.FINALIZADA,
        cerradaEn: new Date('2026-11-10T12:00:00.000Z'),
      }),
      // Día 2: solo cancelada -> SIN_REALIZAR, cantidadFinalizadas = 0
      crearResumen({
        id: 'ses-2-canc',
        diaPlanId: 'dia-2',
        estado: EstadoSesion.CANCELADA,
        cerradaEn: new Date('2026-11-11T12:00:00.000Z'),
      }),
      // Día 3: 1 finalizada (aunque tenga rojos) -> REALIZADO, suma 1 a diasRealizados
      crearResumen({
        id: 'ses-3',
        diaPlanId: 'dia-3',
        estado: EstadoSesion.FINALIZADA,
        cerradaEn: new Date('2026-11-13T12:00:00.000Z'),
      }),
    ];

    const resultado = DerivadorEstadoDiasPlan.derivar(dias, sesiones);

    expect(resultado.diasTotales).toBe(3);
    expect(resultado.diasRealizados).toBe(2);
    expect(resultado.dias.map((d) => d.diaPlanId)).toEqual(['dia-1', 'dia-2', 'dia-3']);

    expect(resultado.dias[0]).toMatchObject({
      diaPlanId: 'dia-1',
      estado: 'EN_CURSO',
      sesionEnCursoId: 'ses-1c',
      ultimaSesionFinalizadaId: 'ses-1b',
      cantidadFinalizadas: 2,
    });
    expect(resultado.dias[1]).toMatchObject({
      diaPlanId: 'dia-2',
      estado: 'SIN_REALIZAR',
      sesionEnCursoId: null,
      ultimaSesionFinalizadaId: null,
      cantidadFinalizadas: 0,
    });
    expect(resultado.dias[2]).toMatchObject({
      diaPlanId: 'dia-3',
      estado: 'REALIZADO',
      sesionEnCursoId: null,
      ultimaSesionFinalizadaId: 'ses-3',
      cantidadFinalizadas: 1,
    });
  });
});
