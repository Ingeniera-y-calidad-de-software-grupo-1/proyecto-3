import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { FichaEjercicio } from '../../../domain/planes/ficha-ejercicio.vo';
import { Prescripcion } from '../../../domain/planes/prescripcion.vo';
import { EjercicioEnSesion } from '../../../domain/sesiones/ejercicio-en-sesion.entity';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import { EstadoSerie } from '../../../domain/sesiones/estado-serie.enum';
import { EstadoSesion } from '../../../domain/sesiones/estado-sesion.enum';
import { SerieRegistrada } from '../../../domain/sesiones/serie-registrada.entity';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { ContextoTransaccional, UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';
import { RegistrarEncuestaWellnessUseCase } from './registrar-encuesta-wellness.use-case';

function crearSesionPrueba(estado: EstadoSesion = EstadoSesion.EN_CURSO): SesionEntrenamiento {
  const ficha = FichaEjercicio.reconstruir({
    nombre: 'Sentadilla',
    grupoMuscular: 'Piernas',
    modalidad: ModalidadEjercicio.REPETICIONES,
    admiteCarga: true,
    convencionCarga: ConvencionCarga.TOTAL,
    indicaciones: null,
    video: null,
  });
  const prescripcion = Prescripcion.crear({
    modalidad: ModalidadEjercicio.REPETICIONES,
    admiteCarga: true,
    convencionCarga: ConvencionCarga.TOTAL,
    cantidadSeries: 1,
    repeticionesPrescritas: 8,
    segundosPrescritos: null,
    descansoSegundos: 60,
    cargaKg: null,
  });
  const ejercicio = EjercicioEnSesion.reconstruir({
    id: 'ej-ses-1',
    ocurrenciaPlanId: 'oc-1',
    ejercicioId: 'ej-1',
    orden: 1,
    fichaEjercicio: ficha,
    prescripcion,
    series: [
      SerieRegistrada.reconstruir(
        {
          ordinal: 1,
          estado: EstadoSerie.PENDIENTE,
          cumplioObjetivo: null,
          cargaUtilizada: null,
          motivoOmision: null,
        },
        true,
      ),
    ],
    percepcion: null,
  });

  return SesionEntrenamiento.reconstruir({
    id: 'ses-1',
    alumnoId: 'al-1',
    planId: 'plan-1',
    versionPlan: 1,
    nombrePlan: 'Plan Test',
    diaPlanId: 'dia-1',
    ordenDia: 1,
    nombreDia: 'Día 1',
    estado,
    revision: 1,
    ejercicios: [ejercicio],
    motivoCancelacion: null,
    wellness: null,
    iniciadaEn: new Date('2026-11-10T10:00:00.000Z'),
    actualizadaEn: new Date('2026-11-10T10:00:00.000Z'),
    cerradaEn: estado === EstadoSesion.EN_CURSO ? null : new Date('2026-11-10T11:00:00.000Z'),
  });
}

describe('RegistrarEncuestaWellnessUseCase — Concurrencia, bloqueos, revisión y reloj (DDD-02)', () => {
  const cuentaAlumno = Cuenta.reconstruir({
    id: 'cta-al-1',
    nombre: 'Alumno Test',
    correo: 'alumno@test.local',
    rol: RolCuenta.ALUMNO,
    estado: EstadoCuenta.ACTIVA,
    esAdministradorInicial: false,
  });
  const alumno = Alumno.reconstruir({
    id: 'al-1',
    cuentaId: 'cta-al-1',
    profesorResponsableId: 'cta-prof-1',
  });

  function crearUowMock(sesion: SesionEntrenamiento) {
    const bloqueos: string[] = [];
    const guardar = jest.fn(async () => undefined);

    const ctx = {
      repositorioCuenta: { buscarPorId: jest.fn(async () => cuentaAlumno) },
      repositorioAlumno: { buscarPorCuentaId: jest.fn(async () => alumno) },
      repositorioSesionEntrenamiento: {
        buscarPorId: jest.fn(async () => sesion),
        guardar,
      },
      bloquearAlumno: jest.fn(async (id: string) => {
        bloqueos.push(`alumno:${id}`);
      }),
      bloquearCuentasEnOrden: jest.fn(async (ids: string[]) => {
        bloqueos.push(`cuentas:${ids.join(',')}`);
      }),
      bloquearSesionEntrenamiento: jest.fn(async (id: string) => {
        bloqueos.push(`sesion:${id}`);
      }),
    } as unknown as ContextoTransaccional;

    const uow: UnidadDeTrabajo = {
      ejecutarEnTransaccion: async <T>(op: (c: ContextoTransaccional) => Promise<T>) => op(ctx),
    };

    return { uow, bloqueos, guardar };
  }

  it('adquiere bloqueos en jerarquía global (alumno -> cuentas -> sesión), incrementa revisión y usa el reloj inyectado', async () => {
    const sesion = crearSesionPrueba(EstadoSesion.EN_CURSO);
    const { uow, bloqueos, guardar } = crearUowMock(sesion);
    const instanteFijo = new Date('2026-11-10T10:15:30.000Z');
    const useCase = new RegistrarEncuestaWellnessUseCase(uow, { ahora: () => instanteFijo });

    const vista = await useCase.ejecutar({
      cuentaAlumnoAutenticadoId: 'cta-al-1',
      sesionId: 'ses-1',
      revisionEsperada: 1,
      fatiga: 4,
      calidadSueno: 5,
      dolorMuscular: 4,
      nivelEstres: 4,
      estadoAnimico: 5,
    });

    expect(bloqueos).toEqual(['alumno:al-1', 'cuentas:cta-al-1', 'sesion:ses-1']);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(vista.revision).toBe(2);
    expect(vista.actualizadaEn).toEqual(instanteFijo);
    expect(vista.wellness?.registradaEn).toEqual(instanteFijo);
  });

  it('rechaza con CONFLICTO_REVISION_SESION si la revisión esperada es obsoleta', async () => {
    const sesion = crearSesionPrueba(EstadoSesion.EN_CURSO);
    const { uow, guardar } = crearUowMock(sesion);
    const useCase = new RegistrarEncuestaWellnessUseCase(uow, {
      ahora: () => new Date('2026-11-10T10:20:00.000Z'),
    });

    await expect(
      useCase.ejecutar({
        cuentaAlumnoAutenticadoId: 'cta-al-1',
        sesionId: 'ses-1',
        revisionEsperada: 99,
        fatiga: 3,
        calidadSueno: 3,
        dolorMuscular: 3,
        nivelEstres: 3,
        estadoAnimico: 3,
      }),
    ).rejects.toMatchObject<Partial<ErrorDominioSesion>>({
      codigo: 'CONFLICTO_REVISION_SESION',
    });
    expect(guardar).not.toHaveBeenCalled();
  });

  it('impide registrar Wellness si la sesión ya fue cerrada (FINALIZADA o CANCELADA)', async () => {
    const sesionCerrada = crearSesionPrueba(EstadoSesion.FINALIZADA);
    const { uow, guardar } = crearUowMock(sesionCerrada);
    const useCase = new RegistrarEncuestaWellnessUseCase(uow, {
      ahora: () => new Date('2026-11-10T11:05:00.000Z'),
    });

    await expect(
      useCase.ejecutar({
        cuentaAlumnoAutenticadoId: 'cta-al-1',
        sesionId: 'ses-1',
        revisionEsperada: 1,
        fatiga: 4,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 4,
      }),
    ).rejects.toMatchObject<Partial<ErrorDominioSesion>>({
      codigo: 'SESION_CERRADA_INMUTABLE',
    });
    expect(guardar).not.toHaveBeenCalled();
  });
});
