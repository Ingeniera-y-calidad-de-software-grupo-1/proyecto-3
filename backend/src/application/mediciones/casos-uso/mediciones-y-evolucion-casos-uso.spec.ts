import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { RepositorioEjercicio } from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import { MedicionCorporal } from '../../../domain/mediciones/medicion-corporal.entity';
import {
  FiltroPeriodoMediciones,
  RepositorioMedicion,
} from '../../../domain/mediciones/repositorio-medicion.interface';
import { CargaKg } from '../../../domain/planes/carga-kg.vo';
import { FichaEjercicio } from '../../../domain/planes/ficha-ejercicio.vo';
import { Prescripcion } from '../../../domain/planes/prescripcion.vo';
import { EjercicioEnSesion } from '../../../domain/sesiones/ejercicio-en-sesion.entity';
import { EstadoSerie } from '../../../domain/sesiones/estado-serie.enum';
import { EstadoSesion } from '../../../domain/sesiones/estado-sesion.enum';
import { RepositorioSesionEntrenamiento } from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { SerieRegistrada } from '../../../domain/sesiones/serie-registrada.entity';
import { SesionEntrenamiento } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import {
  ContextoTransaccional,
  UnidadDeTrabajo,
} from '../../identidad/contratos/unidad-de-trabajo.interface';
import { ConsultarEvolucionCargasAlumnoProfesorUseCase } from '../../evolucion/casos-uso/consultar-evolucion-cargas-alumno-profesor.use-case';
import { ConsultarEvolucionCargasAlumnoUseCase } from '../../evolucion/casos-uso/consultar-evolucion-cargas-alumno.use-case';
import { ListarEjerciciosEvolucionUseCase } from '../../evolucion/casos-uso/listar-ejercicios-evolucion.use-case';
import { EditarMedicionCorporalUseCase } from './editar-medicion-corporal.use-case';
import { EliminarMedicionCorporalUseCase } from './eliminar-medicion-corporal.use-case';
import { ListarMedicionesAlumnoProfesorUseCase } from './listar-mediciones-alumno-profesor.use-case';
import { ListarMisMedicionesAlumnoUseCase } from './listar-mis-mediciones-alumno.use-case';
import { RegistrarMedicionCorporalUseCase } from './registrar-medicion-corporal.use-case';

class RepositorioMedicionEnMemoria implements RepositorioMedicion {
  private readonly mediciones = new Map<string, MedicionCorporal>();

  public async guardar(medicion: MedicionCorporal): Promise<void> {
    this.mediciones.set(medicion.id, medicion);
  }

  public async buscarPorId(id: string): Promise<MedicionCorporal | null> {
    return this.mediciones.get(id) ?? null;
  }

  public async buscarPorAlumnoYFecha(
    alumnoId: string,
    fecha: string,
  ): Promise<MedicionCorporal | null> {
    for (const m of this.mediciones.values()) {
      if (m.alumnoId === alumnoId && m.fecha === fecha) {
        return m;
      }
    }
    return null;
  }

  public async listarPorAlumnoYPeriodo(
    filtro: FiltroPeriodoMediciones,
  ): Promise<MedicionCorporal[]> {
    return Array.from(this.mediciones.values())
      .filter((m) => {
        if (m.alumnoId !== filtro.alumnoId) return false;
        if (filtro.inicio && m.fecha < filtro.inicio) return false;
        if (filtro.fin && m.fecha > filtro.fin) return false;
        return true;
      })
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  public async eliminar(id: string): Promise<void> {
    this.mediciones.delete(id);
  }

  public async contarPorAlumnoYFecha(
    alumnoId: string,
    fecha: string,
    excluirId?: string,
  ): Promise<number> {
    let cuenta = 0;
    for (const m of this.mediciones.values()) {
      if (m.alumnoId === alumnoId && m.fecha === fecha && m.id !== excluirId) {
        cuenta++;
      }
    }
    return cuenta;
  }
}

describe('Casos de uso de Mediciones y Evolución (HU-08, HU-09, CA-08.1..CA-08.5, CA-09.2..CA-09.5, MR-15, MR-16)', () => {
  let repoCuenta: RepositorioCuenta;
  let repoAlumno: RepositorioAlumno;
  let repoEjercicio: RepositorioEjercicio;
  let repoSesion: RepositorioSesionEntrenamiento;
  let repoMedicion: RepositorioMedicionEnMemoria;
  let unidadDeTrabajo: UnidadDeTrabajo;
  let reloj: RelojSistema;
  let generadorId: GeneradorIdentidad;

  let cuentaProfesor1: Cuenta;
  let cuentaProfesor2: Cuenta;
  let cuentaAlumno1: Cuenta;
  let cuentaAlumno2: Cuenta;
  let alumno1: Alumno;
  let alumno2: Alumno;

  let registrarMedicionUseCase: RegistrarMedicionCorporalUseCase;
  let editarMedicionUseCase: EditarMedicionCorporalUseCase;
  let eliminarMedicionUseCase: EliminarMedicionCorporalUseCase;
  let listarMisMedicionesUseCase: ListarMisMedicionesAlumnoUseCase;
  let listarMedicionesProfesorUseCase: ListarMedicionesAlumnoProfesorUseCase;
  let consultarEvolucionAlumnoUseCase: ConsultarEvolucionCargasAlumnoUseCase;
  let consultarEvolucionProfesorUseCase: ConsultarEvolucionCargasAlumnoProfesorUseCase;
  let listarEjerciciosEvolucionUseCase: ListarEjerciciosEvolucionUseCase;

  const cuentas = new Map<string, Cuenta>();
  const alumnos = new Map<string, Alumno>();
  const ejercicios = new Map<string, Ejercicio>();
  const sesionesFinalizadas: SesionEntrenamiento[] = [];

  beforeEach(() => {
    cuentas.clear();
    alumnos.clear();
    ejercicios.clear();
    sesionesFinalizadas.length = 0;
    repoMedicion = new RepositorioMedicionEnMemoria();

    reloj = { ahora: () => new Date('2026-10-31T12:00:00-03:00') };
    let uuidSec = 1;
    generadorId = {
      generarUuid: () => `uuid-${uuidSec++}`,
      generarTokenSeguro: () => 'token',
    };

    repoCuenta = {
      buscarPorId: async (id: string) => cuentas.get(id) ?? null,
      buscarPorCorreo: async (c: CorreoElectronico) =>
        Array.from(cuentas.values()).find((x) => x.correo.valor === c.valor) ?? null,
      buscarAdministradorInicial: async () => null,
      listarProfesores: async () => [],
      guardarNuevaConCredencial: async () => {},
      actualizarIdentidad: async () => {},
      actualizarEstado: async () => {},
      obtenerHashContrasena: async () => null,
      actualizarHashContrasena: async () => {},
    };

    repoAlumno = {
      guardarNuevo: async (a: Alumno) => {
        alumnos.set(a.id, a);
      },
      buscarPorId: async (id: string) => alumnos.get(id) ?? null,
      buscarPorCuentaId: async (cId: string) =>
        Array.from(alumnos.values()).find((a) => a.cuentaId === cId) ?? null,
      obtenerVistaProfesorPorId: async () => null,
      listarPorProfesorResponsable: async () => [],
      listarParaAdministracion: async () => [],
      contarPorProfesorResponsable: async () => 0,
      guardarReasignacion: async () => {},
      listarHistorialReasignaciones: async () => [],
    };

    repoEjercicio = {
      guardar: async (e: Ejercicio) => {
        ejercicios.set(e.id, e);
      },
      buscarPorId: async (id: string) => ejercicios.get(id) ?? null,
      buscarCatalogo: async () =>
        Array.from(ejercicios.values()).map((e) => ({
          id: e.id,
          nombre: e.nombre,
          grupoMuscular: e.grupoMuscular,
          modalidad: e.modalidad,
          admiteCarga: e.admiteCarga,
          convencionCarga: e.convencionCarga,
          indicaciones: e.indicaciones,
          videoId: null,
          videoUrlEmbed: null,
          videoUrlExterna: null,
          activo: e.activo,
          usadoEnPlanPublicado: e.usadoEnPlanPublicado,
        })),
      listarGruposMusculares: async () => ['Pecho', 'Espalda'],
    };

    repoSesion = {
      guardar: async () => {},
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
      listarTodasFinalizadasPorAlumno: async (alId) =>
        sesionesFinalizadas.filter((s) => s.alumnoId === alId),
    };

    const ctx: ContextoTransaccional = {
      repositorioCuenta: repoCuenta,
      repositorioAlumno: repoAlumno,
      repositorioSesion: {
        guardar: async () => {},
        buscarPorId: async () => null,
        eliminarPorId: async () => {},
        eliminarPorCuentaId: async () => {},
      },
      repositorioEjercicio: repoEjercicio,
      repositorioPlan: {
        guardar: async () => {},
        buscarPorId: async () => null,
        listarPublicadosPorAlumno: async () => [],
        listarResumenesPorAlumno: async () => [],
        obtenerVistaDetallePorId: async () => null,
      },
      repositorioSesionEntrenamiento: repoSesion,
      repositorioMedicion: repoMedicion,
      bloquearCuentasEnOrden: async () => {},
      bloquearAlumno: async () => {},
      bloquearEjerciciosEnOrden: async () => {},
      bloquearPlan: async () => {},
      bloquearSesionEntrenamiento: async () => {},
    };

    unidadDeTrabajo = {
      ejecutarEnTransaccion: async <T>(op: (contexto: ContextoTransaccional) => Promise<T>) =>
        op(ctx),
    };

    // Crear actores
    cuentaProfesor1 = Cuenta.crearProfesor({
      id: 'prof-1',
      nombre: 'Profesor Uno',
      correo: CorreoElectronico.crear('prof1@gym.local'),
    });
    cuentaProfesor2 = Cuenta.crearProfesor({
      id: 'prof-2',
      nombre: 'Profesor Dos',
      correo: CorreoElectronico.crear('prof2@gym.local'),
    });
    cuentaAlumno1 = Cuenta.crearAlumno({
      id: 'c-alum-1',
      nombre: 'Alumno Uno',
      correo: CorreoElectronico.crear('alumno1@gym.local'),
    });
    cuentaAlumno2 = Cuenta.crearAlumno({
      id: 'c-alum-2',
      nombre: 'Alumno Dos',
      correo: CorreoElectronico.crear('alumno2@gym.local'),
    });

    cuentas.set(cuentaProfesor1.id, cuentaProfesor1);
    cuentas.set(cuentaProfesor2.id, cuentaProfesor2);
    cuentas.set(cuentaAlumno1.id, cuentaAlumno1);
    cuentas.set(cuentaAlumno2.id, cuentaAlumno2);

    alumno1 = Alumno.crear({
      id: 'alum-1',
      cuentaId: cuentaAlumno1.id,
      profesorResponsableId: cuentaProfesor1.id,
    });
    alumno2 = Alumno.crear({
      id: 'alum-2',
      cuentaId: cuentaAlumno2.id,
      profesorResponsableId: cuentaProfesor2.id,
    });

    alumnos.set(alumno1.id, alumno1);
    alumnos.set(alumno2.id, alumno2);

    registrarMedicionUseCase = new RegistrarMedicionCorporalUseCase(
      unidadDeTrabajo,
      generadorId,
      reloj,
    );
    editarMedicionUseCase = new EditarMedicionCorporalUseCase(unidadDeTrabajo, reloj);
    eliminarMedicionUseCase = new EliminarMedicionCorporalUseCase(unidadDeTrabajo);
    listarMisMedicionesUseCase = new ListarMisMedicionesAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoMedicion,
    );
    listarMedicionesProfesorUseCase = new ListarMedicionesAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoMedicion,
    );
    consultarEvolucionAlumnoUseCase = new ConsultarEvolucionCargasAlumnoUseCase(
      repoCuenta,
      repoAlumno,
      repoEjercicio,
      repoSesion,
    );
    consultarEvolucionProfesorUseCase = new ConsultarEvolucionCargasAlumnoProfesorUseCase(
      repoCuenta,
      repoAlumno,
      repoEjercicio,
      repoSesion,
    );
    listarEjerciciosEvolucionUseCase = new ListarEjerciciosEvolucionUseCase(
      repoCuenta,
      repoAlumno,
      repoEjercicio,
      repoSesion,
    );
  });

  describe('HU-08: Registro de peso corporal', () => {
    it('CA-08.1: alumno activo registra peso positivo y fecha no futura sin exigir plan', async () => {
      const vista = await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-31',
        pesoKg: 75.5,
      });

      expect(vista.alumnoId).toBe('alum-1');
      expect(vista.fecha).toBe('2026-10-31');
      expect(vista.pesoKg).toBe(75.5);
      expect(vista.pesoTexto).toBe('75.50 kg');

      const guardada = await repoMedicion.buscarPorId(vista.id);
      expect(guardada).not.toBeNull();
      expect(guardada!.peso.valor).toBe(75.5);
    });

    it('CA-08.2: rechaza fecha futura y pesos inválidos (cero, negativo, > 2 decimales)', async () => {
      await expect(
        registrarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          fecha: '2026-11-01',
          pesoKg: 75.5,
        }),
      ).rejects.toThrow(ErrorDominioMedicion);

      await expect(
        registrarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          fecha: '2026-10-30',
          pesoKg: 0,
        }),
      ).rejects.toThrow(ErrorDominioMedicion);

      await expect(
        registrarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          fecha: '2026-10-30',
          pesoKg: -10,
        }),
      ).rejects.toThrow(ErrorDominioMedicion);

      await expect(
        registrarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          fecha: '2026-10-30',
          pesoKg: 75.125,
        }),
      ).rejects.toThrow(ErrorDominioMedicion);
    });

    it('CA-08.3: ante intento duplicado para la misma fecha, rechaza con MEDICION_DUPLICADA ofreciendo editar la existente', async () => {
      await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-25',
        pesoKg: 76.0,
      });

      await expect(
        registrarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          fecha: '2026-10-25',
          pesoKg: 76.2,
        }),
      ).rejects.toThrow(
        expect.objectContaining({
          codigo: 'MEDICION_DUPLICADA',
          message: expect.stringMatching(/Podés editar la medición existente/),
        }),
      );
    });

    it('CA-08.4: permite al alumno corregir peso o fecha válidos, y rechaza colisión de fechas', async () => {
      const med1 = await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-20',
        pesoKg: 76.0,
      });

      await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-21',
        pesoKg: 75.8,
      });

      // Modificación exitosa de peso
      const editada = await editarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        medicionId: med1.id,
        fecha: '2026-10-20',
        pesoKg: 75.9,
      });
      expect(editada.pesoKg).toBe(75.9);

      // Intento de mover a la fecha 2026-10-21 que ya está ocupada
      await expect(
        editarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          medicionId: med1.id,
          fecha: '2026-10-21',
          pesoKg: 75.9,
        }),
      ).rejects.toThrow(
        expect.objectContaining({
          codigo: 'MEDICION_DUPLICADA',
        }),
      );
    });

    it('CA-08.4: permite eliminar medición propia y rechaza eliminar medición ajena', async () => {
      const med = await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-22',
        pesoKg: 75.0,
      });

      // Alumno 2 intenta eliminar medición de Alumno 1
      await expect(
        eliminarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno2.id,
          medicionId: med.id,
        }),
      ).rejects.toThrow(
        expect.objectContaining({
          codigo: 'PERMISO_DENEGADO',
        }),
      );

      // Alumno 1 elimina su propia medición
      await eliminarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        medicionId: med.id,
      });

      const buscada = await repoMedicion.buscarPorId(med.id);
      expect(buscada).toBeNull();
    });

    it('CA-08.5: profesor responsable consulta mediciones de su alumno, pero no puede modificarlas; profesor ajeno denegado', async () => {
      await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-18',
        pesoKg: 77.0,
      });

      // Profesor 1 es responsable de Alumno 1 -> puede consultar
      const listaProfe1 = await listarMedicionesProfesorUseCase.ejecutar({
        profesorAutenticadoId: cuentaProfesor1.id,
        alumnoId: alumno1.id,
      });
      expect(listaProfe1).toHaveLength(1);
      expect(listaProfe1[0].pesoKg).toBe(77.0);

      // Profesor 2 NO es responsable de Alumno 1 -> denegado
      await expect(
        listarMedicionesProfesorUseCase.ejecutar({
          profesorAutenticadoId: cuentaProfesor2.id,
          alumnoId: alumno1.id,
        }),
      ).rejects.toThrow(ErrorDominioIdentidad);

      // Profesor intenta editar mediciones -> use case no lo permite (rol ALUMNO exigido)
      await expect(
        editarMedicionUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaProfesor1.id,
          medicionId: listaProfe1[0].id,
          fecha: '2026-10-18',
          pesoKg: 76.5,
        }),
      ).rejects.toThrow(ErrorDominioIdentidad);
    });
  });

  describe('HU-09: Evolución de peso y cargas', () => {
    it('CA-09.2: lista mediciones corporales por período en fechas ascendentes y rechaza inicio > fin', async () => {
      await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-10',
        pesoKg: 78.0,
      });
      await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-25',
        pesoKg: 76.5,
      });
      await registrarMedicionUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        fecha: '2026-10-15',
        pesoKg: 77.2,
      });

      const lista = await listarMisMedicionesUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        inicio: '2026-10-12',
        fin: '2026-10-31',
      });

      expect(lista).toHaveLength(2);
      expect(lista[0].fecha).toBe('2026-10-15');
      expect(lista[1].fecha).toBe('2026-10-25');

      await expect(
        listarMisMedicionesUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          inicio: '2026-10-30',
          fin: '2026-10-10',
        }),
      ).rejects.toThrow(
        expect.objectContaining({
          codigo: 'FECHA_INVALIDA',
        }),
      );
    });

    it('CA-09.3 / CA-09.5: alumno y profesor responsable consultan evolución de cargas para un ejercicio', async () => {
      const ejBanca = Ejercicio.crear({
        id: 'ej-banca-99',
        nombre: 'Press de Banca',
        grupoMuscular: 'Pecho',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: null,
        enlaceVideo: null,
      });
      ejercicios.set(ejBanca.id, ejBanca);

      const ficha = FichaEjercicio.reconstruir({
        nombre: ejBanca.nombre,
        grupoMuscular: ejBanca.grupoMuscular,
        modalidad: ejBanca.modalidad,
        admiteCarga: ejBanca.admiteCarga,
        convencionCarga: ejBanca.convencionCarga,
        indicaciones: null,
        video: null,
      });
      const presc = Prescripcion.crear({
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        cantidadSeries: 2,
        repeticionesPrescritas: 10,
        segundosPrescritos: null,
        descansoSegundos: 60,
        cargaKg: CargaKg.crear(20),
      });

      const series = [
        SerieRegistrada.reconstruir(
          {
            ordinal: 1,
            estado: EstadoSerie.REALIZADA,
            cumplioObjetivo: true,
            cargaUtilizada: CargaKg.crear(22.5),
            motivoOmision: null,
          },
          true,
        ),
        SerieRegistrada.reconstruir(
          {
            ordinal: 2,
            estado: EstadoSerie.REALIZADA,
            cumplioObjetivo: false,
            cargaUtilizada: CargaKg.crear(25),
            motivoOmision: null,
          },
          true,
        ),
      ];
      const ejEnSesion = EjercicioEnSesion.reconstruir({
        id: 'ejs-99',
        ocurrenciaPlanId: 'oc-99',
        ejercicioId: ejBanca.id,
        orden: 1,
        fichaEjercicio: ficha,
        prescripcion: presc,
        series,
        percepcion: null,
      });

      const sesionFinalizada = SesionEntrenamiento.reconstruir({
        id: 'ses-fin-99',
        alumnoId: alumno1.id,
        planId: 'plan-1',
        versionPlan: 1,
        nombrePlan: 'Plan A',
        diaPlanId: 'dia-1',
        ordenDia: 1,
        nombreDia: 'Día 1',
        estado: EstadoSesion.FINALIZADA,
        revision: 2,
        ejercicios: [ejEnSesion],
        motivoCancelacion: null,
        iniciadaEn: new Date('2026-10-28T10:00:00-03:00'),
        actualizadaEn: new Date('2026-10-28T11:00:00-03:00'),
        cerradaEn: new Date('2026-10-28T11:00:00-03:00'),
      });
      sesionesFinalizadas.push(sesionFinalizada);

      // Alumno consulta evolución
      const resAlumno = await consultarEvolucionAlumnoUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        ejercicioId: ejBanca.id,
      });
      expect(resAlumno.aplicaEvolucion).toBe(true);
      expect(resAlumno.estado).toBe('UN_PUNTO');
      expect(resAlumno.puntos).toHaveLength(1);
      expect(resAlumno.puntos[0].cargaMaximaKg).toBe(25);

      // Profesor responsable consulta la evolución del alumno
      const resProfesor = await consultarEvolucionProfesorUseCase.ejecutar({
        profesorAutenticadoId: cuentaProfesor1.id,
        alumnoId: alumno1.id,
        ejercicioId: ejBanca.id,
      });
      expect(resProfesor.puntos).toHaveLength(1);
      expect(resProfesor.puntos[0].cargaMaximaKg).toBe(25);

      // Profesor ajeno intenta consultar evolución -> denegado
      await expect(
        consultarEvolucionProfesorUseCase.ejecutar({
          profesorAutenticadoId: cuentaProfesor2.id,
          alumnoId: alumno1.id,
          ejercicioId: ejBanca.id,
        }),
      ).rejects.toThrow(ErrorDominioIdentidad);
    });

    it('lista ejercicios disponibles para el selector unificando catálogo e historial', async () => {
      const ejCat = Ejercicio.crear({
        id: 'ej-sentadilla',
        nombre: 'Sentadillas',
        grupoMuscular: 'Piernas',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: null,
        enlaceVideo: null,
      });
      ejercicios.set(ejCat.id, ejCat);

      const lista = await listarEjerciciosEvolucionUseCase.ejecutarParaAlumno(cuentaAlumno1.id);
      expect(lista.some((e) => e.id === 'ej-sentadilla')).toBe(true);
    });

    it('permite seleccionar ejercicios desactivados que tengan historial del alumno y conserva sus resultados históricos', async () => {
      // Ejercicio histórico desactivado
      const ejDesactivado = Ejercicio.crear({
        id: 'ej-desactivado-hist',
        nombre: 'Dominadas Antiguas',
        grupoMuscular: 'Espalda',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: null,
        enlaceVideo: null,
      });
      ejDesactivado.desactivar();
      ejercicios.set(ejDesactivado.id, ejDesactivado);

      const ficha = FichaEjercicio.reconstruir({
        nombre: 'Dominadas Antiguas (Históricas)',
        grupoMuscular: 'Espalda',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: null,
        video: null,
      });
      const presc = Prescripcion.crear({
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        cantidadSeries: 1,
        repeticionesPrescritas: 8,
        segundosPrescritos: null,
        descansoSegundos: 60,
        cargaKg: CargaKg.crear(10),
      });
      const serie = SerieRegistrada.reconstruir(
        {
          ordinal: 1,
          estado: EstadoSerie.REALIZADA,
          cumplioObjetivo: true,
          cargaUtilizada: CargaKg.crear(15),
          motivoOmision: null,
        },
        true,
      );
      const ejEnSesion = EjercicioEnSesion.reconstruir({
        id: 'ejs-desact-1',
        ocurrenciaPlanId: 'oc-desact-1',
        ejercicioId: ejDesactivado.id,
        orden: 1,
        fichaEjercicio: ficha,
        prescripcion: presc,
        series: [serie],
        percepcion: null,
      });

      sesionesFinalizadas.push(
        SesionEntrenamiento.reconstruir({
          id: 'ses-fin-desact',
          alumnoId: alumno1.id,
          planId: 'plan-antiguo',
          versionPlan: 1,
          nombrePlan: 'Plan Antiguo',
          diaPlanId: 'dia-antiguo',
          ordenDia: 1,
          nombreDia: 'Día Antiguo',
          estado: EstadoSesion.FINALIZADA,
          revision: 2,
          ejercicios: [ejEnSesion],
          motivoCancelacion: null,
          iniciadaEn: new Date('2026-10-20T10:00:00-03:00'),
          actualizadaEn: new Date('2026-10-20T11:00:00-03:00'),
          cerradaEn: new Date('2026-10-20T11:00:00-03:00'),
        }),
      );

      // 1. Aparece en el listado de ejercicios para evolución
      const lista = await listarEjerciciosEvolucionUseCase.ejecutarParaAlumno(cuentaAlumno1.id);
      const encontrado = lista.find((e) => e.id === ejDesactivado.id);
      expect(encontrado).toBeDefined();
      expect(encontrado?.nombre).toBe('Dominadas Antiguas (Históricas)');

      // 2. Consulta de evolución devuelve los resultados históricos
      const resEvol = await consultarEvolucionAlumnoUseCase.ejecutar({
        cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
        ejercicioId: ejDesactivado.id,
      });
      expect(resEvol.estado).toBe('UN_PUNTO');
      expect(resEvol.puntos[0].cargaMaximaKg).toBe(15);
      expect(resEvol.nombreEjercicio).toBe('Dominadas Antiguas (Históricas)');
    });

    it('rechaza fechas inexistentes (como 2026-02-30) y rangos con inicio posterior a fin en mediciones y evolución', async () => {
      // Fecha inexistente en mediciones
      await expect(
        listarMisMedicionesUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          inicio: '2026-02-30',
        }),
      ).rejects.toThrow(ErrorDominioMedicion);

      // Desde > Hasta en mediciones
      await expect(
        listarMisMedicionesUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          inicio: '2026-06-10',
          fin: '2026-06-01',
        }),
      ).rejects.toThrow(ErrorDominioMedicion);

      // Fecha inexistente en evolución
      await expect(
        consultarEvolucionAlumnoUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          ejercicioId: 'ej-banca-1',
          fin: '2026-04-31',
        }),
      ).rejects.toThrow(ErrorDominioMedicion);

      // Desde > Hasta en evolución
      await expect(
        consultarEvolucionAlumnoUseCase.ejecutar({
          cuentaAlumnoAutenticadoId: cuentaAlumno1.id,
          ejercicioId: 'ej-banca-1',
          inicio: '2026-07-01',
          fin: '2026-06-30',
        }),
      ).rejects.toThrow(ErrorDominioMedicion);
    });
  });
});
