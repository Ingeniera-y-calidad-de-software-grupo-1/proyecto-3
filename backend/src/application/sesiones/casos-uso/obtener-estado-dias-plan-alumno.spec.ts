import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { BloqueEstructura } from '../../../domain/planes/bloque-estructura.enum';
import { DatosPrescripcionBorrador } from '../../../domain/planes/datos-prescripcion-borrador.vo';
import { DiaPlan } from '../../../domain/planes/dia-plan.entity';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { OcurrenciaPlan } from '../../../domain/planes/ocurrencia-plan.entity';
import { PlanEntrenamiento } from '../../../domain/planes/plan-entrenamiento.entity';
import { RepositorioPlan } from '../../../domain/planes/repositorio-plan.interface';
import { SeccionDiaPlan } from '../../../domain/planes/seccion-dia-plan.enum';
import { EncuestaWellness } from '../../../domain/sesiones/encuesta-wellness.vo';
import { Motivo } from '../../../domain/sesiones/motivo.vo';
import { PercepcionEsfuerzo } from '../../../domain/sesiones/percepcion-esfuerzo.enum';
import {
  RepositorioSesionEntrenamiento,
  VistaResumenSesion,
  construirVistaResumenSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { ObtenerEstadoDiasPlanAlumnoUseCase } from './obtener-estado-dias-plan-alumno.use-case';

describe('ObtenerEstadoDiasPlanAlumnoUseCase (estado derivado por alumno + plan/versión + día + semana)', () => {
  const ahora = new Date('2026-06-15T15:00:00.000Z');
  const fechaArgentina = '2026-06-15';

  let cuentaAlumno: Cuenta;
  let otraCuentaAlumno: Cuenta;
  let alumno: Alumno;
  let otroAlumno: Alumno;
  let ejercicio: Ejercicio;
  let planV1: PlanEntrenamiento;
  let planV2: PlanEntrenamiento;
  let planIndividual: PlanEntrenamiento;

  let sesionesPersistidas: SesionEntrenamiento[];
  let useCase: ObtenerEstadoDiasPlanAlumnoUseCase;

  beforeEach(() => {
    cuentaAlumno = Cuenta.reconstruir({
      id: 'cta-alu-1',
      nombre: 'Pablo Alumno',
      correo: 'pablo@gym.local',
      rol: RolCuenta.ALUMNO,
      estado: EstadoCuenta.ACTIVA,
      esAdministradorInicial: false,
    });
    otraCuentaAlumno = Cuenta.reconstruir({
      id: 'cta-alu-2',
      nombre: 'Otro Alumno',
      correo: 'otro@gym.local',
      rol: RolCuenta.ALUMNO,
      estado: EstadoCuenta.ACTIVA,
      esAdministradorInicial: false,
    });
    alumno = Alumno.crear({
      id: 'alu-1',
      cuentaId: cuentaAlumno.id,
      profesorResponsableId: 'prof-1',
    });
    otroAlumno = Alumno.crear({
      id: 'alu-2',
      cuentaId: otraCuentaAlumno.id,
      profesorResponsableId: 'prof-1',
    });

    ejercicio = Ejercicio.crear({
      id: 'ej-1',
      nombre: 'Sentadilla',
      grupoMuscular: 'Piernas',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.TOTAL,
      indicaciones: 'Firme.',
      enlaceVideo: null,
    });
    const ejerciciosMap = new Map([[ejercicio.id, ejercicio]]);

    const crearOc = (id: string, bloque: BloqueEstructura | null, series: number | null) =>
      OcurrenciaPlan.crearEnBorrador({
        id,
        ejercicioId: ejercicio.id,
        orden: 1,
        seccion: SeccionDiaPlan.PRINCIPAL,
        bloque,
        datosBorrador: DatosPrescripcionBorrador.crear({
          modalidadReferencia: ejercicio.modalidad,
          admiteCargaReferencia: ejercicio.admiteCarga,
          convencionCargaReferencia: ejercicio.convencionCarga,
          cantidadSeries: series,
          repeticionesPrescritas: series ? 10 : null,
          segundosPrescritos: null,
          descansoSegundos: series ? 60 : null,
          cargaKg: 60,
        }),
      });

    planV1 = PlanEntrenamiento.crearBorrador({
      id: 'plan-v1',
      alumnoId: alumno.id,
      autorId: 'prof-1',
      modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
      nombre: 'Plan Circuito',
      objetivoEntrenamiento: 'Fuerza',
      fechaInicioPropuesta: fechaArgentina,
      semanas: 2,
      dias: [
        DiaPlan.crear('dia-v1-1', 1, [crearOc('oc-v1-1', BloqueEstructura.E1, null)]),
        DiaPlan.crear('dia-v1-2', 2, [crearOc('oc-v1-2', BloqueEstructura.E1, null)]),
      ],
      configuracionEstructuras: [
        {
          estructura: BloqueEstructura.E1,
          micropausaSegundos: 30,
          macropausaSegundos: 90,
          semanas: [
            { semana: 1, vueltas: 3, repeticiones: 10, segundos: null, rirObjetivo: 2 },
            { semana: 2, vueltas: 4, repeticiones: 8, segundos: null, rirObjetivo: 1 },
          ],
        },
      ],
    });
    planV1.publicar({
      revisionEsperada: 1,
      fechaActualArgentina: fechaArgentina,
      instantePublicacion: ahora,
      ejerciciosPorId: ejerciciosMap,
      planesPublicadosExistentes: [],
    });

    let idSeq = 1;
    planV2 = PlanEntrenamiento.crearBorradorActualizacion({
      id: 'plan-v2',
      planBase: planV1,
      autorId: 'prof-1',
      fechaActualArgentina: fechaArgentina,
      generarIdDia: () => `dia-v2-${idSeq++}`,
      generarIdOcurrencia: () => `oc-v2-${idSeq++}`,
    });
    planV2.publicar({
      revisionEsperada: 1,
      fechaActualArgentina: fechaArgentina,
      instantePublicacion: ahora,
      ejerciciosPorId: ejerciciosMap,
      planesPublicadosExistentes: [planV1],
      planBase: planV1,
      motivoActualizacion: 'Ajuste de prueba',
    });

    planIndividual = PlanEntrenamiento.crearBorrador({
      id: 'plan-ind',
      alumnoId: alumno.id,
      autorId: 'prof-1',
      modalidad: ModalidadPlan.INDIVIDUAL,
      nombre: 'Plan Individual',
      objetivoEntrenamiento: 'Base',
      fechaInicioPropuesta: fechaArgentina,
      semanas: 1,
      dias: [DiaPlan.crear('dia-ind-1', 1, [crearOc('oc-ind-1', null, 3)])],
    });
    planIndividual.publicar({
      revisionEsperada: 1,
      fechaActualArgentina: fechaArgentina,
      instantePublicacion: ahora,
      ejerciciosPorId: ejerciciosMap,
      planesPublicadosExistentes: [],
    });

    sesionesPersistidas = [];

    const cuentas = new Map([
      [cuentaAlumno.id, cuentaAlumno],
      [otraCuentaAlumno.id, otraCuentaAlumno],
    ]);
    const alumnosPorCuenta = new Map([
      [cuentaAlumno.id, alumno],
      [otraCuentaAlumno.id, otroAlumno],
    ]);
    const planes = new Map([
      [planV1.id, planV1],
      [planV2.id, planV2],
      [planIndividual.id, planIndividual],
    ]);

    const repoCuenta = {
      buscarPorId: async (id: string) => cuentas.get(id) ?? null,
    } as unknown as RepositorioCuenta;
    const repoAlumno = {
      buscarPorCuentaId: async (ctaId: string) => alumnosPorCuenta.get(ctaId) ?? null,
    } as unknown as RepositorioAlumno;
    const repoPlan = {
      buscarPorId: async (id: string) => planes.get(id) ?? null,
    } as unknown as RepositorioPlan;
    const repoSesion = {
      listarResumenesPorAlumnoYPlan: async (
        alumnoId: string,
        planId: string,
        semana: number | null,
      ): Promise<VistaResumenSesion[]> =>
        sesionesPersistidas
          .filter(
            (s) =>
              s.alumnoId === alumnoId &&
              s.planId === planId &&
              (semana === null
                ? s.semanaSeleccionada === null
                : s.semanaSeleccionada === semana),
          )
          .sort((a, b) => b.iniciadaEn.getTime() - a.iniciadaEn.getTime())
          .map((s) => construirVistaResumenSesion(s)),
    } as unknown as RepositorioSesionEntrenamiento;

    useCase = new ObtenerEstadoDiasPlanAlumnoUseCase(repoCuenta, repoAlumno, repoPlan, repoSesion);
  });

  function crearWellness() {
    return EncuestaWellness.crear({
      fatiga: 4,
      calidadSueno: 4,
      dolorMuscular: 4,
      nivelEstres: 4,
      estadoAnimico: 4,
      registradaEn: ahora,
    });
  }

  it('finalizar Día 1 de Semana 1 lo marca REALIZADO (incluso con semáforo rojo) sin afectar Día 2, Semana 2 ni otra versión, y una cancelación no cuenta como realización', async () => {
    const dia1V2 = planV2.dias[0];
    const dia2V2 = planV2.dias[1];

    // Sesión finalizada en Día 1 Semana 1 de v2 con semáforo ROJO (NO_COMPLETADO)
    const sesDia1Roja = SesionEntrenamiento.iniciarDesdeDiaPlan({
      id: 'ses-d1-s1-roja',
      alumnoId: alumno.id,
      plan: planV2,
      diaPlanId: dia1V2.id,
      semana: 1,
      wellness: crearWellness(),
      fechaActualArgentina: fechaArgentina,
      generarIdEjercicioEnSesion: () => 'ej-ses-1',
      fechaInicio: new Date('2026-06-15T10:00:00.000Z'),
    });
    sesDia1Roja.finalizar({
      revisionEsperada: 1,
      ejercicios: [
        {
          ejercicioEnSesionId: sesDia1Roja.ejercicios[0].id,
          percepcion: PercepcionEsfuerzo.NO_COMPLETADO,
        },
      ],
      fechaCierre: new Date('2026-06-15T10:30:00.000Z'),
    });
    sesionesPersistidas.push(sesDia1Roja);

    // Sesión CANCELADA en Día 2 Semana 1 de v2 -> NO debe marcar Día 2 como realizado
    const sesDia2Cancelada = SesionEntrenamiento.iniciarDesdeDiaPlan({
      id: 'ses-d2-s1-cancelada',
      alumnoId: alumno.id,
      plan: planV2,
      diaPlanId: dia2V2.id,
      semana: 1,
      wellness: crearWellness(),
      fechaActualArgentina: fechaArgentina,
      generarIdEjercicioEnSesion: () => 'ej-ses-2',
      fechaInicio: new Date('2026-06-15T11:00:00.000Z'),
    });
    sesDia2Cancelada.cancelar({
      motivo: Motivo.crear('Tuve que retirarme.'),
      revisionEsperada: 1,
      fechaCierre: new Date('2026-06-15T11:10:00.000Z'),
    });
    sesionesPersistidas.push(sesDia2Cancelada);

    // 1. Consulta Semana 1 de v2
    const resV2S1 = await useCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumno.id,
      planId: planV2.id,
      semana: 1,
    });
    expect(resV2S1.dias[0].estado).toBe('REALIZADO');
    expect(resV2S1.dias[0].ultimaSesionFinalizadaId).toBe('ses-d1-s1-roja');
    expect(resV2S1.dias[0].cantidadFinalizadas).toBe(1);
    expect(resV2S1.sesiones.find((s) => s.id === 'ses-d1-s1-roja')?.resumenSemaforo.rojos).toBe(1);
    expect(resV2S1.dias[1].estado).toBe('SIN_REALIZAR');

    // 2. Consulta Semana 2 de v2 -> Día 1 sigue SIN_REALIZAR
    const resV2S2 = await useCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumno.id,
      planId: planV2.id,
      semana: 2,
    });
    expect(resV2S2.dias[0].estado).toBe('SIN_REALIZAR');
    expect(resV2S2.dias[1].estado).toBe('SIN_REALIZAR');

    // 3. Consulta Semana 1 de v1 -> no mezcla estados con v2
    const resV1S1 = await useCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumno.id,
      planId: planV1.id,
      semana: 1,
    });
    expect(resV1S1.dias[0].estado).toBe('SIN_REALIZAR');
  });

  it('repetir un día conserva historial y prioriza EN_CURSO si hay una nueva sesión abierta; soporta INDIVIDUAL (semana null) y rechaza acceso de otro alumno', async () => {
    const dia1V2 = planV2.dias[0];

    const ses1 = SesionEntrenamiento.iniciarDesdeDiaPlan({
      id: 'ses-rep-1',
      alumnoId: alumno.id,
      plan: planV2,
      diaPlanId: dia1V2.id,
      semana: 1,
      wellness: crearWellness(),
      fechaActualArgentina: fechaArgentina,
      generarIdEjercicioEnSesion: () => 'ej-ses-r1',
      fechaInicio: new Date('2026-06-15T09:00:00.000Z'),
    });
    ses1.finalizar({
      revisionEsperada: 1,
      ejercicios: [
        {
          ejercicioEnSesionId: ses1.ejercicios[0].id,
          percepcion: PercepcionEsfuerzo.ADECUADA,
        },
      ],
      fechaCierre: new Date('2026-06-15T09:30:00.000Z'),
    });

    const ses2Abierta = SesionEntrenamiento.iniciarDesdeDiaPlan({
      id: 'ses-rep-2-abierta',
      alumnoId: alumno.id,
      plan: planV2,
      diaPlanId: dia1V2.id,
      semana: 1,
      wellness: crearWellness(),
      fechaActualArgentina: fechaArgentina,
      generarIdEjercicioEnSesion: () => 'ej-ses-r2',
      fechaInicio: new Date('2026-06-15T14:00:00.000Z'),
    });
    sesionesPersistidas.push(ses1, ses2Abierta);

    const res = await useCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumno.id,
      planId: planV2.id,
      semana: 1,
    });
    expect(res.dias[0].estado).toBe('EN_CURSO');
    expect(res.dias[0].sesionEnCursoId).toBe('ses-rep-2-abierta');
    expect(res.dias[0].cantidadFinalizadas).toBe(1);
    expect(res.dias[0].ultimaSesionFinalizadaId).toBe('ses-rep-1');
    expect(res.sesiones).toHaveLength(2);

    // Plan INDIVIDUAL (semana null)
    const sesInd = SesionEntrenamiento.iniciarDesdeDiaPlan({
      id: 'ses-ind-1',
      alumnoId: alumno.id,
      plan: planIndividual,
      diaPlanId: planIndividual.dias[0].id,
      wellness: crearWellness(),
      fechaActualArgentina: fechaArgentina,
      generarIdEjercicioEnSesion: () => 'ej-ses-ind',
      fechaInicio: ahora,
    });
    sesInd.finalizar({
      revisionEsperada: 1,
      ejercicios: [
        {
          ejercicioEnSesionId: sesInd.ejercicios[0].id,
          percepcion: PercepcionEsfuerzo.FACIL,
        },
      ],
      fechaCierre: ahora,
    });
    sesionesPersistidas.push(sesInd);

    const resInd = await useCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumno.id,
      planId: planIndividual.id,
      semana: null,
    });
    expect(resInd.semana).toBeNull();
    expect(resInd.dias[0].estado).toBe('REALIZADO');

    // Otro alumno no puede consultar
    await expect(
      useCase.ejecutar({
        cuentaAlumnoAutenticadoId: otraCuentaAlumno.id,
        planId: planV2.id,
        semana: 1,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);
  });
});
