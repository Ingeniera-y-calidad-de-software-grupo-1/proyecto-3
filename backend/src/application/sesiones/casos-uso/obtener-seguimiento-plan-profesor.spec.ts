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
  construirVistaDetalleSesion,
  construirVistaResumenSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { ObtenerSeguimientoPlanProfesorUseCase } from './obtener-seguimiento-plan-profesor.use-case';
import { ObtenerSesionProfesorUseCase } from './obtener-sesion-profesor.use-case';

describe('Seguimiento del alumno para el profesor (ObtenerSeguimientoPlanProfesorUseCase + detalle)', () => {
  const ahora = new Date('2026-06-15T15:00:00.000Z');
  const fechaArgentina = '2026-06-15';

  let profResponsable: Cuenta;
  let otroProfesor: Cuenta;
  let alumno: Alumno;
  let ej1: Ejercicio;
  let ej2: Ejercicio;
  let planV1: PlanEntrenamiento;
  let planV2: PlanEntrenamiento;
  let sesionesPersistidas: SesionEntrenamiento[];

  let seguimientoUC: ObtenerSeguimientoPlanProfesorUseCase;
  let obtenerSesionUC: ObtenerSesionProfesorUseCase;

  beforeEach(() => {
    profResponsable = Cuenta.reconstruir({
      id: 'prof-1',
      nombre: 'Profesor Responsable',
      correo: 'prof1@gym.local',
      rol: RolCuenta.PROFESOR,
      estado: EstadoCuenta.ACTIVA,
      esAdministradorInicial: false,
    });
    otroProfesor = Cuenta.reconstruir({
      id: 'prof-2',
      nombre: 'Profesor Ajeno',
      correo: 'prof2@gym.local',
      rol: RolCuenta.PROFESOR,
      estado: EstadoCuenta.ACTIVA,
      esAdministradorInicial: false,
    });
    alumno = Alumno.crear({
      id: 'alu-1',
      cuentaId: 'cta-alu-1',
      profesorResponsableId: profResponsable.id,
    });

    ej1 = Ejercicio.crear({
      id: 'ej-estocadas',
      nombre: 'Estocadas',
      grupoMuscular: 'Piernas',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.POR_MANCUERNA,
      indicaciones: 'Estable.',
      enlaceVideo: null,
    });
    ej2 = Ejercicio.crear({
      id: 'ej-prensa',
      nombre: 'Prensa 45 grados',
      grupoMuscular: 'Piernas',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.MAQUINA,
      indicaciones: 'Controlado.',
      enlaceVideo: null,
    });

    const ejerciciosMap = new Map([
      [ej1.id, ej1],
      [ej2.id, ej2],
    ]);

    const crearOc = (id: string, ej: Ejercicio) =>
      OcurrenciaPlan.crearEnBorrador({
        id,
        ejercicioId: ej.id,
        orden: 1,
        seccion: SeccionDiaPlan.PRINCIPAL,
        bloque: BloqueEstructura.E1,
        datosBorrador: DatosPrescripcionBorrador.crear({
          modalidadReferencia: ej.modalidad,
          admiteCargaReferencia: ej.admiteCarga,
          convencionCargaReferencia: ej.convencionCarga,
          cantidadSeries: null,
          repeticionesPrescritas: null,
          segundosPrescritos: null,
          descansoSegundos: null,
          cargaKg: 40,
        }),
      });

    planV1 = PlanEntrenamiento.crearBorrador({
      id: 'plan-4d-v1',
      alumnoId: alumno.id,
      autorId: profResponsable.id,
      modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
      nombre: 'Plan 4 Días',
      objetivoEntrenamiento: 'Fuerza',
      fechaInicioPropuesta: fechaArgentina,
      semanas: 2,
      dias: [
        DiaPlan.crear('d1', 1, [crearOc('oc1', ej1)]),
        DiaPlan.crear('d2', 2, [crearOc('oc2', ej1)]),
        DiaPlan.crear('d3', 3, [crearOc('oc3', ej1)]),
        DiaPlan.crear('d4', 4, [crearOc('oc4', ej1)]),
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

    let seq = 1;
    planV2 = PlanEntrenamiento.crearBorradorActualizacion({
      id: 'plan-4d-v2',
      planBase: planV1,
      autorId: profResponsable.id,
      fechaActualArgentina: fechaArgentina,
      generarIdDia: () => `d-v2-${seq++}`,
      generarIdOcurrencia: () => `oc-v2-${seq++}`,
    });
    planV2.actualizarBorrador({
      revisionEsperada: 1,
      dias: planV2.dias.map((d, idx) => ({
        id: d.id,
        ocurrencias: [
          {
            id: `oc-v2-new-${idx + 1}`,
            ejercicio: ej2,
            bloque: BloqueEstructura.E1,
            datosPrescripcion: { cargaKg: 80 },
          },
        ],
      })),
    });
    planV2.publicar({
      revisionEsperada: 2,
      fechaActualArgentina: fechaArgentina,
      instantePublicacion: ahora,
      ejerciciosPorId: ejerciciosMap,
      planesPublicadosExistentes: [planV1],
      planBase: planV1,
      motivoActualizacion: 'Cambio a prensa',
    });

    sesionesPersistidas = [];

    const cuentas = new Map([
      [profResponsable.id, profResponsable],
      [otroProfesor.id, otroProfesor],
    ]);
    const alumnos = new Map([[alumno.id, alumno]]);
    const planes = new Map([
      [planV1.id, planV1],
      [planV2.id, planV2],
    ]);

    const repoCuenta = {
      buscarPorId: async (id: string) => cuentas.get(id) ?? null,
    } as unknown as RepositorioCuenta;
    const repoAlumno = {
      buscarPorId: async (id: string) => alumnos.get(id) ?? null,
    } as unknown as RepositorioAlumno;
    const repoPlan = {
      buscarPorId: async (id: string) => planes.get(id) ?? null,
    } as unknown as RepositorioPlan;
    const repoSesion = {
      buscarPorId: async (id: string) => sesionesPersistidas.find((s) => s.id === id) ?? null,
      obtenerDetallePorId: async (id: string) => {
        const s = sesionesPersistidas.find((x) => x.id === id);
        return s ? construirVistaDetalleSesion(s) : null;
      },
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

    seguimientoUC = new ObtenerSeguimientoPlanProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      repoSesion,
    );
    obtenerSesionUC = new ObtenerSesionProfesorUseCase(repoCuenta, repoAlumno, repoSesion);
  });

  function crearWellness() {
    return EncuestaWellness.crear({
      fatiga: 2,
      calidadSueno: 3,
      dolorMuscular: 2,
      nivelEstres: 3,
      estadoAnimico: 4,
      registradaEn: ahora,
    });
  }

  it('4 días distintos finalizados muestran 4/4, repetir Día 1 no produce 5/4, cancelaciones no suman, Semana 2 y v1 no mezclan estados y profesor ajeno es rechazado', async () => {
    let ejSeq = 1;
    // Finalizar los 4 días de Semana 1 de v2 (Día 4 con NO_COMPLETADO -> rojo)
    for (let i = 0; i < 4; i += 1) {
      const ses = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: `ses-d${i + 1}`,
        alumnoId: alumno.id,
        plan: planV2,
        diaPlanId: planV2.dias[i].id,
        semana: 1,
        wellness: crearWellness(),
        fechaActualArgentina: fechaArgentina,
        generarIdEjercicioEnSesion: () => `ej-s-${ejSeq++}`,
        fechaInicio: new Date(`2026-06-15T0${8 + i}:00:00.000Z`),
      });
      ses.finalizar({
        revisionEsperada: 1,
        ejercicios: [
          {
            ejercicioEnSesionId: ses.ejercicios[0].id,
            percepcion: i === 3 ? PercepcionEsfuerzo.NO_COMPLETADO : PercepcionEsfuerzo.ADECUADA,
          },
        ],
        fechaCierre: new Date(`2026-06-15T0${8 + i}:45:00.000Z`),
      });
      sesionesPersistidas.push(ses);
    }

    // Repetir Día 1 (una segunda finalizada) -> NO debe producir 5/4
    const sesD1Rep = SesionEntrenamiento.iniciarDesdeDiaPlan({
      id: 'ses-d1-repetida',
      alumnoId: alumno.id,
      plan: planV2,
      diaPlanId: planV2.dias[0].id,
      semana: 1,
      wellness: crearWellness(),
      fechaActualArgentina: fechaArgentina,
      generarIdEjercicioEnSesion: () => `ej-s-${ejSeq++}`,
      fechaInicio: new Date('2026-06-15T14:00:00.000Z'),
    });
    sesD1Rep.finalizar({
      revisionEsperada: 1,
      ejercicios: [
        {
          ejercicioEnSesionId: sesD1Rep.ejercicios[0].id,
          percepcion: PercepcionEsfuerzo.DIFICIL,
        },
      ],
      fechaCierre: new Date('2026-06-15T14:40:00.000Z'),
    });
    sesionesPersistidas.push(sesD1Rep);

    // Sesión CANCELADA en Semana 2 Día 1 -> NO cuenta como realización
    const sesS2Cancelada = SesionEntrenamiento.iniciarDesdeDiaPlan({
      id: 'ses-s2-cancelada',
      alumnoId: alumno.id,
      plan: planV2,
      diaPlanId: planV2.dias[0].id,
      semana: 2,
      wellness: null,
      fechaActualArgentina: fechaArgentina,
      generarIdEjercicioEnSesion: () => `ej-s-${ejSeq++}`,
      fechaInicio: new Date('2026-06-15T16:00:00.000Z'),
    });
    sesS2Cancelada.cancelar({
      motivo: Motivo.crear('Sin tiempo hoy.'),
      revisionEsperada: 1,
      fechaCierre: new Date('2026-06-15T16:10:00.000Z'),
    });
    sesionesPersistidas.push(sesS2Cancelada);

    // 1. Semana 1 v2: 4 de 4 (no 5/4), Día 1 con 2 finalizadas
    const segS1 = await seguimientoUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      alumnoId: alumno.id,
      planId: planV2.id,
      semana: 1,
    });
    expect(segS1.diasTotales).toBe(4);
    expect(segS1.diasRealizados).toBe(4);
    expect(segS1.dias[0].cantidadFinalizadas).toBe(2);
    expect(segS1.dias[3].estado).toBe('REALIZADO');
    expect(segS1.sesiones).toHaveLength(5);

    // 2. Semana 2 v2: 0 de 4 (cancelada no cuenta y no hereda de Semana 1)
    const segS2 = await seguimientoUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      alumnoId: alumno.id,
      planId: planV2.id,
      semana: 2,
    });
    expect(segS2.diasRealizados).toBe(0);
    expect(segS2.dias[0].estado).toBe('SIN_REALIZAR');

    // 3. Versión anterior v1: 0 de 4 (no mezcla versiones)
    const segV1 = await seguimientoUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      alumnoId: alumno.id,
      planId: planV1.id,
      semana: 1,
    });
    expect(segV1.diasRealizados).toBe(0);

    // 4. Detalle de sesión con Wellness y sin Wellness conserva datos exactos sin inventar
    const detConWellness = await obtenerSesionUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      sesionId: 'ses-d1',
    });
    expect(detConWellness.wellness?.fatiga).toBe(2);
    expect(detConWellness.wellness?.puntajeTotal).toBe(14);
    expect(detConWellness.ejercicios[0].nombreEjercicio).toBe('Prensa 45 grados');

    const detSinWellness = await obtenerSesionUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      sesionId: 'ses-s2-cancelada',
    });
    expect(detSinWellness.wellness).toBeNull();

    // 5. Profesor ajeno NO puede consultar resumen ni detalle
    await expect(
      seguimientoUC.ejecutar({
        profesorAutenticadoId: otroProfesor.id,
        alumnoId: alumno.id,
        planId: planV2.id,
        semana: 1,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);

    await expect(
      obtenerSesionUC.ejecutar({
        profesorAutenticadoId: otroProfesor.id,
        sesionId: 'ses-d1',
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);
  });
});
