import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { RepositorioEjercicio } from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { RepositorioMedicion } from '../../../domain/mediciones/repositorio-medicion.interface';
import { BloqueEstructura } from '../../../domain/planes/bloque-estructura.enum';
import { CondicionVigenciaPlan } from '../../../domain/planes/condicion-vigencia.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { PlanEntrenamiento } from '../../../domain/planes/plan-entrenamiento.entity';
import {
  RepositorioPlan,
  VistaCalentamientoPlan,
  VistaDetallePlan,
  VistaDiaPlan,
  VistaOcurrenciaPlan,
  VistaResumenPlan,
} from '../../../domain/planes/repositorio-plan.interface';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import { PercepcionEsfuerzo } from '../../../domain/sesiones/percepcion-esfuerzo.enum';
import {
  RepositorioSesionEntrenamiento,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { RepositorioSesionAutenticacion } from '../../identidad/contratos/repositorio-sesion-autenticacion.interface';
import {
  ContextoTransaccional,
  UnidadDeTrabajo,
} from '../../identidad/contratos/unidad-de-trabajo.interface';
import { CancelarSesionUseCase } from '../../sesiones/casos-uso/cancelar-sesion.use-case';
import { FinalizarSesionUseCase } from '../../sesiones/casos-uso/finalizar-sesion.use-case';
import { IniciarEntrenamientoUseCase } from '../../sesiones/casos-uso/iniciar-entrenamiento.use-case';
import { ObtenerMiSesionEnCursoUseCase } from '../../sesiones/casos-uso/obtener-mi-sesion-en-curso.use-case';
import { CrearBorradorActualizacionPlanUseCase } from './crear-borrador-actualizacion-plan.use-case';
import { CrearBorradorPlanUseCase } from './crear-borrador-plan.use-case';
import { DescartarBorradorActualizacionUseCase } from './descartar-borrador-actualizacion.use-case';
import { GuardarBorradorPlanUseCase } from './guardar-borrador-plan.use-case';
import { ListarMisPlanesAlumnoUseCase } from './listar-mis-planes-alumno.use-case';
import { ObtenerMiPlanPublicadoUseCase } from './obtener-mi-plan-publicado.use-case';
import { PublicarPlanUseCase } from './publicar-plan.use-case';

class RepoCuentaMem {
  private readonly items = new Map<string, Cuenta>();
  public async guardar(c: Cuenta): Promise<void> {
    this.items.set(c.id, c);
  }
  public async buscarPorId(id: string): Promise<Cuenta | null> {
    return this.items.get(id) ?? null;
  }
}

class RepoAlumnoMem {
  private readonly items = new Map<string, Alumno>();
  public async guardar(a: Alumno): Promise<void> {
    this.items.set(a.id, a);
  }
  public async buscarPorId(id: string): Promise<Alumno | null> {
    return this.items.get(id) ?? null;
  }
  public async buscarPorCuentaId(cuentaId: string): Promise<Alumno | null> {
    return Array.from(this.items.values()).find((a) => a.cuentaId === cuentaId) ?? null;
  }
}

class RepoEjercicioMem {
  private readonly items = new Map<string, Ejercicio>();
  public async guardar(e: Ejercicio): Promise<void> {
    this.items.set(e.id, e);
  }
  public async buscarPorId(id: string): Promise<Ejercicio | null> {
    return this.items.get(id) ?? null;
  }
}

class RepoSesionMem {
  public readonly items = new Map<string, SesionEntrenamiento>();
  public async guardar(s: SesionEntrenamiento): Promise<void> {
    this.items.set(s.id, s);
  }
  public async buscarPorId(id: string): Promise<SesionEntrenamiento | null> {
    return this.items.get(id) ?? null;
  }
  public async buscarEnCursoPorAlumno(alumnoId: string): Promise<SesionEntrenamiento | null> {
    return (
      Array.from(this.items.values()).find(
        (s) => s.alumnoId === alumnoId && s.estado === 'EN_CURSO',
      ) ?? null
    );
  }
}

class RepoPlanMem implements RepositorioPlan {
  public readonly items = new Map<string, PlanEntrenamiento>();

  constructor(
    private readonly repoCuenta: RepoCuentaMem,
    private readonly repoEjercicio: RepoEjercicioMem,
  ) {}

  public async guardar(p: PlanEntrenamiento): Promise<void> {
    this.items.set(p.id, p);
  }
  public async buscarPorId(id: string): Promise<PlanEntrenamiento | null> {
    return this.items.get(id) ?? null;
  }
  public async buscarBorradorActualizacionPorSerie(
    seriePlanId: string,
  ): Promise<PlanEntrenamiento | null> {
    return (
      Array.from(this.items.values()).find(
        (p) => p.seriePlanId === seriePlanId && p.esBorradorActualizacion,
      ) ?? null
    );
  }
  public async buscarVersionVigentePorSerie(
    seriePlanId: string,
  ): Promise<PlanEntrenamiento | null> {
    return (
      Array.from(this.items.values()).find(
        (p) =>
          p.seriePlanId === seriePlanId && p.estado === EstadoPlan.PUBLICADO && !p.estaReemplazado,
      ) ?? null
    );
  }
  public async eliminarBorrador(planId: string): Promise<void> {
    this.items.delete(planId);
  }
  public async listarPublicadosPorAlumno(alumnoId: string): Promise<PlanEntrenamiento[]> {
    return Array.from(this.items.values()).filter(
      (p) => p.alumnoId === alumnoId && p.estado === EstadoPlan.PUBLICADO,
    );
  }
  public async listarResumenesPorAlumno(
    alumnoId: string,
    opciones: { incluirBorradores: boolean; fechaActualArgentina: string },
  ): Promise<VistaResumenPlan[]> {
    const res: VistaResumenPlan[] = [];
    for (const p of this.items.values()) {
      if (p.alumnoId !== alumnoId) continue;
      if (!opciones.incluirBorradores && p.estado === EstadoPlan.BORRADOR) continue;
      const autor = await this.repoCuenta.buscarPorId(p.autorId);
      const condicionVigencia: CondicionVigenciaPlan | null =
        p.estado === EstadoPlan.PUBLICADO && p.vigenciaPublicada
          ? p.vigenciaPublicada.condicionVigencia(opciones.fechaActualArgentina)
          : null;
      res.push({
        id: p.id,
        seriePlanId: p.seriePlanId,
        versionNumero: p.versionNumero,
        planBaseId: p.planBaseId,
        reemplazadoPorPlanId: p.reemplazadoPorPlanId,
        reemplazadoEn: p.reemplazadoEn ? p.reemplazadoEn.toISOString() : null,
        motivoActualizacion: p.motivoActualizacion,
        esBorradorActualizacion: p.esBorradorActualizacion,
        esVersionVigente: p.estado === EstadoPlan.PUBLICADO && !p.estaReemplazado,
        esVersionAnterior: p.estado === EstadoPlan.PUBLICADO && p.estaReemplazado,
        alumnoId: p.alumnoId,
        autorId: p.autorId,
        autorNombre: autor?.nombre ?? 'Profesor',
        estado: p.estado,
        modalidad: p.modalidad,
        nombre: p.nombre,
        objetivoEntrenamiento: p.objetivoEntrenamiento,
        preparacionFisica: p.preparacionFisica,
        fechaInicio:
          p.estado === EstadoPlan.PUBLICADO
            ? (p.vigenciaPublicada?.fechaInicio ?? null)
            : p.fechaInicioPropuesta,
        fechaFin: p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.fechaFin ?? null) : null,
        semanas:
          p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.semanas ?? null) : p.semanas,
        condicionVigencia,
        revision: p.revision,
        cantidadDias: p.dias.length,
        publicadoEn: p.publicadoEn ? p.publicadoEn.toISOString() : null,
      });
    }
    return res;
  }
  public async obtenerVistaDetallePorId(
    planId: string,
    fechaActualArgentina: string,
  ): Promise<VistaDetallePlan | null> {
    const p = this.items.get(planId);
    if (!p) return null;
    const autor = await this.repoCuenta.buscarPorId(p.autorId);
    const condicionVigencia: CondicionVigenciaPlan | null =
      p.estado === EstadoPlan.PUBLICADO && p.vigenciaPublicada
        ? p.vigenciaPublicada.condicionVigencia(fechaActualArgentina)
        : null;
    const dias: VistaDiaPlan[] = [];
    for (const d of p.dias) {
      const ocurrencias: VistaOcurrenciaPlan[] = [];
      for (const oc of d.ocurrencias) {
        const ej = await this.repoEjercicio.buscarPorId(oc.ejercicioId);
        const f = oc.fichaPublicada;
        ocurrencias.push({
          id: oc.id,
          ejercicioId: oc.ejercicioId,
          orden: oc.orden,
          bloque: oc.bloque,
          nombreEjercicio: f?.nombre ?? ej?.nombre ?? '',
          grupoMuscular: f?.grupoMuscular ?? ej?.grupoMuscular ?? '',
          modalidad: f?.modalidad ?? oc.datosBorrador.modalidadReferencia,
          admiteCarga: f?.admiteCarga ?? oc.datosBorrador.admiteCargaReferencia,
          convencionCarga: f?.convencionCarga ?? oc.datosBorrador.convencionCargaReferencia,
          indicaciones: f?.indicaciones ?? ej?.indicaciones ?? null,
          videoId: f?.video?.videoId ?? ej?.video?.videoId ?? null,
          videoUrlEmbed: f?.video?.urlEmbed ?? ej?.video?.urlEmbed ?? null,
          videoUrlExterna: null,
          ejercicioActivoEnCatalogo: ej?.activo ?? false,
          cantidadSeries: oc.prescripcionPublicada?.cantidadSeries ?? oc.datosBorrador.cantidadSeries,
          repeticionesPrescritas:
            oc.prescripcionPublicada?.repeticionesPrescritas ??
            oc.datosBorrador.repeticionesPrescritas,
          segundosPrescritos:
            oc.prescripcionPublicada?.segundosPrescritos ?? oc.datosBorrador.segundosPrescritos,
          descansoSegundos:
            oc.prescripcionPublicada?.descansoSegundos ?? oc.datosBorrador.descansoSegundos,
          cargaKg:
            oc.prescripcionPublicada?.cargaKg?.valor ?? oc.datosBorrador.cargaKg?.valor ?? null,
        });
      }
      const calentamiento: VistaCalentamientoPlan[] = [];
      for (const cal of d.calentamiento) {
        const ej = await this.repoEjercicio.buscarPorId(cal.ejercicioId);
        const f = cal.fichaPublicada;
        calentamiento.push({
          id: cal.id,
          ejercicioId: cal.ejercicioId,
          orden: cal.orden,
          nombreEjercicio: f?.nombre ?? ej?.nombre ?? '',
          grupoMuscular: f?.grupoMuscular ?? ej?.grupoMuscular ?? '',
          modalidad: f?.modalidad ?? cal.datosBorrador.modalidadReferencia,
          indicaciones: f?.indicaciones ?? ej?.indicaciones ?? null,
          videoId: f?.video?.videoId ?? ej?.video?.videoId ?? null,
          videoUrlEmbed: f?.video?.urlEmbed ?? ej?.video?.urlEmbed ?? null,
          videoUrlExterna: null,
          ejercicioActivoEnCatalogo: ej?.activo ?? false,
          cantidadSeries:
            cal.prescripcionPublicada?.cantidadSeries ?? cal.datosBorrador.cantidadSeries,
          repeticionesPrescritas:
            cal.prescripcionPublicada?.repeticionesPrescritas ??
            cal.datosBorrador.repeticionesPrescritas,
          segundosPrescritos:
            cal.prescripcionPublicada?.segundosPrescritos ?? cal.datosBorrador.segundosPrescritos,
          notaCalentamiento: cal.notaCalentamiento,
        });
      }
      dias.push({ id: d.id, orden: d.orden, etiqueta: d.etiqueta, calentamiento, ocurrencias });
    }

    return {
      id: p.id,
      seriePlanId: p.seriePlanId,
      versionNumero: p.versionNumero,
      planBaseId: p.planBaseId,
      reemplazadoPorPlanId: p.reemplazadoPorPlanId,
      reemplazadoEn: p.reemplazadoEn ? p.reemplazadoEn.toISOString() : null,
      motivoActualizacion: p.motivoActualizacion,
      esBorradorActualizacion: p.esBorradorActualizacion,
      esVersionVigente: p.estado === EstadoPlan.PUBLICADO && !p.estaReemplazado,
      esVersionAnterior: p.estado === EstadoPlan.PUBLICADO && p.estaReemplazado,
      alumnoId: p.alumnoId,
      autorId: p.autorId,
      autorNombre: autor?.nombre ?? 'Profesor',
      estado: p.estado,
      modalidad: p.modalidad,
      nombre: p.nombre,
      objetivoEntrenamiento: p.objetivoEntrenamiento,
      preparacionFisica: p.preparacionFisica,
      fechaInicio:
        p.estado === EstadoPlan.PUBLICADO
          ? (p.vigenciaPublicada?.fechaInicio ?? null)
          : p.fechaInicioPropuesta,
      fechaFin: p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.fechaFin ?? null) : null,
      semanas:
        p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.semanas ?? null) : p.semanas,
      condicionVigencia,
      revision: p.revision,
      cantidadDias: dias.length,
      publicadoEn: p.publicadoEn ? p.publicadoEn.toISOString() : null,
      dias,
      configuracionEstructuras: p.configuracionEstructuras.map((c) => ({
        estructura: c.estructura,
        micropausaSegundos: c.micropausaSegundos,
        macropausaSegundos: c.macropausaSegundos,
        semanas: c.semanas.map((s) => ({
          semana: s.semana,
          vueltas: s.vueltas,
          repeticiones: s.repeticiones,
          segundos: s.segundos,
          rirObjetivo: s.rirObjetivo,
        })),
      })),
    };
  }
}

describe('Versionado y modificación de planes publicados (DDD + Sesiones)', () => {
  let repoCuenta: RepoCuentaMem;
  let repoAlumno: RepoAlumnoMem;
  let repoEjercicio: RepoEjercicioMem;
  let repoPlan: RepoPlanMem;
  let repoSesion: RepoSesionMem;
  let uow: UnidadDeTrabajo;
  let fechaActual: Date;
  let reloj: RelojSistema;
  let contadorUuid: number;
  let generadorId: GeneradorIdentidad;

  let profResponsable: Cuenta;
  let otroProfesor: Cuenta;
  let alumnoCuenta: Cuenta;
  let alumno: Alumno;
  let ejEstocadas: Ejercicio;
  let ejPrensa: Ejercicio;
  let ejMovilidad: Ejercicio;

  let crearBorradorUC: CrearBorradorPlanUseCase;
  let guardarBorradorUC: GuardarBorradorPlanUseCase;
  let publicarPlanUC: PublicarPlanUseCase;
  let crearBorradorActualizacionUC: CrearBorradorActualizacionPlanUseCase;
  let descartarBorradorActualizacionUC: DescartarBorradorActualizacionUseCase;
  let listarMisPlanesUC: ListarMisPlanesAlumnoUseCase;
  let obtenerMiPlanUC: ObtenerMiPlanPublicadoUseCase;
  let iniciarEntrenamientoUC: IniciarEntrenamientoUseCase;
  let obtenerSesionEnCursoUC: ObtenerMiSesionEnCursoUseCase;
  let finalizarSesionUC: FinalizarSesionUseCase;
  let cancelarSesionUC: CancelarSesionUseCase;

  beforeEach(async () => {
    repoCuenta = new RepoCuentaMem();
    repoAlumno = new RepoAlumnoMem();
    repoEjercicio = new RepoEjercicioMem();
    repoPlan = new RepoPlanMem(repoCuenta, repoEjercicio);
    repoSesion = new RepoSesionMem();

    fechaActual = new Date('2026-06-10T15:00:00.000Z'); // 2026-06-10 en Argentina
    reloj = { ahora: () => fechaActual };
    contadorUuid = 1;
    generadorId = {
      generarUuid: () => `id-ver-${contadorUuid++}`,
      generarTokenSesion: () => 'tok',
      generarTokenCsrf: () => 'csrf',
    } as unknown as GeneradorIdentidad;

    const ctx: ContextoTransaccional = {
      repositorioCuenta: repoCuenta as unknown as RepositorioCuenta,
      repositorioAlumno: repoAlumno as unknown as RepositorioAlumno,
      repositorioEjercicio: repoEjercicio as unknown as RepositorioEjercicio,
      repositorioPlan: repoPlan,
      repositorioSesionEntrenamiento: repoSesion as unknown as RepositorioSesionEntrenamiento,
      repositorioSesion: {} as RepositorioSesionAutenticacion,
      repositorioMedicion: {} as RepositorioMedicion,
      bloquearCuentasEnOrden: async () => {},
      bloquearAlumno: async () => {},
      bloquearEjerciciosEnOrden: async () => {},
      bloquearPlan: async () => {},
      bloquearSesionEntrenamiento: async () => {},
    };
    uow = { ejecutarEnTransaccion: async (op) => op(ctx) };

    profResponsable = Cuenta.reconstruir({
      id: 'prof-1',
      nombre: 'Profesor Responsable',
      correo: 'prof1@gym.local',
      rol: RolCuenta.PROFESOR,
      estado: 'ACTIVA' as unknown as import('../../../domain/identidad/estado-cuenta.enum').EstadoCuenta,
      esAdministradorInicial: false,
    });
    otroProfesor = Cuenta.reconstruir({
      id: 'prof-2',
      nombre: 'Otro Profesor',
      correo: 'prof2@gym.local',
      rol: RolCuenta.PROFESOR,
      estado: 'ACTIVA' as unknown as import('../../../domain/identidad/estado-cuenta.enum').EstadoCuenta,
      esAdministradorInicial: false,
    });
    alumnoCuenta = Cuenta.reconstruir({
      id: 'alu-cta-1',
      nombre: 'Pablo Alumno',
      correo: 'pablo@gym.local',
      rol: RolCuenta.ALUMNO,
      estado: 'ACTIVA' as unknown as import('../../../domain/identidad/estado-cuenta.enum').EstadoCuenta,
      esAdministradorInicial: false,
    });
    alumno = Alumno.crear({
      id: 'alu-1',
      cuentaId: alumnoCuenta.id,
      profesorResponsableId: profResponsable.id,
    });

    ejEstocadas = Ejercicio.crear({
      id: 'ej-estocadas',
      nombre: 'Estocadas con mancuernas',
      grupoMuscular: 'Piernas',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.POR_MANCUERNA,
      indicaciones: 'Rodilla estable.',
      enlaceVideo: null,
    });
    ejPrensa = Ejercicio.crear({
      id: 'ej-prensa',
      nombre: 'Prensa 45 grados',
      grupoMuscular: 'Piernas',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.MAQUINA,
      indicaciones: 'No bloquear rodillas.',
      enlaceVideo: null,
    });
    ejMovilidad = Ejercicio.crear({
      id: 'ej-movilidad',
      nombre: 'Movilidad de cadera',
      grupoMuscular: 'Movilidad',
      modalidad: ModalidadEjercicio.TIEMPO,
      admiteCarga: false,
      convencionCarga: null,
      indicaciones: 'Controlado.',
      enlaceVideo: null,
    });

    await repoCuenta.guardar(profResponsable);
    await repoCuenta.guardar(otroProfesor);
    await repoCuenta.guardar(alumnoCuenta);
    await repoAlumno.guardar(alumno);
    await repoEjercicio.guardar(ejEstocadas);
    await repoEjercicio.guardar(ejPrensa);
    await repoEjercicio.guardar(ejMovilidad);

    crearBorradorUC = new CrearBorradorPlanUseCase(uow, generadorId, reloj);
    guardarBorradorUC = new GuardarBorradorPlanUseCase(uow, generadorId, reloj);
    publicarPlanUC = new PublicarPlanUseCase(uow, reloj);
    crearBorradorActualizacionUC = new CrearBorradorActualizacionPlanUseCase(
      uow,
      generadorId,
      reloj,
    );
    descartarBorradorActualizacionUC = new DescartarBorradorActualizacionUseCase(uow);
    listarMisPlanesUC = new ListarMisPlanesAlumnoUseCase(
      repoCuenta as unknown as RepositorioCuenta,
      repoAlumno as unknown as RepositorioAlumno,
      repoPlan,
      reloj,
    );
    obtenerMiPlanUC = new ObtenerMiPlanPublicadoUseCase(
      repoCuenta as unknown as RepositorioCuenta,
      repoAlumno as unknown as RepositorioAlumno,
      repoPlan,
      reloj,
    );
    iniciarEntrenamientoUC = new IniciarEntrenamientoUseCase(uow, generadorId, reloj);
    obtenerSesionEnCursoUC = new ObtenerMiSesionEnCursoUseCase(
      repoCuenta as unknown as RepositorioCuenta,
      repoAlumno as unknown as RepositorioAlumno,
      repoSesion as unknown as RepositorioSesionEntrenamiento,
      repoPlan,
    );
    finalizarSesionUC = new FinalizarSesionUseCase(uow, reloj);
    cancelarSesionUC = new CancelarSesionUseCase(uow, reloj);
  });

  async function crearYPublicarPlanV1(): Promise<VistaDetallePlan> {
    const borrador = await crearBorradorUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      alumnoId: alumno.id,
      modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
      nombre: 'Plan Fuerza Junio',
      objetivoEntrenamiento: 'Fuerza de piernas',
      preparacionFisica: '5 min bici',
      fechaInicioPropuesta: '2026-06-10',
      semanas: 2,
      dias: [
        {
          calentamiento: [
            {
              ejercicioId: ejMovilidad.id,
              cantidadSeries: 2,
              segundosPrescritos: 40,
              notaCalentamiento: 'Suave',
            },
          ],
          ocurrencias: [
            {
              ejercicioId: ejEstocadas.id,
              bloque: BloqueEstructura.E1,
              cargaKg: 14,
            },
          ],
        },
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

    return publicarPlanUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planId: borrador.id,
      revisionEsperada: borrador.revision,
    });
  }

  it('flujo completo: modificar plan publicado sin alterar al alumno, publicar v2 con motivo conservando fechas e historial, proteger sesiones finalizadas/en curso y bloquear v1 reemplazada', async () => {
    const planV1 = await crearYPublicarPlanV1();
    expect(planV1.versionNumero).toBe(1);
    expect(planV1.fechaInicio).toBe('2026-06-10');
    expect(planV1.fechaFin).toBe('2026-06-23');

    // 1. El alumno completa una sesión finalizada con v1 (Estocadas)
    const inicioS1 = await iniciarEntrenamientoUC.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planV1.id,
      diaPlanId: planV1.dias[0].id,
      semana: 1,
      wellness: {
        fatiga: 4,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 4,
      },
    });
    expect(inicioS1.sesion.versionPlan).toBe(1);
    expect(inicioS1.sesion.ejercicios[0].nombreEjercicio).toBe('Estocadas con mancuernas');

    const sesionFinalizadaV1 = await finalizarSesionUC.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicioS1.sesion.id,
      revisionEsperada: inicioS1.sesion.revision,
      ejercicios: [
        { ejercicioEnSesionId: inicioS1.sesion.ejercicios[0].id, percepcion: PercepcionEsfuerzo.ADECUADA },
      ],
    });
    expect(sesionFinalizadaV1.estado).toBe('FINALIZADA');

    // 2. Avanzamos a mitad del plan (2026-06-15, fechaInicio ya está en el pasado) y el alumno inicia otra sesión con v1 (en curso)
    fechaActual = new Date('2026-06-15T15:00:00.000Z');
    const inicioS2EnCurso = await iniciarEntrenamientoUC.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planV1.id,
      diaPlanId: planV1.dias[0].id,
      semana: 1,
      wellness: {
        fatiga: 3,
        calidadSueno: 4,
        dolorMuscular: 3,
        nivelEstres: 4,
        estadoAnimico: 4,
      },
    });
    expect(inicioS2EnCurso.sesion.versionPlan).toBe(1);

    // 3. Profesor crea borrador de actualización (copia completa incluyendo calentamiento y matriz semanal)
    const resMod1 = await crearBorradorActualizacionUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planBaseId: planV1.id,
    });
    expect(resMod1.existente).toBe(false);
    expect(resMod1.plan.esBorradorActualizacion).toBe(true);
    expect(resMod1.plan.versionNumero).toBe(2);
    expect(resMod1.plan.dias[0].calentamiento).toHaveLength(1);
    expect(resMod1.plan.dias[0].calentamiento[0].notaCalentamiento).toBe('Suave');
    expect(resMod1.plan.configuracionEstructuras?.[0].micropausaSegundos).toBe(30);
    expect(resMod1.plan.configuracionEstructuras?.[0].semanas[1].vueltas).toBe(4);

    // Reabrir "Modificar plan" devuelve el mismo borrador sin duplicar
    const resMod2 = await crearBorradorActualizacionUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planBaseId: planV1.id,
    });
    expect(resMod2.existente).toBe(true);
    expect(resMod2.plan.id).toBe(resMod1.plan.id);

    // 4. Reemplazar Estocadas por Prensa en el borrador y guardar -> NO cambia lo que ve el alumno
    const borradorGuardado = await guardarBorradorUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planId: resMod1.plan.id,
      revisionEsperada: resMod1.plan.revision,
      dias: [
        {
          id: resMod1.plan.dias[0].id,
          calentamiento: [
            {
              id: resMod1.plan.dias[0].calentamiento[0].id,
              ejercicioId: ejMovilidad.id,
              cantidadSeries: 2,
              segundosPrescritos: 40,
              notaCalentamiento: 'Suave',
            },
          ],
          ocurrencias: [
            {
              ejercicioId: ejPrensa.id,
              bloque: BloqueEstructura.E1,
              cargaKg: 80,
            },
          ],
        },
      ],
    });
    expect(borradorGuardado.dias[0].ocurrencias[0].nombreEjercicio).toBe('Prensa 45 grados');

    // El alumno sigue viendo v1 (Estocadas) y ningún borrador
    const planesAlumnoAntes = await listarMisPlanesUC.ejecutar(alumnoCuenta.id);
    expect(planesAlumnoAntes.planes).toHaveLength(1);
    expect(planesAlumnoAntes.planes[0].id).toBe(planV1.id);
    const detalleAlumnoAntes = await obtenerMiPlanUC.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planV1.id,
    });
    expect(detalleAlumnoAntes.dias[0].ocurrencias[0].nombreEjercicio).toBe(
      'Estocadas con mancuernas',
    );

    // 5. Publicar actualización exige motivo breve
    await expect(
      publicarPlanUC.ejecutar({
        profesorAutenticadoId: profResponsable.id,
        planId: borradorGuardado.id,
        revisionEsperada: borradorGuardado.revision,
        motivoActualizacion: ' ',
      }),
    ).rejects.toThrow(ErrorDominioPlan);

    // Publicar actualización con motivo (en fecha 2026-06-15, conservando inicio 2026-06-10 y fin 2026-06-23, sin rechazo por superposición con v1)
    const planV2 = await publicarPlanUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planId: borradorGuardado.id,
      revisionEsperada: borradorGuardado.revision,
      motivoActualizacion: 'Reemplazo de estocadas por prensa por molestia en rodilla.',
    });

    expect(planV2.versionNumero).toBe(2);
    expect(planV2.esVersionVigente).toBe(true);
    expect(planV2.fechaInicio).toBe('2026-06-10');
    expect(planV2.fechaFin).toBe('2026-06-23');
    expect(planV2.semanas).toBe(2);
    expect(planV2.motivoActualizacion).toBe(
      'Reemplazo de estocadas por prensa por molestia en rodilla.',
    );
    expect(planV2.avisoSesionEnCurso).toBeDefined();
    expect(planV2.avisoSesionEnCurso?.versionPlan).toBe(1);

    // Catálogo compartido intacto
    const estocadasCatalogo = await repoEjercicio.buscarPorId(ejEstocadas.id);
    expect(estocadasCatalogo?.nombre).toBe('Estocadas con mancuernas');

    // v1 se conserva como versión anterior
    const v1Persistida = await repoPlan.buscarPorId(planV1.id);
    expect(v1Persistida?.estaReemplazado).toBe(true);
    expect(v1Persistida?.reemplazadoPorPlanId).toBe(planV2.id);

    // 6. Sesión en curso conserva snapshot de v1 y muestra aviso de actualización disponible
    const sesionEnCurso = await obtenerSesionEnCursoUC.ejecutar(alumnoCuenta.id);
    expect(sesionEnCurso?.versionPlan).toBe(1);
    expect(sesionEnCurso?.ejercicios[0].nombreEjercicio).toBe('Estocadas con mancuernas');
    expect(sesionEnCurso?.planActualizadoDisponible?.versionVigente).toBe(2);

    // Sesión finalizada de v1 intacta
    const s1FinalPersistida = await repoSesion.buscarPorId(sesionFinalizadaV1.id);
    expect(s1FinalPersistida?.versionPlan).toBe(1);
    expect(s1FinalPersistida?.ejercicios[0].fichaEjercicio.nombre).toBe('Estocadas con mancuernas');

    // 7. Cancelar sesión en curso de v1 -> intentar iniciar desde v1 reemplazada es rechazado
    await cancelarSesionUC.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicioS2EnCurso.sesion.id,
      motivo: 'Quiero entrenar con la versión actualizada.',
      revisionEsperada: inicioS2EnCurso.sesion.revision,
    });

    await expect(
      iniciarEntrenamientoUC.ejecutar({
        cuentaAlumnoAutenticadoId: alumnoCuenta.id,
        planId: planV1.id,
        diaPlanId: planV1.dias[0].id,
        semana: 1,
      }),
    ).rejects.toThrow(ErrorDominioSesion);

    // 8. Nueva sesión desde v2 usa Prensa 45 grados y registra versionPlan = 2
    const nuevaSesionV2 = await iniciarEntrenamientoUC.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planV2.id,
      diaPlanId: planV2.dias[0].id,
      semana: 2,
      wellness: {
        fatiga: 4,
        calidadSueno: 5,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 5,
      },
    });
    expect(nuevaSesionV2.sesion.versionPlan).toBe(2);
    expect(nuevaSesionV2.sesion.ejercicios[0].nombreEjercicio).toBe('Prensa 45 grados');
    expect(nuevaSesionV2.sesion.ejercicios[0].cargaPrescritaKg).toBe(80);
  });

  it('rechaza modificaciones de otro profesor, descarte limpio, versión base desactualizada, plan vencido y superposición con planes diferentes', async () => {
    const planV1 = await crearYPublicarPlanV1();

    // Otro profesor NO responsable no puede crear borrador de actualización
    await expect(
      crearBorradorActualizacionUC.ejecutar({
        profesorAutenticadoId: otroProfesor.id,
        planBaseId: planV1.id,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);

    // Crear y descartar borrador sin afectar v1
    const { plan: borradorDescartable } = await crearBorradorActualizacionUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planBaseId: planV1.id,
    });
    await descartarBorradorActualizacionUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planId: borradorDescartable.id,
    });
    expect(await repoPlan.buscarPorId(borradorDescartable.id)).toBeNull();
    expect((await repoPlan.buscarPorId(planV1.id))?.estaReemplazado).toBe(false);

    // Concurrencia: borrador basado en versión ya reemplazada debe fallar con PLAN_VERSION_DESACTUALIZADA
    const { plan: borradorA } = await crearBorradorActualizacionUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planBaseId: planV1.id,
    });
    // Simulamos un segundo borrador que quedó colgado sobre v1 antes de publicar borradorA
    const baseEntity = (await repoPlan.buscarPorId(planV1.id))!;
    const borradorDesactualizado = PlanEntrenamiento.crearBorradorActualizacion({
      id: 'borrador-stale',
      planBase: baseEntity,
      autorId: profResponsable.id,
      fechaActualArgentina: '2026-06-10',
      generarIdDia: () => `d-stale-${contadorUuid++}`,
      generarIdOcurrencia: () => `o-stale-${contadorUuid++}`,
    });
    await repoPlan.guardar(borradorDesactualizado);

    await publicarPlanUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      planId: borradorA.id,
      revisionEsperada: borradorA.revision,
      motivoActualizacion: 'Ajuste de carga inicial.',
    });

    await expect(
      publicarPlanUC.ejecutar({
        profesorAutenticadoId: profResponsable.id,
        planId: borradorDesactualizado.id,
        revisionEsperada: borradorDesactualizado.revision,
        motivoActualizacion: 'Intento sobre versión vieja.',
      }),
    ).rejects.toMatchObject({ codigo: 'PLAN_VERSION_DESACTUALIZADA' });

    // Un plan DIFERENTE que se superpone en fechas sigue siendo rechazado
    const otroPlanBorrador = await crearBorradorUC.ejecutar({
      profesorAutenticadoId: profResponsable.id,
      alumnoId: alumno.id,
      modalidad: ModalidadPlan.INDIVIDUAL,
      nombre: 'Otro Plan Superpuesto',
      objetivoEntrenamiento: 'Hipertrofia',
      fechaInicioPropuesta: '2026-06-15',
      semanas: 1,
      dias: [
        {
          ocurrencias: [
            {
              ejercicioId: ejPrensa.id,
              cantidadSeries: 3,
              repeticionesPrescritas: 10,
              descansoSegundos: 60,
            },
          ],
        },
      ],
    });
    await expect(
      publicarPlanUC.ejecutar({
        profesorAutenticadoId: profResponsable.id,
        planId: otroPlanBorrador.id,
        revisionEsperada: otroPlanBorrador.revision,
      }),
    ).rejects.toMatchObject({ codigo: 'VIGENCIA_SUPERPUESTA' });

    // Plan vencido no puede modificarse ni reactivarse
    fechaActual = new Date('2026-07-05T15:00:00.000Z');
    await expect(
      crearBorradorActualizacionUC.ejecutar({
        profesorAutenticadoId: profResponsable.id,
        planBaseId: borradorA.id,
      }),
    ).rejects.toMatchObject({ codigo: 'PLAN_VENCIDO_NO_MODIFICABLE' });
  });
});
