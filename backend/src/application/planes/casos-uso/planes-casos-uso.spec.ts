import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { RegistroReasignacion } from '../../../domain/alumnos/registro-reasignacion.entity';
import {
  RepositorioAlumno,
  VistaAlumnoAdministrativa,
  VistaAlumnoProfesor,
  VistaRegistroReasignacion,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import {
  FiltroCatalogoEjercicios,
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
  mapearEjercicioAVistaCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { CondicionVigenciaPlan } from '../../../domain/planes/condicion-vigencia.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { PlanEntrenamiento } from '../../../domain/planes/plan-entrenamiento.entity';
import {
  RepositorioPlan,
  VistaDetallePlan,
  VistaResumenPlan,
} from '../../../domain/planes/repositorio-plan.interface';
import { ReasignarAlumnoUseCase } from '../../alumnos/casos-uso/reasignar-alumno.use-case';
import { DesactivarEjercicioUseCase } from '../../catalogo/casos-uso/desactivar-ejercicio.use-case';
import { EditarEjercicioUseCase } from '../../catalogo/casos-uso/editar-ejercicio.use-case';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import {
  ContextoTransaccional,
  UnidadDeTrabajo,
} from '../../identidad/contratos/unidad-de-trabajo.interface';
import { CrearBorradorPlanUseCase } from './crear-borrador-plan.use-case';
import { GuardarBorradorPlanUseCase } from './guardar-borrador-plan.use-case';
import { ListarMisPlanesAlumnoUseCase } from './listar-mis-planes-alumno.use-case';
import { ListarPlanesAlumnoProfesorUseCase } from './listar-planes-alumno-profesor.use-case';
import { ObtenerMiPlanPublicadoUseCase } from './obtener-mi-plan-publicado.use-case';
import { ObtenerPlanProfesorUseCase } from './obtener-plan-profesor.use-case';
import { PublicarPlanUseCase } from './publicar-plan.use-case';

class RepositorioCuentaEnMemoria implements RepositorioCuenta {
  private readonly cuentas = new Map<string, Cuenta>();

  public async guardar(cuenta: Cuenta): Promise<void> {
    this.cuentas.set(cuenta.id, cuenta);
  }

  public async buscarPorId(id: string): Promise<Cuenta | null> {
    return this.cuentas.get(id) ?? null;
  }

  public async buscarPorCorreo(correo: CorreoElectronico): Promise<Cuenta | null> {
    for (const cuenta of this.cuentas.values()) {
      if (cuenta.correo.valor === correo.valor) {
        return cuenta;
      }
    }
    return null;
  }

  public async buscarAdministradorInicial(): Promise<Cuenta | null> {
    return Array.from(this.cuentas.values()).find((c) => c.rol === RolCuenta.ADMINISTRADOR) ?? null;
  }

  public async listarProfesores(): Promise<Cuenta[]> {
    return Array.from(this.cuentas.values()).filter((c) => c.rol === RolCuenta.PROFESOR);
  }

  public async guardarNuevaConCredencial(cuenta: Cuenta): Promise<void> {
    this.cuentas.set(cuenta.id, cuenta);
  }

  public async actualizarIdentidad(cuenta: Cuenta): Promise<void> {
    this.cuentas.set(cuenta.id, cuenta);
  }

  public async actualizarEstado(cuenta: Cuenta): Promise<void> {
    this.cuentas.set(cuenta.id, cuenta);
  }

  public async obtenerHashContrasena(): Promise<string | null> {
    return 'hash';
  }

  public async actualizarHashContrasena(): Promise<void> {}
}

class RepositorioAlumnoEnMemoria implements RepositorioAlumno {
  private readonly alumnos = new Map<string, Alumno>();
  public readonly registros: RegistroReasignacion[] = [];

  public async buscarPorId(alumnoId: string): Promise<Alumno | null> {
    return this.alumnos.get(alumnoId) ?? null;
  }

  public async buscarPorCuentaId(cuentaId: string): Promise<Alumno | null> {
    for (const alumno of this.alumnos.values()) {
      if (alumno.cuentaId === cuentaId) {
        return alumno;
      }
    }
    return null;
  }

  public async obtenerVistaProfesorPorId(): Promise<VistaAlumnoProfesor | null> {
    return null;
  }

  public async listarPorProfesorResponsable(): Promise<VistaAlumnoProfesor[]> {
    return [];
  }

  public async listarParaAdministracion(): Promise<VistaAlumnoAdministrativa[]> {
    return [];
  }

  public async contarPorProfesorResponsable(profesorId: string): Promise<number> {
    return Array.from(this.alumnos.values()).filter((a) => a.profesorResponsableId === profesorId)
      .length;
  }

  public async guardarNuevo(alumno: Alumno): Promise<void> {
    this.alumnos.set(alumno.id, alumno);
  }

  public async guardarReasignacion(alumno: Alumno, registro: RegistroReasignacion): Promise<void> {
    this.alumnos.set(alumno.id, alumno);
    this.registros.push(registro);
  }

  public async listarHistorialReasignaciones(): Promise<VistaRegistroReasignacion[]> {
    return [];
  }
}

class RepositorioEjercicioEnMemoria implements RepositorioEjercicio {
  private readonly ejercicios = new Map<string, Ejercicio>();

  public async guardar(ejercicio: Ejercicio): Promise<void> {
    this.ejercicios.set(ejercicio.id, ejercicio);
  }

  public async buscarPorId(id: string): Promise<Ejercicio | null> {
    return this.ejercicios.get(id) ?? null;
  }

  public async buscarCatalogo(
    filtro?: FiltroCatalogoEjercicios,
  ): Promise<VistaEjercicioCatalogo[]> {
    return Array.from(this.ejercicios.values())
      .filter((e) => (filtro?.soloActivos ? e.activo : true))
      .map(mapearEjercicioAVistaCatalogo);
  }

  public async listarGruposMusculares(): Promise<string[]> {
    return [];
  }
}

class RepositorioPlanEnMemoria implements RepositorioPlan {
  private readonly planes = new Map<string, PlanEntrenamiento>();

  constructor(
    private readonly repoCuenta: RepositorioCuentaEnMemoria,
    private readonly repoEjercicio: RepositorioEjercicioEnMemoria,
  ) {}

  public async guardar(plan: PlanEntrenamiento): Promise<void> {
    this.planes.set(plan.id, plan);
  }

  public async buscarPorId(planId: string): Promise<PlanEntrenamiento | null> {
    return this.planes.get(planId) ?? null;
  }

  public async listarPublicadosPorAlumno(alumnoId: string): Promise<PlanEntrenamiento[]> {
    return Array.from(this.planes.values()).filter(
      (p) => p.alumnoId === alumnoId && p.estado === EstadoPlan.PUBLICADO,
    );
  }

  public async listarResumenesPorAlumno(
    alumnoId: string,
    opciones: { incluirBorradores: boolean; fechaActualArgentina: string },
  ): Promise<VistaResumenPlan[]> {
    const filtrados = Array.from(this.planes.values()).filter((p) => {
      if (p.alumnoId !== alumnoId) return false;
      if (!opciones.incluirBorradores && p.estado === EstadoPlan.BORRADOR) return false;
      return true;
    });

    const resultado: VistaResumenPlan[] = [];
    for (const p of filtrados) {
      const autor = await this.repoCuenta.buscarPorId(p.autorId);
      const condicionVigencia: CondicionVigenciaPlan | null =
        p.estado === EstadoPlan.PUBLICADO && p.vigenciaPublicada
          ? p.vigenciaPublicada.condicionVigencia(opciones.fechaActualArgentina)
          : null;

      resultado.push({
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
        autorNombre: autor?.nombre ?? 'Autor',
        modalidad: p.modalidad,
        nombre: p.nombre,
        objetivoEntrenamiento: p.objetivoEntrenamiento,
        preparacionFisica: p.preparacionFisica,
        estado: p.estado,
        condicionVigencia,
        fechaInicio:
          p.estado === EstadoPlan.PUBLICADO
            ? (p.vigenciaPublicada?.fechaInicio ?? null)
            : p.fechaInicioPropuesta,
        fechaFin:
          p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.fechaFin ?? null) : null,
        semanas:
          p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.semanas ?? null) : p.semanas,
        cantidadDias: p.dias.length,
        revision: p.revision,
        publicadoEn: p.publicadoEn ? p.publicadoEn.toISOString() : null,
      });
    }
    return resultado;
  }

  public async obtenerVistaDetallePorId(
    planId: string,
    fechaActualArgentina: string,
  ): Promise<VistaDetallePlan | null> {
    const p = this.planes.get(planId);
    if (!p) return null;

    const autor = await this.repoCuenta.buscarPorId(p.autorId);
    const condicionVigencia: CondicionVigenciaPlan | null =
      p.estado === EstadoPlan.PUBLICADO && p.vigenciaPublicada
        ? p.vigenciaPublicada.condicionVigencia(fechaActualArgentina)
        : null;

    const dias = [];
    for (const d of p.dias) {
      const ocurrencias = [];
      for (const oc of d.ocurrencias) {
        if (p.estado === EstadoPlan.PUBLICADO && oc.fichaPublicada && oc.prescripcionPublicada) {
          ocurrencias.push({
            id: oc.id,
            ejercicioId: oc.ejercicioId,
            orden: oc.orden,
            nombreEjercicio: oc.fichaPublicada.nombre,
            grupoMuscular: oc.fichaPublicada.grupoMuscular,
            modalidad: oc.fichaPublicada.modalidad,
            admiteCarga: oc.fichaPublicada.admiteCarga,
            convencionCarga: oc.fichaPublicada.convencionCarga,
            indicaciones: oc.fichaPublicada.indicaciones,
            videoId: oc.fichaPublicada.video?.videoId ?? null,
            videoUrlEmbed: oc.fichaPublicada.video?.urlEmbed ?? null,
            videoUrlExterna: oc.fichaPublicada.video?.urlCanonicaWatch ?? null,
            ejercicioActivoEnCatalogo: true,
            cantidadSeries: oc.prescripcionPublicada.cantidadSeries,
            repeticionesPrescritas: oc.prescripcionPublicada.repeticionesPrescritas,
            segundosPrescritos: oc.prescripcionPublicada.segundosPrescritos,
            descansoSegundos: oc.prescripcionPublicada.descansoSegundos,
            cargaKg: oc.prescripcionPublicada.cargaKg?.valor ?? null,
          });
        } else {
          const ej = await this.repoEjercicio.buscarPorId(oc.ejercicioId);
          ocurrencias.push({
            id: oc.id,
            ejercicioId: oc.ejercicioId,
            orden: oc.orden,
            nombreEjercicio: ej?.nombre ?? 'Ejercicio',
            grupoMuscular: ej?.grupoMuscular ?? 'Grupo',
            modalidad: oc.datosBorrador?.modalidadReferencia ?? ModalidadEjercicio.REPETICIONES,
            admiteCarga: oc.datosBorrador?.admiteCargaReferencia ?? false,
            convencionCarga: oc.datosBorrador?.convencionCargaReferencia ?? null,
            indicaciones: ej?.indicaciones ?? null,
            videoId: ej?.video?.videoId ?? null,
            videoUrlEmbed: ej?.video?.urlEmbed ?? null,
            videoUrlExterna: ej?.video?.urlCanonicaWatch ?? null,
            ejercicioActivoEnCatalogo: ej?.activo ?? false,
            cantidadSeries: oc.datosBorrador?.cantidadSeries ?? null,
            repeticionesPrescritas: oc.datosBorrador?.repeticionesPrescritas ?? null,
            segundosPrescritos: oc.datosBorrador?.segundosPrescritos ?? null,
            descansoSegundos: oc.datosBorrador?.descansoSegundos ?? null,
            cargaKg: oc.datosBorrador?.cargaKg?.valor ?? null,
          });
        }
      }
      const calentamiento = [];
      for (const cal of d.calentamiento) {
        if (p.estado === EstadoPlan.PUBLICADO && cal.fichaPublicada && cal.prescripcionPublicada) {
          calentamiento.push({
            id: cal.id,
            ejercicioId: cal.ejercicioId,
            orden: cal.orden,
            nombreEjercicio: cal.fichaPublicada.nombre,
            grupoMuscular: cal.fichaPublicada.grupoMuscular,
            modalidad: cal.fichaPublicada.modalidad,
            indicaciones: cal.fichaPublicada.indicaciones,
            videoId: cal.fichaPublicada.video?.videoId ?? null,
            videoUrlEmbed: cal.fichaPublicada.video?.urlEmbed ?? null,
            videoUrlExterna: cal.fichaPublicada.video?.urlCanonicaWatch ?? null,
            ejercicioActivoEnCatalogo: true,
            cantidadSeries: cal.prescripcionPublicada.cantidadSeries,
            repeticionesPrescritas: cal.prescripcionPublicada.repeticionesPrescritas,
            segundosPrescritos: cal.prescripcionPublicada.segundosPrescritos,
            notaCalentamiento: cal.notaCalentamiento,
          });
        } else {
          const ej = await this.repoEjercicio.buscarPorId(cal.ejercicioId);
          calentamiento.push({
            id: cal.id,
            ejercicioId: cal.ejercicioId,
            orden: cal.orden,
            nombreEjercicio: ej?.nombre ?? 'Ejercicio',
            grupoMuscular: ej?.grupoMuscular ?? 'Grupo',
            modalidad: cal.datosBorrador?.modalidadReferencia ?? ModalidadEjercicio.REPETICIONES,
            indicaciones: ej?.indicaciones ?? null,
            videoId: ej?.video?.videoId ?? null,
            videoUrlEmbed: ej?.video?.urlEmbed ?? null,
            videoUrlExterna: ej?.video?.urlCanonicaWatch ?? null,
            ejercicioActivoEnCatalogo: ej?.activo ?? false,
            cantidadSeries: cal.datosBorrador?.cantidadSeries ?? null,
            repeticionesPrescritas: cal.datosBorrador?.repeticionesPrescritas ?? null,
            segundosPrescritos: cal.datosBorrador?.segundosPrescritos ?? null,
            notaCalentamiento: cal.notaCalentamiento,
          });
        }
      }
      dias.push({
        id: d.id,
        orden: d.orden,
        etiqueta: d.etiqueta,
        calentamiento,
        ocurrencias,
      });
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
      autorNombre: autor?.nombre ?? 'Autor',
      modalidad: p.modalidad,
      nombre: p.nombre,
      objetivoEntrenamiento: p.objetivoEntrenamiento,
      preparacionFisica: p.preparacionFisica,
      estado: p.estado,
      condicionVigencia,
      fechaInicio:
        p.estado === EstadoPlan.PUBLICADO
          ? (p.vigenciaPublicada?.fechaInicio ?? null)
          : p.fechaInicioPropuesta,
      fechaFin: p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.fechaFin ?? null) : null,
      semanas:
        p.estado === EstadoPlan.PUBLICADO ? (p.vigenciaPublicada?.semanas ?? null) : p.semanas,
      cantidadDias: p.dias.length,
      revision: p.revision,
      publicadoEn: p.publicadoEn ? p.publicadoEn.toISOString() : null,
      dias,
    };
  }

  public async buscarBorradorActualizacionPorSerie(
    seriePlanId: string,
  ): Promise<PlanEntrenamiento | null> {
    return (
      Array.from(this.planes.values()).find(
        (p) => p.seriePlanId === seriePlanId && p.esBorradorActualizacion,
      ) ?? null
    );
  }

  public async buscarVersionVigentePorSerie(
    seriePlanId: string,
  ): Promise<PlanEntrenamiento | null> {
    return (
      Array.from(this.planes.values()).find(
        (p) =>
          p.seriePlanId === seriePlanId && p.estado === EstadoPlan.PUBLICADO && !p.estaReemplazado,
      ) ?? null
    );
  }

  public async eliminarBorrador(planId: string): Promise<void> {
    this.planes.delete(planId);
  }
}

describe('Casos de uso de Planes de Entrenamiento (HU-04, HU-05, HU-06, HU-03, HU-02, HU-13)', () => {
  let repoCuenta: RepositorioCuentaEnMemoria;
  let repoAlumno: RepositorioAlumnoEnMemoria;
  let repoEjercicio: RepositorioEjercicioEnMemoria;
  let repoPlan: RepositorioPlanEnMemoria;
  let unidadDeTrabajo: UnidadDeTrabajo;
  let reloj: RelojSistema;
  let generadorId: GeneradorIdentidad;
  let secUuid: number;

  let adminCuenta: Cuenta;
  let profesor1Cuenta: Cuenta;
  let profesor2Cuenta: Cuenta;
  let alumnoCuenta: Cuenta;
  let otroAlumnoCuenta: Cuenta;
  let alumno: Alumno;
  let otroAlumno: Alumno;
  let ejPressBanca: Ejercicio;
  let ejPlancha: Ejercicio;

  let crearBorradorUseCase: CrearBorradorPlanUseCase;
  let guardarBorradorUseCase: GuardarBorradorPlanUseCase;
  let publicarPlanUseCase: PublicarPlanUseCase;
  let listarPlanesProfesorUseCase: ListarPlanesAlumnoProfesorUseCase;
  let obtenerPlanProfesorUseCase: ObtenerPlanProfesorUseCase;
  let listarMisPlanesAlumnoUseCase: ListarMisPlanesAlumnoUseCase;
  let obtenerMiPlanPublicadoUseCase: ObtenerMiPlanPublicadoUseCase;
  let editarEjercicioUseCase: EditarEjercicioUseCase;
  let desactivarEjercicioUseCase: DesactivarEjercicioUseCase;
  let reasignarAlumnoUseCase: ReasignarAlumnoUseCase;

  beforeEach(async () => {
    repoCuenta = new RepositorioCuentaEnMemoria();
    repoAlumno = new RepositorioAlumnoEnMemoria();
    repoEjercicio = new RepositorioEjercicioEnMemoria();
    repoPlan = new RepositorioPlanEnMemoria(repoCuenta, repoEjercicio);
    secUuid = 1;

    generadorId = {
      generarUuid: () => `uuid-gen-${secUuid++}`,
      generarTokenSeguro: () => `tok-${secUuid++}`,
    };

    // 2026-06-10T15:00:00Z -> 2026-06-10 en Argentina (UTC-3)
    reloj = {
      ahora: () => new Date('2026-06-10T15:00:00.000Z'),
    };

    const ctx: ContextoTransaccional = {
      repositorioCuenta: repoCuenta,
      repositorioSesion: {
        guardar: async () => undefined,
        buscarPorId: async () => null,
        eliminarPorId: async () => undefined,
        eliminarPorCuentaId: async () => undefined,
      },
      repositorioAlumno: repoAlumno,
      repositorioEjercicio: repoEjercicio,
      repositorioPlan: repoPlan,
      repositorioSesionEntrenamiento: {
        guardar: async () => undefined,
        buscarPorId: async () => null,
        buscarEnCursoPorAlumno: async () => null,
        obtenerDetallePorId: async () => null,
        listarPorAlumnoPaginado: async () => ({
          items: [],
          pagina: 1,
          tamanoPagina: 20,
          totalItems: 0,
          totalPaginas: 0,
        }),
        listarTodasFinalizadasPorAlumno: async () => [],
      },
      repositorioMedicion: {
        guardar: async () => undefined,
        buscarPorId: async () => null,
        buscarPorAlumnoYFecha: async () => null,
        listarPorAlumnoYPeriodo: async () => [],
        eliminar: async () => undefined,
        contarPorAlumnoYFecha: async () => 0,
      },
      bloquearCuentasEnOrden: async () => undefined,
      bloquearAlumno: async () => undefined,
      bloquearEjerciciosEnOrden: async () => undefined,
      bloquearPlan: async () => undefined,
      bloquearSesionEntrenamiento: async () => undefined,
    };

    unidadDeTrabajo = {
      ejecutarEnTransaccion: async <T>(op: (contexto: ContextoTransaccional) => Promise<T>) =>
        op(ctx),
    };

    adminCuenta = Cuenta.crearAdministradorInicial({
      id: 'admin-1',
      nombre: 'Admin Demo',
      correo: CorreoElectronico.crear('admin@gym.local'),
    });

    profesor1Cuenta = Cuenta.crearProfesor({
      id: 'prof-1',
      nombre: 'Profesor Uno',
      correo: CorreoElectronico.crear('prof1@gym.local'),
    });

    profesor2Cuenta = Cuenta.crearProfesor({
      id: 'prof-2',
      nombre: 'Profesor Dos',
      correo: CorreoElectronico.crear('prof2@gym.local'),
    });

    alumnoCuenta = Cuenta.crearAlumno({
      id: 'cuenta-al-1',
      nombre: 'Alumno Uno',
      correo: CorreoElectronico.crear('alumno1@gym.local'),
    });

    otroAlumnoCuenta = Cuenta.crearAlumno({
      id: 'cuenta-al-2',
      nombre: 'Alumno Dos',
      correo: CorreoElectronico.crear('alumno2@gym.local'),
    });

    alumno = Alumno.crear({
      id: 'alumno-1',
      cuentaId: alumnoCuenta.id,
      profesorResponsableId: profesor1Cuenta.id,
    });

    otroAlumno = Alumno.crear({
      id: 'alumno-2',
      cuentaId: otroAlumnoCuenta.id,
      profesorResponsableId: profesor2Cuenta.id,
    });

    ejPressBanca = Ejercicio.crear({
      id: 'ej-press',
      nombre: 'Press de banca',
      grupoMuscular: 'Pecho',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.TOTAL,
      indicaciones: 'Escápulas retraídas',
      enlaceVideo: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });

    ejPlancha = Ejercicio.crear({
      id: 'ej-plancha',
      nombre: 'Plancha abdominal',
      grupoMuscular: 'Core',
      modalidad: ModalidadEjercicio.TIEMPO,
      admiteCarga: false,
      indicaciones: 'Abdomen firme',
      enlaceVideo: 'https://youtu.be/abcDEF123_-',
    });

    await repoCuenta.guardar(adminCuenta);
    await repoCuenta.guardar(profesor1Cuenta);
    await repoCuenta.guardar(profesor2Cuenta);
    await repoCuenta.guardar(alumnoCuenta);
    await repoCuenta.guardar(otroAlumnoCuenta);
    await repoAlumno.guardarNuevo(alumno);
    await repoAlumno.guardarNuevo(otroAlumno);
    await repoEjercicio.guardar(ejPressBanca);
    await repoEjercicio.guardar(ejPlancha);

    crearBorradorUseCase = new CrearBorradorPlanUseCase(unidadDeTrabajo, generadorId, reloj);
    guardarBorradorUseCase = new GuardarBorradorPlanUseCase(unidadDeTrabajo, generadorId, reloj);
    publicarPlanUseCase = new PublicarPlanUseCase(unidadDeTrabajo, reloj);
    listarPlanesProfesorUseCase = new ListarPlanesAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );
    obtenerPlanProfesorUseCase = new ObtenerPlanProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );
    listarMisPlanesAlumnoUseCase = new ListarMisPlanesAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );
    obtenerMiPlanPublicadoUseCase = new ObtenerMiPlanPublicadoUseCase(
      repoCuenta,
      repoAlumno,
      repoPlan,
      reloj,
    );
    editarEjercicioUseCase = new EditarEjercicioUseCase(repoCuenta, repoEjercicio, unidadDeTrabajo);
    desactivarEjercicioUseCase = new DesactivarEjercicioUseCase(
      repoCuenta,
      repoEjercicio,
      unidadDeTrabajo,
    );
    reasignarAlumnoUseCase = new ReasignarAlumnoUseCase(unidadDeTrabajo, generadorId, reloj);
  });

  it('MCA-04.1 / MCA-06.1: el profesor responsable crea un borrador que el alumno no puede listar ni abrir hasta su publicación', async () => {
    const borrador = await crearBorradorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      alumnoId: alumno.id,
      nombre: 'Borrador Fuerza 1',
      objetivoEntrenamiento: 'Fuerza base',
    });

    expect(borrador.estado).toBe(EstadoPlan.BORRADOR);
    expect(borrador.autorId).toBe(profesor1Cuenta.id);

    const listadoAlumno = await listarMisPlanesAlumnoUseCase.ejecutar(alumnoCuenta.id);
    expect(listadoAlumno.planes).toHaveLength(0);

    await expect(
      obtenerMiPlanPublicadoUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: alumnoCuenta.id,
        planId: borrador.id,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);
  });

  it('MCA-01.5 / MR-01: impide que un profesor no responsable, el administrador o un alumno gestionen planes ajenos', async () => {
    const borrador = await crearBorradorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      alumnoId: alumno.id,
      nombre: 'Plan Alumno 1',
    });

    // Profesor 2 no responsable
    await expect(
      listarPlanesProfesorUseCase.ejecutar({
        profesorAutenticadoId: profesor2Cuenta.id,
        alumnoId: alumno.id,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);

    await expect(
      obtenerPlanProfesorUseCase.ejecutar({
        profesorAutenticadoId: profesor2Cuenta.id,
        planId: borrador.id,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);

    await expect(
      guardarBorradorUseCase.ejecutar({
        profesorAutenticadoId: profesor2Cuenta.id,
        planId: borrador.id,
        revisionEsperada: borrador.revision,
        nombre: 'Intento intruso',
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);

    // Administrador no gestiona planes deportivos
    await expect(
      crearBorradorUseCase.ejecutar({
        profesorAutenticadoId: adminCuenta.id,
        alumnoId: alumno.id,
        nombre: 'Intento admin',
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);
  });

  it('MCA-04.4 / MR-17: rechaza sobrescribir un borrador con una revisión desactualizada', async () => {
    const borrador = await crearBorradorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      alumnoId: alumno.id,
      nombre: 'Plan v1',
    });

    const guardado1 = await guardarBorradorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      planId: borrador.id,
      revisionEsperada: 1,
      nombre: 'Plan v2',
    });
    expect(guardado1.revision).toBe(2);

    await expect(
      guardarBorradorUseCase.ejecutar({
        profesorAutenticadoId: profesor1Cuenta.id,
        planId: borrador.id,
        revisionEsperada: 1,
        nombre: 'Intento con revisión vieja',
      }),
    ).rejects.toThrow(ErrorDominioPlan);
  });

  it('MCA-05.1 / MCA-03.4 / MCA-03.5 / MCA-06.3: publicar un plan congela las características estructurales del ejercicio y conserva su ficha instantánea aunque luego se editen indicaciones/video o se desactive en el catálogo', async () => {
    const borrador = await crearBorradorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      alumnoId: alumno.id,
      modalidad: ModalidadPlan.INDIVIDUAL,
      nombre: 'Bloque Fuerza Junio',
      objetivoEntrenamiento: 'Hipertrofia tren superior y core',
      preparacionFisica: '10 min movilidad torácica',
      fechaInicioPropuesta: '2026-06-10',
      semanas: 2,
      dias: [
        {
          ocurrencias: [
            {
              ejercicioId: ejPressBanca.id,
              cantidadSeries: 4,
              repeticionesPrescritas: 8,
              descansoSegundos: 120,
              cargaKg: 62.5,
            },
            {
              ejercicioId: ejPlancha.id,
              cantidadSeries: 3,
              segundosPrescritos: 45,
              descansoSegundos: 60,
            },
          ],
        },
      ],
    });

    const publicado = await publicarPlanUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      planId: borrador.id,
      revisionEsperada: borrador.revision,
    });

    expect(publicado.estado).toBe(EstadoPlan.PUBLICADO);
    expect(publicado.condicionVigencia).toBe(CondicionVigenciaPlan.VIGENTE);
    expect(publicado.fechaInicio).toBe('2026-06-10');
    expect(publicado.fechaFin).toBe('2026-06-23');

    // MCA-03.4: el ejercicio usado en plan publicado rechaza cambios de nombre, grupo, modalidad o carga
    await expect(
      editarEjercicioUseCase.ejecutar({
        profesorAutenticadoId: profesor1Cuenta.id,
        ejercicioId: ejPressBanca.id,
        nombre: 'Press inclinado',
        grupoMuscular: 'Pecho',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: 'Nuevas indicaciones',
        enlaceVideo: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      }),
    ).rejects.toThrow();

    // Pero sí permite actualizar indicaciones y enlace de video para futuros planes (MCA-03.4)
    await editarEjercicioUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      ejercicioId: ejPressBanca.id,
      nombre: 'Press de banca',
      grupoMuscular: 'Pecho',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.TOTAL,
      indicaciones: 'Indicaciones actualizadas en catálogo para planes futuros',
      enlaceVideo: 'https://youtu.be/newVIDEO123',
    });

    // Y permite desactivar el ejercicio en el catálogo para planes futuros (MCA-03.5)
    await desactivarEjercicioUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      ejercicioId: ejPressBanca.id,
    });

    // MCA-05.4 / MCA-06.3: al consultar el plan publicado, el alumno sigue viendo la ficha original e inmutable
    const consultaAlumno = await obtenerMiPlanPublicadoUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: publicado.id,
    });

    expect(consultaAlumno.dias[0].ocurrencias[0].indicaciones).toBe('Escápulas retraídas');
    expect(consultaAlumno.dias[0].ocurrencias[0].videoId).toBe('dQw4w9WgXcQ');
    expect(consultaAlumno.dias[0].ocurrencias[0].videoUrlEmbed).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    );
  });

  it('MCA-13.3 / MR-18: al reasignar un alumno a otro profesor, los planes y su autoría se conservan pero el profesor anterior pierde acceso y el nuevo lo obtiene', async () => {
    const borrador = await crearBorradorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      alumnoId: alumno.id,
      nombre: 'Plan Creado Por Profesor 1',
      objetivoEntrenamiento: 'Fuerza general',
    });

    await reasignarAlumnoUseCase.ejecutar({
      administradorId: adminCuenta.id,
      alumnoId: alumno.id,
      nuevoProfesorId: profesor2Cuenta.id,
    });

    // Profesor 1 pierde acceso tanto a listar como a consultar o publicar
    await expect(
      obtenerPlanProfesorUseCase.ejecutar({
        profesorAutenticadoId: profesor1Cuenta.id,
        planId: borrador.id,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);

    await expect(
      publicarPlanUseCase.ejecutar({
        profesorAutenticadoId: profesor1Cuenta.id,
        planId: borrador.id,
      }),
    ).rejects.toThrow(ErrorDominioIdentidad);

    // Profesor 2 (nuevo responsable) obtiene acceso y observa la autoría histórica intacta (profesor 1)
    const detalleParaNuevoResponsable = await obtenerPlanProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesor2Cuenta.id,
      planId: borrador.id,
    });
    expect(detalleParaNuevoResponsable.autorId).toBe(profesor1Cuenta.id);
    expect(detalleParaNuevoResponsable.autorNombre).toBe('Profesor Uno');
  });

  it('MCA-02.3 / MR-07 / MR-09: desactivar al alumno bloquea crear o publicar planes pero conserva sus planes al reactivarlo', async () => {
    const borrador = await crearBorradorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      alumnoId: alumno.id,
      modalidad: ModalidadPlan.INDIVIDUAL,
      nombre: 'Plan Conservado',
      objetivoEntrenamiento: 'Resistencia',
      fechaInicioPropuesta: '2026-06-10',
      semanas: 1,
      dias: [
        {
          ocurrencias: [
            {
              ejercicioId: ejPlancha.id,
              cantidadSeries: 3,
              segundosPrescritos: 30,
              descansoSegundos: 30,
            },
          ],
        },
      ],
    });

    alumnoCuenta.desactivar();
    await repoCuenta.guardar(alumnoCuenta);

    await expect(
      publicarPlanUseCase.ejecutar({
        profesorAutenticadoId: profesor1Cuenta.id,
        planId: borrador.id,
        revisionEsperada: borrador.revision,
      }),
    ).rejects.toThrow(ErrorDominioPlan);

    // Reactivar alumno restaura la posibilidad de publicar y consultar sus planes conservados
    alumnoCuenta.reactivar();
    await repoCuenta.guardar(alumnoCuenta);

    const publicado = await publicarPlanUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      planId: borrador.id,
      revisionEsperada: borrador.revision,
    });
    expect(publicado.estado).toBe(EstadoPlan.PUBLICADO);
  });
});
