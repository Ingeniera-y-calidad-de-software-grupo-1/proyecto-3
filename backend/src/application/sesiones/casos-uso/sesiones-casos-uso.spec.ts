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
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { PlanEntrenamiento } from '../../../domain/planes/plan-entrenamiento.entity';
import {
  RepositorioPlan,
  VistaDetallePlan,
  VistaResumenPlan,
} from '../../../domain/planes/repositorio-plan.interface';
import { EstadoSerie } from '../../../domain/sesiones/estado-serie.enum';
import { EstadoSesion } from '../../../domain/sesiones/estado-sesion.enum';
import { PercepcionEsfuerzo } from '../../../domain/sesiones/percepcion-esfuerzo.enum';
import {
  PaginaHistorialSesiones,
  RepositorioSesionEntrenamiento,
  VistaDetalleSesion,
  construirVistaDetalleSesion,
  construirVistaResumenSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { ReasignarAlumnoUseCase } from '../../alumnos/casos-uso/reasignar-alumno.use-case';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import {
  ContextoTransaccional,
  UnidadDeTrabajo,
} from '../../identidad/contratos/unidad-de-trabajo.interface';
import { CancelarSesionUseCase } from './cancelar-sesion.use-case';
import { FinalizarSesionUseCase } from './finalizar-sesion.use-case';
import { GuardarAvanceSesionUseCase } from './guardar-avance-sesion.use-case';
import { IniciarEntrenamientoUseCase } from './iniciar-entrenamiento.use-case';
import { ListarMisSesionesAlumnoUseCase } from './listar-mis-sesiones-alumno.use-case';
import { ListarSesionesAlumnoProfesorUseCase } from './listar-sesiones-alumno-profesor.use-case';
import { ObtenerMiSesionAlumnoUseCase } from './obtener-mi-sesion-alumno.use-case';
import { ObtenerMiSesionEnCursoUseCase } from './obtener-mi-sesion-en-curso.use-case';
import { ObtenerSesionProfesorUseCase } from './obtener-sesion-profesor.use-case';
import { RegistrarEncuestaWellnessUseCase } from './registrar-encuesta-wellness.use-case';

class RepositorioCuentaEnMemoria implements RepositorioCuenta {
  private readonly cuentas = new Map<string, Cuenta>();

  public async buscarPorId(id: string): Promise<Cuenta | null> {
    return this.cuentas.get(id) ?? null;
  }

  public async buscarPorCorreo(correo: CorreoElectronico): Promise<Cuenta | null> {
    for (const c of this.cuentas.values()) {
      if (c.correo.esIgualA(correo)) {
        return c;
      }
    }
    return null;
  }

  public async buscarAdministradorInicial(): Promise<Cuenta | null> {
    return null;
  }

  public async listarProfesores(): Promise<Cuenta[]> {
    return [];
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
    for (const a of this.alumnos.values()) {
      if (a.cuentaId === cuentaId) {
        return a;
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

  public async contarPorProfesorResponsable(): Promise<number> {
    return 0;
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

  public async buscarCatalogo(): Promise<VistaEjercicioCatalogo[]> {
    return [];
  }

  public async listarGruposMusculares(): Promise<string[]> {
    return [];
  }
}

class RepositorioPlanEnMemoria implements RepositorioPlan {
  private readonly planes = new Map<string, PlanEntrenamiento>();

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

  public async listarResumenesPorAlumno(): Promise<VistaResumenPlan[]> {
    return [];
  }

  public async obtenerVistaDetallePorId(): Promise<VistaDetallePlan | null> {
    return null;
  }
}

class RepositorioSesionEntrenamientoEnMemoria implements RepositorioSesionEntrenamiento {
  private readonly sesiones = new Map<string, SesionEntrenamiento>();

  public async guardar(sesion: SesionEntrenamiento): Promise<void> {
    this.sesiones.set(sesion.id, sesion);
  }

  public async buscarPorId(sesionId: string): Promise<SesionEntrenamiento | null> {
    return this.sesiones.get(sesionId) ?? null;
  }

  public async buscarEnCursoPorAlumno(alumnoId: string): Promise<SesionEntrenamiento | null> {
    for (const s of this.sesiones.values()) {
      if (s.alumnoId === alumnoId && s.estado === EstadoSesion.EN_CURSO) {
        return s;
      }
    }
    return null;
  }

  public async obtenerDetallePorId(sesionId: string): Promise<VistaDetalleSesion | null> {
    const sesion = this.sesiones.get(sesionId);
    if (!sesion) {
      return null;
    }
    return construirVistaDetalleSesion(sesion);
  }

  public async listarPorAlumnoPaginado(params: {
    alumnoId: string;
    pagina: number;
    tamanoPagina: number;
  }): Promise<PaginaHistorialSesiones> {
    const todas = Array.from(this.sesiones.values())
      .filter((s) => s.alumnoId === params.alumnoId)
      .sort((a, b) => b.iniciadaEn.getTime() - a.iniciadaEn.getTime());

    const totalItems = todas.length;
    const totalPaginas = totalItems === 0 ? 0 : Math.ceil(totalItems / params.tamanoPagina);
    const inicio = (params.pagina - 1) * params.tamanoPagina;
    const items = todas
      .slice(inicio, inicio + params.tamanoPagina)
      .map((s) => construirVistaResumenSesion(s));

    return {
      items,
      pagina: params.pagina,
      tamanoPagina: params.tamanoPagina,
      totalItems,
      totalPaginas,
    };
  }

  public async listarTodasFinalizadasPorAlumno(alumnoId: string): Promise<SesionEntrenamiento[]> {
    return Array.from(this.sesiones.values())
      .filter((s) => s.alumnoId === alumnoId && s.estado === EstadoSesion.FINALIZADA)
      .sort((a, b) => a.iniciadaEn.getTime() - b.iniciadaEn.getTime());
  }
}

describe('Casos de uso de Sesiones de Entrenamiento (HU-06, HU-07, MCA-09.1, MR-11..14, MR-17)', () => {
  let repoCuenta: RepositorioCuentaEnMemoria;
  let repoAlumno: RepositorioAlumnoEnMemoria;
  let repoEjercicio: RepositorioEjercicioEnMemoria;
  let repoPlan: RepositorioPlanEnMemoria;
  let repoSesionEntrenamiento: RepositorioSesionEntrenamientoEnMemoria;
  let unidadDeTrabajo: UnidadDeTrabajo;
  let instanteActual: Date;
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
  let planPublicado: PlanEntrenamiento;

  let iniciarUseCase: IniciarEntrenamientoUseCase;
  let obtenerEnCursoUseCase: ObtenerMiSesionEnCursoUseCase;
  let guardarAvanceUseCase: GuardarAvanceSesionUseCase;
  let finalizarUseCase: FinalizarSesionUseCase;
  let cancelarUseCase: CancelarSesionUseCase;
  let listarMisSesionesUseCase: ListarMisSesionesAlumnoUseCase;
  let obtenerMiSesionUseCase: ObtenerMiSesionAlumnoUseCase;
  let listarSesionesProfesorUseCase: ListarSesionesAlumnoProfesorUseCase;
  let obtenerSesionProfesorUseCase: ObtenerSesionProfesorUseCase;
  let reasignarAlumnoUseCase: ReasignarAlumnoUseCase;

  beforeEach(async () => {
    repoCuenta = new RepositorioCuentaEnMemoria();
    repoAlumno = new RepositorioAlumnoEnMemoria();
    repoEjercicio = new RepositorioEjercicioEnMemoria();
    repoPlan = new RepositorioPlanEnMemoria();
    repoSesionEntrenamiento = new RepositorioSesionEntrenamientoEnMemoria();
    secUuid = 1;

    generadorId = {
      generarUuid: () => `uuid-sesion-${secUuid++}`,
      generarTokenSeguro: () => `token-${secUuid++}`,
    };

    instanteActual = new Date('2026-06-10T15:00:00.000Z');
    reloj = {
      ahora: () => new Date(instanteActual.getTime()),
    };

    const ctx: ContextoTransaccional = {
      repositorioCuenta: repoCuenta,
      repositorioAlumno: repoAlumno,
      repositorioSesion: {
        guardar: async () => undefined,
        buscarPorId: async () => null,
        eliminarPorId: async () => undefined,
        eliminarPorCuentaId: async () => undefined,
      },
      repositorioEjercicio: repoEjercicio,
      repositorioPlan: repoPlan,
      repositorioSesionEntrenamiento: repoSesionEntrenamiento,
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
      nombre: 'Admin Gym',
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
      id: 'cuenta-alumno-1',
      nombre: 'Alumno Uno',
      correo: CorreoElectronico.crear('alumno1@gym.local'),
    });
    otroAlumnoCuenta = Cuenta.crearAlumno({
      id: 'cuenta-alumno-2',
      nombre: 'Alumno Dos',
      correo: CorreoElectronico.crear('alumno2@gym.local'),
    });

    await repoCuenta.guardarNuevaConCredencial(adminCuenta);
    await repoCuenta.guardarNuevaConCredencial(profesor1Cuenta);
    await repoCuenta.guardarNuevaConCredencial(profesor2Cuenta);
    await repoCuenta.guardarNuevaConCredencial(alumnoCuenta);
    await repoCuenta.guardarNuevaConCredencial(otroAlumnoCuenta);

    alumno = Alumno.crear({
      id: 'alumno-1',
      cuentaId: alumnoCuenta.id,
      profesorResponsableId: profesor1Cuenta.id,
    });
    otroAlumno = Alumno.crear({
      id: 'alumno-2',
      cuentaId: otroAlumnoCuenta.id,
      profesorResponsableId: profesor1Cuenta.id,
    });
    await repoAlumno.guardarNuevo(alumno);
    await repoAlumno.guardarNuevo(otroAlumno);

    const ejPressBanca = Ejercicio.crear({
      id: 'ej-press',
      nombre: 'Press de banca',
      grupoMuscular: 'Pecho',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.TOTAL,
      indicaciones: 'Pecho arriba',
      enlaceVideo: 'https://youtu.be/dQw4w9WgXcQ',
    });
    const ejPlancha = Ejercicio.crear({
      id: 'ej-plancha',
      nombre: 'Plancha isométrica',
      grupoMuscular: 'Core',
      modalidad: ModalidadEjercicio.TIEMPO,
      admiteCarga: false,
      indicaciones: 'Abdomen firme',
    });
    await repoEjercicio.guardar(ejPressBanca);
    await repoEjercicio.guardar(ejPlancha);

    planPublicado = PlanEntrenamiento.crearBorrador({
      id: 'plan-vigente-1',
      alumnoId: alumno.id,
      autorId: profesor1Cuenta.id,
      modalidad: ModalidadPlan.INDIVIDUAL,
      nombre: 'Plan Fuerza Junio',
      objetivoEntrenamiento: 'Fuerza base',
      preparacionFisica: 'Movilidad 10 min',
      fechaInicioPropuesta: '2026-06-01',
      semanas: 4,
    });
    planPublicado.actualizarBorrador({
      revisionEsperada: 1,
      dias: [
        {
          id: 'dia-1',
          ocurrencias: [
            {
              id: 'oc-1',
              ejercicio: ejPressBanca,
              datosPrescripcion: {
                cantidadSeries: 2,
                repeticionesPrescritas: 10,
                descansoSegundos: 90,
                cargaKg: 60,
              },
            },
            {
              id: 'oc-2',
              ejercicio: ejPlancha,
              datosPrescripcion: {
                cantidadSeries: 1,
                segundosPrescritos: 45,
                descansoSegundos: 45,
                cargaKg: null,
              },
            },
          ],
        },
      ],
    });
    planPublicado.publicar({
      revisionEsperada: 2,
      fechaInicio: '2026-06-01',
      fechaActualArgentina: '2026-06-01',
      instantePublicacion: new Date('2026-06-01T12:00:00Z'),
      ejerciciosPorId: new Map([
        [ejPressBanca.id, ejPressBanca],
        [ejPlancha.id, ejPlancha],
      ]),
      planesPublicadosExistentes: [],
    });
    await repoPlan.guardar(planPublicado);

    iniciarUseCase = new IniciarEntrenamientoUseCase(unidadDeTrabajo, generadorId, reloj);
    obtenerEnCursoUseCase = new ObtenerMiSesionEnCursoUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    guardarAvanceUseCase = new GuardarAvanceSesionUseCase(unidadDeTrabajo, reloj);
    finalizarUseCase = new FinalizarSesionUseCase(unidadDeTrabajo, reloj);
    cancelarUseCase = new CancelarSesionUseCase(unidadDeTrabajo, reloj);
    listarMisSesionesUseCase = new ListarMisSesionesAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    obtenerMiSesionUseCase = new ObtenerMiSesionAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    listarSesionesProfesorUseCase = new ListarSesionesAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    obtenerSesionProfesorUseCase = new ObtenerSesionProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoSesionEntrenamiento,
    );
    reasignarAlumnoUseCase = new ReasignarAlumnoUseCase(unidadDeTrabajo, generadorId, reloj);
  });

  it('MCA-06.4 / MCA-06.5: inicia sesión de entrenamiento desde un día de plan vigente y retoma la misma sesión ante doble inicio', async () => {
    const inicio1 = await iniciarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planPublicado.id,
      diaPlanId: 'dia-1',
    });

    expect(inicio1.retomada).toBe(false);
    expect(inicio1.sesion.estado).toBe(EstadoSesion.EN_CURSO);
    expect(inicio1.sesion.ejercicios).toHaveLength(2);
    expect(inicio1.sesion.ejercicios[0].semaforo.texto).toBe('Pendiente');

    const inicio2 = await iniciarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planPublicado.id,
      diaPlanId: 'dia-1',
    });

    expect(inicio2.retomada).toBe(true);
    expect(inicio2.sesion.id).toBe(inicio1.sesion.id);

    const enCurso = await obtenerEnCursoUseCase.ejecutar(alumnoCuenta.id);
    expect(enCurso?.id).toBe(inicio1.sesion.id);
  });

  it('MCA-07.1..07.5 / MCA-06.5: guarda avance, permite finalizar aún tras vencer el plan, calcula semáforo y el nuevo profesor responsable tras reasignación puede consultarla', async () => {
    const { sesion } = await iniciarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planPublicado.id,
      diaPlanId: 'dia-1',
      wellness: {
        fatiga: 4,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 4,
        estadoAnimico: 4,
      },
    });

    expect(sesion.wellness).not.toBeNull();
    expect(sesion.wellness?.promedio).toBe(4.0);
    expect(sesion.wellness?.nivelAlerta).toBe('VERDE');

    const ejPressId = sesion.ejercicios[0].id;
    const ejPlanchaId = sesion.ejercicios[1].id;

    // Guardar avance parcial
    const avance = await guardarAvanceUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: sesion.id,
      revisionEsperada: 1,
      ejercicios: [
        {
          ejercicioEnSesionId: ejPressId,
          series: [
            { ordinal: 1, estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaKg: 60 },
            { ordinal: 2, estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaKg: 60 },
          ],
          percepcion: PercepcionEsfuerzo.DIFICIL,
        },
      ],
    });
    expect(avance.revision).toBe(2);

    // Conflicto de revisión si envía revisión vieja
    await expect(
      guardarAvanceUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: alumnoCuenta.id,
        sesionId: sesion.id,
        revisionEsperada: 1,
        ejercicios: [],
      }),
    ).rejects.toThrow(/modificada por otra operación/);

    // Reasignación administrativa con sesión EN_CURSO (HU-13, MR-03, MR-18)
    await reasignarAlumnoUseCase.ejecutar({
      administradorId: adminCuenta.id,
      alumnoId: alumno.id,
      nuevoProfesorId: profesor2Cuenta.id,
    });

    // Avanzar fecha más allá de la fecha de fin del plan (2026-06-28 -> 2026-07-05)
    instanteActual = new Date('2026-07-05T18:00:00.000Z');

    // La sesión iniciada cuando el plan era vigente puede finalizarse tras vencer el plan (MCA-06.5)
    const finalizada = await finalizarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: sesion.id,
      revisionEsperada: 2,
      ejercicios: [
        {
          ejercicioEnSesionId: ejPlanchaId,
          series: [{ ordinal: 1, estado: EstadoSerie.REALIZADA, cumplioObjetivo: true }],
          percepcion: PercepcionEsfuerzo.ADECUADA,
        },
      ],
    });

    expect(finalizada.estado).toBe(EstadoSesion.FINALIZADA);
    expect(finalizada.ejercicios[0].semaforo.color).toBe('AMARILLO');
    expect(finalizada.ejercicios[1].semaforo.color).toBe('VERDE');
    expect(finalizada.resumenSemaforo).toEqual({ verdes: 1, amarillos: 1, rojos: 0 });

    // El profesor anterior pierde acceso (403 ACCESO_PROHIBIDO) y el nuevo profesor puede consultarla
    await expect(
      obtenerSesionProfesorUseCase.ejecutar({
        profesorAutenticadoId: profesor1Cuenta.id,
        sesionId: sesion.id,
      }),
    ).rejects.toThrow(/no está bajo tu responsabilidad/);

    const vistaNuevoProfesor = await obtenerSesionProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesor2Cuenta.id,
      sesionId: sesion.id,
    });
    expect(vistaNuevoProfesor.id).toBe(sesion.id);
    expect(vistaNuevoProfesor.ejercicios[0].semaforo.color).toBe('AMARILLO');
    expect(vistaNuevoProfesor.ejercicios[1].semaforo.color).toBe('VERDE');
  });

  it('MCA-07.4 / MCA-09.1: cancela sesión con motivo liberando la restricción de sesión abierta y pagina historial de 20 en 20 en orden descendente', async () => {
    // Crear y cerrar 25 sesiones para verificar paginación de 20 por página (MCA-09.1)
    for (let i = 1; i <= 25; i += 1) {
      instanteActual = new Date(Date.UTC(2026, 5, 1, 12, i, 0));
      const { sesion } = await iniciarUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: alumnoCuenta.id,
        planId: planPublicado.id,
        diaPlanId: 'dia-1',
      });
      await cancelarUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: alumnoCuenta.id,
        sesionId: sesion.id,
        motivo: `Cancelación de prueba #${i}`,
      });
    }

    const pagina1Alumno = await listarMisSesionesUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      pagina: 1,
    });
    expect(pagina1Alumno.tamanoPagina).toBe(20);
    expect(pagina1Alumno.totalItems).toBe(25);
    expect(pagina1Alumno.totalPaginas).toBe(2);
    expect(pagina1Alumno.items).toHaveLength(20);
    // Más reciente primero (#25 antes que #24)
    expect(pagina1Alumno.items[0].motivoCancelacion).toBe('Cancelación de prueba #25');
    expect(pagina1Alumno.items[19].motivoCancelacion).toBe('Cancelación de prueba #6');

    const detalleSesion25 = await obtenerMiSesionUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: pagina1Alumno.items[0].id,
    });
    expect(detalleSesion25.id).toBe(pagina1Alumno.items[0].id);
    expect(detalleSesion25.estado).toBe('CANCELADA');

    const pagina2Profesor = await listarSesionesProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesor1Cuenta.id,
      alumnoId: alumno.id,
      pagina: 2,
    });
    expect(pagina2Profesor.items).toHaveLength(5);
    expect(pagina2Profesor.items[0].motivoCancelacion).toBe('Cancelación de prueba #5');
    expect(pagina2Profesor.items[4].motivoCancelacion).toBe('Cancelación de prueba #1');
  });

  it('permite registrar la encuesta Wellness en una sesión en curso mediante RegistrarEncuestaWellnessUseCase', async () => {
    const registrarWellnessUseCase = new RegistrarEncuestaWellnessUseCase(unidadDeTrabajo, reloj);

    const inicio = await iniciarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planPublicado.id,
      diaPlanId: 'dia-1',
    });

    const actualizada = await registrarWellnessUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicio.sesion.id,
      fatiga: 5,
      calidadSueno: 5,
      dolorMuscular: 4,
      nivelEstres: 4,
      estadoAnimico: 5,
    });

    expect(actualizada.wellness).not.toBeNull();
    expect(actualizada.wellness?.promedio).toBe(4.6);
    expect(actualizada.wellness?.puntajeTotal).toBe(23);
    expect(actualizada.wellness?.nivelAlerta).toBe('VERDE');
    expect(actualizada.wellness?.fatigaTexto).toBe('Muy baja');
  });

  it('finaliza directamente con autovaloraciones locales sin GuardarAvance ni series, rechaza faltantes identificando el ejercicio, es idempotente y bloquea otro alumno', async () => {
    const registrarWellnessUseCase = new RegistrarEncuestaWellnessUseCase(unidadDeTrabajo, reloj);

    const inicio = await iniciarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planPublicado.id,
      diaPlanId: 'dia-1',
    });

    await registrarWellnessUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicio.sesion.id,
      fatiga: 4,
      calidadSueno: 4,
      dolorMuscular: 4,
      nivelEstres: 4,
      estadoAnimico: 4,
    });

    const ej1Id = inicio.sesion.ejercicios[0].id;
    const ej2Id = inicio.sesion.ejercicios[1].id;

    // Otro alumno no puede finalizar esta sesión
    await expect(
      finalizarUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: otroAlumnoCuenta.id,
        sesionId: inicio.sesion.id,
        revisionEsperada: 1,
        ejercicios: [
          { ejercicioEnSesionId: ej1Id, percepcion: PercepcionEsfuerzo.FACIL },
          { ejercicioEnSesionId: ej2Id, percepcion: PercepcionEsfuerzo.DIFICIL },
        ],
      }),
    ).rejects.toThrow(/No tenés permiso para finalizar/);

    // Falta valoración en ej2 -> rechaza identificando el ejercicio y deja la sesión EN_CURSO
    await expect(
      finalizarUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: alumnoCuenta.id,
        sesionId: inicio.sesion.id,
        revisionEsperada: 2,
        ejercicios: [
          { ejercicioEnSesionId: ej1Id, percepcion: PercepcionEsfuerzo.DIFICIL },
          { ejercicioEnSesionId: ej2Id, percepcion: null },
        ],
      }),
    ).rejects.toThrow(/Plancha isométrica/);

    // Finaliza directamente con valoraciones locales (sin llamar a guardarAvance ni registrar series)
    const finalizada = await finalizarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicio.sesion.id,
      revisionEsperada: 2,
      ejercicios: [
        { ejercicioEnSesionId: ej1Id, percepcion: PercepcionEsfuerzo.DIFICIL },
        { ejercicioEnSesionId: ej2Id, percepcion: PercepcionEsfuerzo.NO_COMPLETADO },
      ],
    });

    expect(finalizada.estado).toBe('FINALIZADA');
    expect(finalizada.ejercicios[0].semaforo.color).toBe('AMARILLO');
    expect(finalizada.ejercicios[1].semaforo.color).toBe('ROJO');
    expect(finalizada.ejercicios[0].series.every((s) => s.estado === 'PENDIENTE')).toBe(true);

    // Reintentar finalizar es idempotente y no duplica el cierre ni incrementa revisión
    const reintento = await finalizarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicio.sesion.id,
    });
    expect(reintento.estado).toBe('FINALIZADA');
    expect(reintento.revision).toBe(finalizada.revision);
  });

  it('permite retomar una sesión antigua abierta con una serie ya registrada y finalizarla con el flujo simplificado', async () => {
    const registrarWellnessUseCase = new RegistrarEncuestaWellnessUseCase(unidadDeTrabajo, reloj);

    const inicio = await iniciarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      planId: planPublicado.id,
      diaPlanId: 'dia-1',
    });

    await registrarWellnessUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicio.sesion.id,
      fatiga: 4,
      calidadSueno: 4,
      dolorMuscular: 4,
      nivelEstres: 4,
      estadoAnimico: 4,
    });

    const ej1Id = inicio.sesion.ejercicios[0].id;
    const ej2Id = inicio.sesion.ejercicios[1].id;

    // Simula sesión antigua abierta que ya tenía 1 serie registrada y la 2da pendiente
    const guardadaAntigua = await guardarAvanceUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicio.sesion.id,
      revisionEsperada: 2,
      ejercicios: [
        {
          ejercicioEnSesionId: ej1Id,
          series: [{ ordinal: 1, estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaKg: 60 }],
          percepcion: null,
        },
      ],
    });

    // Finaliza ahora con el flujo simplificado enviando solo las valoraciones finales (sin series)
    const finalizada = await finalizarUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: alumnoCuenta.id,
      sesionId: inicio.sesion.id,
      revisionEsperada: guardadaAntigua.revision,
      ejercicios: [
        { ejercicioEnSesionId: ej1Id, percepcion: PercepcionEsfuerzo.FACIL },
        { ejercicioEnSesionId: ej2Id, percepcion: PercepcionEsfuerzo.ADECUADA },
      ],
    });

    expect(finalizada.estado).toBe('FINALIZADA');
    expect(finalizada.ejercicios[0].semaforo.color).toBe('VERDE');
    expect(finalizada.ejercicios[1].semaforo.color).toBe('VERDE');
    // Preserva la serie histórica previa sin borrarla ni inventar la segunda
    expect(finalizada.ejercicios[0].series[0].estado).toBe('REALIZADA');
    expect(finalizada.ejercicios[0].series[0].cargaKg).toBe(60);
    expect(finalizada.ejercicios[0].series[1].estado).toBe('PENDIENTE');
  });
});
