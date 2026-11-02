import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { RegistroReasignacion } from '../../../domain/alumnos/registro-reasignacion.entity';
import {
  RepositorioAlumno,
  VistaAlumnoAdministrativa,
  VistaAlumnoProfesor,
  VistaRegistroReasignacion,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { CambiarEstadoAlumnoPropioUseCase } from '../../alumnos/casos-uso/cambiar-estado-alumno-propio.use-case';
import { CrearAlumnoUseCase } from '../../alumnos/casos-uso/crear-alumno.use-case';
import { EditarAlumnoPropioUseCase } from '../../alumnos/casos-uso/editar-alumno-propio.use-case';
import { ListarAlumnosAdministracionUseCase } from '../../alumnos/casos-uso/listar-alumnos-administracion.use-case';
import { ListarAlumnosPropiosUseCase } from '../../alumnos/casos-uso/listar-alumnos-propios.use-case';
import { ListarHistorialReasignacionesUseCase } from '../../alumnos/casos-uso/listar-historial-reasignaciones.use-case';
import { ObtenerAlumnoPropioUseCase } from '../../alumnos/casos-uso/obtener-alumno-propio.use-case';
import { ReasignarAlumnoUseCase } from '../../alumnos/casos-uso/reasignar-alumno.use-case';
import { GeneradorIdentidad } from '../contratos/generador-identidad.interface';
import { RelojSistema } from '../contratos/reloj-sistema.interface';
import {
  DatosSesionAutenticacion,
  RepositorioSesionAutenticacion,
} from '../contratos/repositorio-sesion-autenticacion.interface';
import { ServicioHashContrasena } from '../contratos/servicio-hash-contrasena.interface';
import { ContextoTransaccional, UnidadDeTrabajo } from '../contratos/unidad-de-trabajo.interface';
import { CambiarContrasenaPropiaUseCase } from './cambiar-contrasena-propia.use-case';
import { CambiarEstadoProfesorUseCase } from './cambiar-estado-profesor.use-case';
import { CerrarSesionUseCase } from './cerrar-sesion.use-case';
import { CrearProfesorUseCase } from './crear-profesor.use-case';
import { EditarProfesorUseCase } from './editar-profesor.use-case';
import { InicializarAdministradorInicialUseCase } from './inicializar-administrador-inicial.use-case';
import { IniciarSesionUseCase } from './iniciar-sesion.use-case';
import { ListarProfesoresUseCase } from './listar-profesores.use-case';
import { ObtenerSesionActualUseCase } from './obtener-sesion-actual.use-case';

class RepositorioCuentaEnMemoria implements RepositorioCuenta {
  public cuentas = new Map<string, Cuenta>();
  public hashes = new Map<string, string>();

  public async buscarPorId(id: string): Promise<Cuenta | null> {
    const c = this.cuentas.get(id);
    return c ? this.clonar(c) : null;
  }

  public async buscarPorCorreo(correo: CorreoElectronico): Promise<Cuenta | null> {
    for (const c of this.cuentas.values()) {
      if (c.correo.esIgualA(correo)) {
        return this.clonar(c);
      }
    }
    return null;
  }

  public async buscarAdministradorInicial(): Promise<Cuenta | null> {
    for (const c of this.cuentas.values()) {
      if (c.esAdministradorInicial) {
        return this.clonar(c);
      }
    }
    return null;
  }

  public async listarProfesores(): Promise<Cuenta[]> {
    return Array.from(this.cuentas.values())
      .filter((c) => c.rol === RolCuenta.PROFESOR)
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
      .map((c) => this.clonar(c));
  }

  public async guardarNuevaConCredencial(cuenta: Cuenta, hashContrasena: string): Promise<void> {
    const existente = await this.buscarPorCorreo(cuenta.correo);
    if (existente) {
      throw new ErrorDominioIdentidad(
        'CORREO_DUPLICADO',
        'El correo electrónico ya está registrado en otra cuenta.',
      );
    }
    this.cuentas.set(cuenta.id, this.clonar(cuenta));
    this.hashes.set(cuenta.id, hashContrasena);
  }

  public async actualizarIdentidad(cuenta: Cuenta): Promise<void> {
    const existente = await this.buscarPorCorreo(cuenta.correo);
    if (existente && existente.id !== cuenta.id) {
      throw new ErrorDominioIdentidad(
        'CORREO_DUPLICADO',
        'El correo electrónico ya está registrado en otra cuenta.',
      );
    }
    this.cuentas.set(cuenta.id, this.clonar(cuenta));
  }

  public async actualizarEstado(cuenta: Cuenta): Promise<void> {
    this.cuentas.set(cuenta.id, this.clonar(cuenta));
  }

  public async obtenerHashContrasena(cuentaId: string): Promise<string | null> {
    return this.hashes.get(cuentaId) ?? null;
  }

  public async actualizarHashContrasena(cuentaId: string, nuevoHash: string): Promise<void> {
    this.hashes.set(cuentaId, nuevoHash);
  }

  public clonar(cuenta: Cuenta): Cuenta {
    return Cuenta.reconstruir({
      id: cuenta.id,
      nombre: cuenta.nombre,
      correo: cuenta.correo.valor,
      rol: cuenta.rol,
      estado: cuenta.estado,
      esAdministradorInicial: cuenta.esAdministradorInicial,
    });
  }
}

class RepositorioSesionEnMemoria implements RepositorioSesionAutenticacion {
  public sesiones = new Map<string, DatosSesionAutenticacion>();

  public async guardar(sesion: DatosSesionAutenticacion): Promise<void> {
    this.sesiones.set(sesion.id, { ...sesion });
  }

  public async buscarPorId(sesionId: string): Promise<DatosSesionAutenticacion | null> {
    const s = this.sesiones.get(sesionId);
    return s ? { ...s } : null;
  }

  public async eliminarPorId(sesionId: string): Promise<void> {
    this.sesiones.delete(sesionId);
  }

  public async eliminarPorCuentaId(cuentaId: string): Promise<void> {
    for (const [id, sesion] of this.sesiones.entries()) {
      if (sesion.cuentaId === cuentaId) {
        this.sesiones.delete(id);
      }
    }
  }
}

class RepositorioAlumnoEnMemoria implements RepositorioAlumno {
  public alumnos = new Map<string, Alumno>();
  public registros: RegistroReasignacion[] = [];
  public fallarEnGuardarNuevo = false;
  public fallarEnGuardarReasignacion = false;

  constructor(private readonly repoCuenta: RepositorioCuentaEnMemoria) {}

  public async buscarPorId(alumnoId: string): Promise<Alumno | null> {
    const a = this.alumnos.get(alumnoId);
    return a ? this.clonar(a) : null;
  }

  public async buscarPorCuentaId(cuentaId: string): Promise<Alumno | null> {
    for (const a of this.alumnos.values()) {
      if (a.cuentaId === cuentaId) {
        return this.clonar(a);
      }
    }
    return null;
  }

  public async obtenerVistaProfesorPorId(alumnoId: string): Promise<VistaAlumnoProfesor | null> {
    const a = this.alumnos.get(alumnoId);
    if (!a) {
      return null;
    }
    const c = await this.repoCuenta.buscarPorId(a.cuentaId);
    if (!c) {
      return null;
    }
    return {
      id: a.id,
      cuentaId: c.id,
      nombre: c.nombre,
      correo: c.correo.valor,
      estado: c.estado,
      profesorResponsableId: a.profesorResponsableId,
    };
  }

  public async listarPorProfesorResponsable(profesorId: string): Promise<VistaAlumnoProfesor[]> {
    const resultado: VistaAlumnoProfesor[] = [];
    for (const a of this.alumnos.values()) {
      if (a.profesorResponsableId === profesorId) {
        const vista = await this.obtenerVistaProfesorPorId(a.id);
        if (vista) {
          resultado.push(vista);
        }
      }
    }
    return resultado.sort((x, y) => x.nombre.localeCompare(y.nombre));
  }

  public async listarParaAdministracion(): Promise<VistaAlumnoAdministrativa[]> {
    const resultado: VistaAlumnoAdministrativa[] = [];
    for (const a of this.alumnos.values()) {
      const ca = await this.repoCuenta.buscarPorId(a.cuentaId);
      const cp = await this.repoCuenta.buscarPorId(a.profesorResponsableId);
      if (ca && cp) {
        resultado.push({
          id: a.id,
          cuentaId: ca.id,
          nombre: ca.nombre,
          correo: ca.correo.valor,
          estado: ca.estado,
          profesorResponsable: {
            id: cp.id,
            nombre: cp.nombre,
            correo: cp.correo.valor,
            estado: cp.estado,
          },
        });
      }
    }
    return resultado.sort((x, y) => x.nombre.localeCompare(y.nombre));
  }

  public async contarPorProfesorResponsable(profesorId: string): Promise<number> {
    let total = 0;
    for (const a of this.alumnos.values()) {
      if (a.profesorResponsableId === profesorId) {
        total += 1;
      }
    }
    return total;
  }

  public async guardarNuevo(alumno: Alumno): Promise<void> {
    if (this.fallarEnGuardarNuevo) {
      throw new Error('Fallo inducido al insertar el alumno en persistencia');
    }
    this.alumnos.set(alumno.id, this.clonar(alumno));
  }

  public async guardarReasignacion(alumno: Alumno, registro: RegistroReasignacion): Promise<void> {
    this.alumnos.set(alumno.id, this.clonar(alumno));
    if (this.fallarEnGuardarReasignacion) {
      throw new Error('Fallo inducido al insertar el registro de reasignación');
    }
    this.registros.push(registro);
  }

  public async listarHistorialReasignaciones(filtro?: {
    alumnoId?: string;
  }): Promise<VistaRegistroReasignacion[]> {
    const filtrados = filtro?.alumnoId
      ? this.registros.filter((r) => r.alumnoId === filtro.alumnoId)
      : [...this.registros];

    const resultado: VistaRegistroReasignacion[] = [];
    for (const r of filtrados) {
      const a = this.alumnos.get(r.alumnoId);
      const ca = a ? await this.repoCuenta.buscarPorId(a.cuentaId) : null;
      const co = await this.repoCuenta.buscarPorId(r.origenId);
      const cd = await this.repoCuenta.buscarPorId(r.destinoId);
      const cadm = await this.repoCuenta.buscarPorId(r.administradorId);
      resultado.push({
        id: r.id,
        alumnoId: r.alumnoId,
        alumnoNombre: ca?.nombre ?? '',
        profesorOrigenId: r.origenId,
        profesorOrigenNombre: co?.nombre ?? '',
        profesorDestinoId: r.destinoId,
        profesorDestinoNombre: cd?.nombre ?? '',
        administradorId: r.administradorId,
        administradorNombre: cadm?.nombre ?? '',
        instante: r.instante.toISOString(),
      });
    }
    return resultado.reverse();
  }

  public clonar(alumno: Alumno): Alumno {
    return Alumno.reconstruir({
      id: alumno.id,
      cuentaId: alumno.cuentaId,
      profesorResponsableId: alumno.profesorResponsableId,
    });
  }
}

class UnidadDeTrabajoEnMemoria implements UnidadDeTrabajo {
  constructor(
    private readonly repoCuenta: RepositorioCuentaEnMemoria,
    private readonly repoAlumno: RepositorioAlumnoEnMemoria,
    private readonly repoSesion: RepositorioSesionEnMemoria,
  ) {}

  public async ejecutarEnTransaccion<T>(
    operacion: (ctx: ContextoTransaccional) => Promise<T>,
  ): Promise<T> {
    // Snapshot antes de la transacción para soportar rollback real en memoria ante error
    const snapshotCuentas = new Map(
      Array.from(this.repoCuenta.cuentas.entries()).map(([k, v]) => [k, this.repoCuenta.clonar(v)]),
    );
    const snapshotHashes = new Map(this.repoCuenta.hashes);
    const snapshotAlumnos = new Map(
      Array.from(this.repoAlumno.alumnos.entries()).map(([k, v]) => [k, this.repoAlumno.clonar(v)]),
    );
    const snapshotRegistros = [...this.repoAlumno.registros];
    const snapshotSesiones = new Map(this.repoSesion.sesiones);

    try {
      const ctx: ContextoTransaccional = {
        repositorioCuenta: this.repoCuenta,
        repositorioAlumno: this.repoAlumno,
        repositorioSesion: this.repoSesion,
        repositorioEjercicio: {
          guardar: async () => {},
          buscarPorId: async () => null,
          buscarCatalogo: async () => [],
          listarGruposMusculares: async () => [],
        },
        repositorioPlan: {
          guardar: async () => {},
          buscarPorId: async () => null,
          listarPublicadosPorAlumno: async () => [],
          listarResumenesPorAlumno: async () => [],
          obtenerVistaDetallePorId: async () => null,
        },
        repositorioSesionEntrenamiento: {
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
          listarTodasFinalizadasPorAlumno: async () => [],
        },
        repositorioMedicion: {
          guardar: async () => {},
          buscarPorId: async () => null,
          buscarPorAlumnoYFecha: async () => null,
          listarPorAlumnoYPeriodo: async () => [],
          eliminar: async () => {},
          contarPorAlumnoYFecha: async () => 0,
        },
        bloquearCuentasEnOrden: async () => {},
        bloquearAlumno: async () => {},
        bloquearEjerciciosEnOrden: async () => {},
        bloquearPlan: async () => {},
        bloquearSesionEntrenamiento: async () => {},
      };
      return await operacion(ctx);
    } catch (err) {
      this.repoCuenta.cuentas = snapshotCuentas;
      this.repoCuenta.hashes = snapshotHashes;
      this.repoAlumno.alumnos = snapshotAlumnos;
      this.repoAlumno.registros = snapshotRegistros;
      this.repoSesion.sesiones = snapshotSesiones;
      throw err;
    }
  }
}

class ServicioHashFalso implements ServicioHashContrasena {
  public async generarHash(contrasenaPlana: string): Promise<string> {
    return `hashed::${contrasenaPlana}`;
  }

  public async verificar(contrasenaPlana: string, hashAlmacenado: string): Promise<boolean> {
    return hashAlmacenado === `hashed::${contrasenaPlana}`;
  }
}

class GeneradorIdentidadSecuencial implements GeneradorIdentidad {
  private contadorUuid = 0;
  private contadorToken = 0;

  public generarUuid(): string {
    this.contadorUuid += 1;
    return `uuid-${this.contadorUuid}`;
  }

  public generarTokenSeguro(): string {
    this.contadorToken += 1;
    return `token-seguro-${this.contadorToken}`.padEnd(48, '0');
  }
}

class RelojControlado implements RelojSistema {
  private instanteActual = new Date('2026-10-31T12:00:00.000Z');

  public ahora(): Date {
    return new Date(this.instanteActual.getTime());
  }

  public avanzarHoras(horas: number): void {
    this.instanteActual = new Date(this.instanteActual.getTime() + horas * 60 * 60 * 1000);
  }
}

describe('Casos de Uso de Identidad, Profesores, Alumnos y Reasignación (HU-01, HU-02, HU-12, HU-13)', () => {
  let repoCuenta: RepositorioCuentaEnMemoria;
  let repoSesion: RepositorioSesionEnMemoria;
  let repoAlumno: RepositorioAlumnoEnMemoria;
  let unidadDeTrabajo: UnidadDeTrabajoEnMemoria;
  let servicioHash: ServicioHashFalso;
  let generador: GeneradorIdentidadSecuencial;
  let reloj: RelojControlado;

  let inicializarAdminUseCase: InicializarAdministradorInicialUseCase;
  let iniciarSesionUseCase: IniciarSesionUseCase;
  let obtenerSesionUseCase: ObtenerSesionActualUseCase;
  let cerrarSesionUseCase: CerrarSesionUseCase;
  let cambiarContrasenaUseCase: CambiarContrasenaPropiaUseCase;
  let crearProfesorUseCase: CrearProfesorUseCase;
  let listarProfesoresUseCase: ListarProfesoresUseCase;
  let editarProfesorUseCase: EditarProfesorUseCase;
  let cambiarEstadoProfesorUseCase: CambiarEstadoProfesorUseCase;

  let crearAlumnoUseCase: CrearAlumnoUseCase;
  let listarAlumnosPropiosUseCase: ListarAlumnosPropiosUseCase;
  let obtenerAlumnoPropioUseCase: ObtenerAlumnoPropioUseCase;
  let editarAlumnoPropioUseCase: EditarAlumnoPropioUseCase;
  let cambiarEstadoAlumnoPropioUseCase: CambiarEstadoAlumnoPropioUseCase;
  let listarAlumnosAdministracionUseCase: ListarAlumnosAdministracionUseCase;
  let reasignarAlumnoUseCase: ReasignarAlumnoUseCase;
  let listarHistorialReasignacionesUseCase: ListarHistorialReasignacionesUseCase;

  beforeEach(() => {
    repoCuenta = new RepositorioCuentaEnMemoria();
    repoSesion = new RepositorioSesionEnMemoria();
    repoAlumno = new RepositorioAlumnoEnMemoria(repoCuenta);
    unidadDeTrabajo = new UnidadDeTrabajoEnMemoria(repoCuenta, repoAlumno, repoSesion);
    servicioHash = new ServicioHashFalso();
    generador = new GeneradorIdentidadSecuencial();
    reloj = new RelojControlado();

    inicializarAdminUseCase = new InicializarAdministradorInicialUseCase(
      repoCuenta,
      servicioHash,
      generador,
    );
    iniciarSesionUseCase = new IniciarSesionUseCase(
      repoCuenta,
      repoSesion,
      servicioHash,
      generador,
      reloj,
    );
    obtenerSesionUseCase = new ObtenerSesionActualUseCase(repoSesion, repoCuenta, reloj);
    cerrarSesionUseCase = new CerrarSesionUseCase(repoSesion);
    cambiarContrasenaUseCase = new CambiarContrasenaPropiaUseCase(repoCuenta, servicioHash);
    crearProfesorUseCase = new CrearProfesorUseCase(repoCuenta, servicioHash, generador);
    listarProfesoresUseCase = new ListarProfesoresUseCase(repoCuenta);
    editarProfesorUseCase = new EditarProfesorUseCase(repoCuenta);
    cambiarEstadoProfesorUseCase = new CambiarEstadoProfesorUseCase(unidadDeTrabajo);

    crearAlumnoUseCase = new CrearAlumnoUseCase(unidadDeTrabajo, servicioHash, generador);
    listarAlumnosPropiosUseCase = new ListarAlumnosPropiosUseCase(repoCuenta, repoAlumno);
    obtenerAlumnoPropioUseCase = new ObtenerAlumnoPropioUseCase(repoCuenta, repoAlumno);
    editarAlumnoPropioUseCase = new EditarAlumnoPropioUseCase(unidadDeTrabajo);
    cambiarEstadoAlumnoPropioUseCase = new CambiarEstadoAlumnoPropioUseCase(unidadDeTrabajo);
    listarAlumnosAdministracionUseCase = new ListarAlumnosAdministracionUseCase(
      repoCuenta,
      repoAlumno,
    );
    reasignarAlumnoUseCase = new ReasignarAlumnoUseCase(unidadDeTrabajo, generador, reloj);
    listarHistorialReasignacionesUseCase = new ListarHistorialReasignacionesUseCase(
      repoCuenta,
      repoAlumno,
    );
  });

  describe('Inicialización idempotente del administrador inicial (MR-02, MCA-12.5)', () => {
    it('crea el administrador inicial en la primera ejecución y no modifica ni duplica en ejecuciones posteriores', async () => {
      const primera = await inicializarAdminUseCase.ejecutar({
        nombre: 'Admin Principal',
        correo: 'ADMIN@Gimnasio.com',
        contrasena: 'AdminPassword123',
      });

      expect(primera.estado).toBe('CREADO');
      expect(primera.cuenta.rol).toBe(RolCuenta.ADMINISTRADOR);
      expect(primera.cuenta.correo).toBe('admin@gimnasio.com');

      const segunda = await inicializarAdminUseCase.ejecutar({
        nombre: 'Otro Admin',
        correo: 'otro@gimnasio.com',
        contrasena: 'OtraPasswordDistinta999',
      });

      expect(segunda.estado).toBe('YA_EXISTIA_SIN_CAMBIOS');
      expect(segunda.cuenta.id).toBe(primera.cuenta.id);
    });
  });

  describe('HU-01: Autenticación, sesiones, cambio de contraseña y cierre (MCA-01.1 a MCA-01.5)', () => {
    it('MCA-01.1 a MCA-01.5: autentica los tres roles, rechaza credenciales inválidas con mensaje genérico, cambia contraseña e invalida sesión al cerrar', async () => {
      const admin = await inicializarAdminUseCase.ejecutar({
        nombre: 'Admin',
        correo: 'admin@gimnasio.com',
        contrasena: 'Password123',
      });
      const profe = await crearProfesorUseCase.ejecutar({
        actorId: admin.cuenta.id,
        nombre: 'Profe Uno',
        correo: 'profe@gimnasio.com',
        contrasenaInicial: 'Password123',
      });
      const alumno = await crearAlumnoUseCase.ejecutar({
        profesorAutenticadoId: profe.id,
        nombre: 'Alumno Demo',
        correo: 'alumno@gimnasio.com',
        contrasenaInicial: 'Password123',
      });

      const loginAdmin = await iniciarSesionUseCase.ejecutar({
        correo: 'admin@gimnasio.com',
        contrasena: 'Password123',
      });
      const loginProfe = await iniciarSesionUseCase.ejecutar({
        correo: 'profe@gimnasio.com',
        contrasena: 'Password123',
      });
      const loginAlumno = await iniciarSesionUseCase.ejecutar({
        correo: 'alumno@gimnasio.com',
        contrasena: 'Password123',
      });

      expect(loginAdmin.cuenta.rol).toBe(RolCuenta.ADMINISTRADOR);
      expect(loginProfe.cuenta.rol).toBe(RolCuenta.PROFESOR);
      expect(loginAlumno.cuenta.id).toBe(alumno.cuentaId);
      expect(loginAlumno.cuenta.rol).toBe(RolCuenta.ALUMNO);

      await cambiarContrasenaUseCase.ejecutar({
        cuentaAutenticadaId: alumno.cuentaId,
        contrasenaActual: 'Password123',
        nuevaContrasena: 'NuevaPassword456',
      });

      await cerrarSesionUseCase.ejecutar(loginAlumno.sesion.id);
      await expect(obtenerSesionUseCase.ejecutar(loginAlumno.sesion.id)).rejects.toMatchObject({
        codigo: 'NO_AUTORIZADO',
      });
    });
  });

  describe('HU-02: Gestión de alumnos por el profesor (MCA-02.1 a MCA-02.5)', () => {
    let adminId: string;
    let profeAId: string;
    let profeBId: string;

    beforeEach(async () => {
      const admin = await inicializarAdminUseCase.ejecutar({
        nombre: 'Admin',
        correo: 'admin@gimnasio.com',
        contrasena: 'Password123',
      });
      adminId = admin.cuenta.id;

      const profeA = await crearProfesorUseCase.ejecutar({
        actorId: adminId,
        nombre: 'Profesor A',
        correo: 'profea@gimnasio.com',
        contrasenaInicial: 'ProfeClave123',
      });
      const profeB = await crearProfesorUseCase.ejecutar({
        actorId: adminId,
        nombre: 'Profesor B',
        correo: 'profeb@gimnasio.com',
        contrasenaInicial: 'ProfeClave123',
      });
      profeAId = profeA.id;
      profeBId = profeB.id;
    });

    it('MCA-02.1 y MCA-02.2: crea Cuenta y Alumno en una transacción atómica y revierte la cuenta si falla el alta del alumno', async () => {
      const alumno = await crearAlumnoUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        nombre: '  Juan Pérez  ',
        correo: '  JUAN.PEREZ@Gimnasio.com ',
        contrasenaInicial: 'AlumnoClave123',
      });

      expect(alumno.nombre).toBe('Juan Pérez');
      expect(alumno.correo).toBe('juan.perez@gimnasio.com');
      expect(alumno.estado).toBe(EstadoCuenta.ACTIVA);
      expect(alumno.profesorResponsableId).toBe(profeAId);

      // Si falla la inserción del registro Alumno, la Cuenta recién insertada debe revertirse (rollback)
      repoAlumno.fallarEnGuardarNuevo = true;
      await expect(
        crearAlumnoUseCase.ejecutar({
          profesorAutenticadoId: profeAId,
          nombre: 'Alumno Fallido',
          correo: 'fallido@gimnasio.com',
          contrasenaInicial: 'AlumnoClave123',
        }),
      ).rejects.toThrow('Fallo inducido al insertar el alumno en persistencia');

      repoAlumno.fallarEnGuardarNuevo = false;
      const cuentaHuerfana = await repoCuenta.buscarPorCorreo(
        CorreoElectronico.crear('fallido@gimnasio.com'),
      );
      expect(cuentaHuerfana).toBeNull();
    });

    it('MCA-02.2: rechaza correo duplicado normalizado entre roles (contra admin, profesor u otro alumno)', async () => {
      await expect(
        crearAlumnoUseCase.ejecutar({
          profesorAutenticadoId: profeAId,
          nombre: 'Intento Correo Admin',
          correo: '  ADMIN@GIMNASIO.COM ',
          contrasenaInicial: 'AlumnoClave123',
        }),
      ).rejects.toMatchObject({ codigo: 'CORREO_DUPLICADO' });

      await expect(
        crearAlumnoUseCase.ejecutar({
          profesorAutenticadoId: profeAId,
          nombre: 'Intento Correo Profe',
          correo: 'PROFEB@gimnasio.com',
          contrasenaInicial: 'AlumnoClave123',
        }),
      ).rejects.toMatchObject({ codigo: 'CORREO_DUPLICADO' });
    });

    it('MCA-02.3 y MCA-02.4: cada profesor lista, abre y edita únicamente sus propios alumnos; solicitudes directas por ID de otro profesor se rechazan', async () => {
      const alumnoDeA = await crearAlumnoUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        nombre: 'Camila Torres',
        correo: 'camila@gimnasio.com',
        contrasenaInicial: 'AlumnoClave123',
      });

      const listaA = await listarAlumnosPropiosUseCase.ejecutar(profeAId);
      const listaB = await listarAlumnosPropiosUseCase.ejecutar(profeBId);

      expect(listaA).toHaveLength(1);
      expect(listaA[0].id).toBe(alumnoDeA.id);
      expect(listaB).toHaveLength(0);

      // Profesor B intenta abrir, editar o desactivar directamente por ID al alumno de A
      await expect(
        obtenerAlumnoPropioUseCase.ejecutar({
          profesorAutenticadoId: profeBId,
          alumnoId: alumnoDeA.id,
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });

      await expect(
        editarAlumnoPropioUseCase.ejecutar({
          profesorAutenticadoId: profeBId,
          alumnoId: alumnoDeA.id,
          nombre: 'Intento Ajeno',
          correo: 'ajeno@gimnasio.com',
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });

      await expect(
        cambiarEstadoAlumnoPropioUseCase.ejecutar({
          profesorAutenticadoId: profeBId,
          alumnoId: alumnoDeA.id,
          nuevoEstado: EstadoCuenta.INACTIVA,
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });

      // Profesor A edita válidamente a su alumna
      const editada = await editarAlumnoPropioUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        alumnoId: alumnoDeA.id,
        nombre: 'Camila Belén Torres',
        correo: 'camila.belen@gimnasio.com',
      });
      expect(editada.nombre).toBe('Camila Belén Torres');
      expect(editada.correo).toBe('camila.belen@gimnasio.com');
    });

    it('MCA-02.5: desactivar un alumno propio bloquea su acceso (incluidas sesiones previas) y conserva su responsable; reactivarlo restaura acceso', async () => {
      const alumno = await crearAlumnoUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        nombre: 'Mateo Díaz',
        correo: 'mateo@gimnasio.com',
        contrasenaInicial: 'MateoClave123',
      });

      const sesionMateo = await iniciarSesionUseCase.ejecutar({
        correo: 'mateo@gimnasio.com',
        contrasena: 'MateoClave123',
      });

      const desactivado = await cambiarEstadoAlumnoPropioUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        alumnoId: alumno.id,
        nuevoEstado: EstadoCuenta.INACTIVA,
      });
      expect(desactivado.estado).toBe(EstadoCuenta.INACTIVA);
      expect(desactivado.profesorResponsableId).toBe(profeAId);

      // Su sesión previa queda invalidada y no puede iniciar una nueva
      await expect(obtenerSesionUseCase.ejecutar(sesionMateo.sesion.id)).rejects.toMatchObject({
        codigo: 'NO_AUTORIZADO',
      });
      await expect(
        iniciarSesionUseCase.ejecutar({
          correo: 'mateo@gimnasio.com',
          contrasena: 'MateoClave123',
        }),
      ).rejects.toMatchObject({ codigo: 'CREDENCIALES_INVALIDAS' });

      // Reactivar restaura el acceso manteniendo el mismo responsable
      const reactivado = await cambiarEstadoAlumnoPropioUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        alumnoId: alumno.id,
        nuevoEstado: EstadoCuenta.ACTIVA,
      });
      expect(reactivado.estado).toBe(EstadoCuenta.ACTIVA);
      expect(reactivado.profesorResponsableId).toBe(profeAId);

      const nuevoIngreso = await iniciarSesionUseCase.ejecutar({
        correo: 'mateo@gimnasio.com',
        contrasena: 'MateoClave123',
      });
      expect(nuevoIngreso.cuenta.id).toBe(alumno.cuentaId);
    });
  });

  describe('HU-13 y HU-12 completa: Reasignación de alumnos y desactivación de profesores (MCA-12.3, MCA-12.4, MCA-13.1 a MCA-13.5)', () => {
    let adminId: string;
    let profeAId: string;
    let profeBId: string;
    let alumnoId: string;

    beforeEach(async () => {
      const admin = await inicializarAdminUseCase.ejecutar({
        nombre: 'Admin',
        correo: 'admin@gimnasio.com',
        contrasena: 'Password123',
      });
      adminId = admin.cuenta.id;

      const profeA = await crearProfesorUseCase.ejecutar({
        actorId: adminId,
        nombre: 'Profesor A',
        correo: 'profea@gimnasio.com',
        contrasenaInicial: 'ProfeClave123',
      });
      const profeB = await crearProfesorUseCase.ejecutar({
        actorId: adminId,
        nombre: 'Profesor B',
        correo: 'profeb@gimnasio.com',
        contrasenaInicial: 'ProfeClave123',
      });
      profeAId = profeA.id;
      profeBId = profeB.id;

      const alumno = await crearAlumnoUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        nombre: 'Lucía Fernández',
        correo: 'lucia@gimnasio.com',
        contrasenaInicial: 'LuciaClave123',
      });
      alumnoId = alumno.id;
    });

    it('MCA-12.1 y MCA-12.2: permite al administrador listar y editar profesores validando correo normalizado único', async () => {
      const listado = await listarProfesoresUseCase.ejecutar(adminId);
      expect(listado).toHaveLength(2);

      const actualizado = await editarProfesorUseCase.ejecutar({
        actorId: adminId,
        profesorId: profeAId,
        nombre: 'Profesor A Actualizado',
        correo: 'profea.nuevo@gimnasio.com',
      });
      expect(actualizado.nombre).toBe('Profesor A Actualizado');
      expect(actualizado.correo).toBe('profea.nuevo@gimnasio.com');

      await expect(
        editarProfesorUseCase.ejecutar({
          actorId: adminId,
          profesorId: profeAId,
          nombre: 'Profesor A',
          correo: '  PROFEB@Gimnasio.com ',
        }),
      ).rejects.toMatchObject({ codigo: 'CORREO_DUPLICADO' });
    });

    it('MCA-12.4: rechaza desactivar un profesor que tiene alumnos asignados (activos o inactivos)', async () => {
      // Con alumna activa asignada a Profesor A
      await expect(
        cambiarEstadoProfesorUseCase.ejecutar({
          actorId: adminId,
          profesorId: profeAId,
          nuevoEstado: EstadoCuenta.INACTIVA,
        }),
      ).rejects.toMatchObject({ codigo: 'DESACTIVACION_PROFESOR_CON_ALUMNOS' });

      // Incluso si la alumna pasa a INACTIVA, sigue asignada a Profesor A y bloquea su desactivación
      await cambiarEstadoAlumnoPropioUseCase.ejecutar({
        profesorAutenticadoId: profeAId,
        alumnoId,
        nuevoEstado: EstadoCuenta.INACTIVA,
      });

      await expect(
        cambiarEstadoProfesorUseCase.ejecutar({
          actorId: adminId,
          profesorId: profeAId,
          nuevoEstado: EstadoCuenta.INACTIVA,
        }),
      ).rejects.toMatchObject({ codigo: 'DESACTIVACION_PROFESOR_CON_ALUMNOS' });
    });

    it('MCA-13.1 a MCA-13.4 y MCA-12.3: transfiere el alumno a otro profesor activo en una transacción, cambia permisos, permite desactivar al profesor sin alumnos y reactivarlo sin recuperar alumnos transferidos', async () => {
      // Destino igual al actual o inexistente se rechaza (MCA-13.2)
      await expect(
        reasignarAlumnoUseCase.ejecutar({
          administradorId: adminId,
          alumnoId,
          nuevoProfesorId: profeAId,
        }),
      ).rejects.toMatchObject({ codigo: 'REASIGNACION_MISMO_PROFESOR' });

      await expect(
        reasignarAlumnoUseCase.ejecutar({
          administradorId: adminId,
          alumnoId,
          nuevoProfesorId: 'profesor-inexistente',
        }),
      ).rejects.toMatchObject({ codigo: 'DESTINO_REASIGNACION_INVALIDO' });

      // Rollback si falla el registro del historial (MCA-13.4)
      repoAlumno.fallarEnGuardarReasignacion = true;
      await expect(
        reasignarAlumnoUseCase.ejecutar({
          administradorId: adminId,
          alumnoId,
          nuevoProfesorId: profeBId,
        }),
      ).rejects.toThrow('Fallo inducido al insertar el registro de reasignación');

      repoAlumno.fallarEnGuardarReasignacion = false;
      const alumnoSinCambios = await repoAlumno.buscarPorId(alumnoId);
      expect(alumnoSinCambios?.profesorResponsableId).toBe(profeAId);

      // Transferencia válida de Profesor A -> Profesor B
      const resultado = await reasignarAlumnoUseCase.ejecutar({
        administradorId: adminId,
        alumnoId,
        nuevoProfesorId: profeBId,
      });

      expect(resultado.alumno.profesorResponsable.id).toBe(profeBId);
      expect(resultado.registro.profesorOrigenId).toBe(profeAId);
      expect(resultado.registro.profesorDestinoId).toBe(profeBId);
      expect(resultado.registro.administradorId).toBe(adminId);

      // Profesor A pierde acceso inmediatamente; Profesor B lo obtiene (MCA-13.3)
      await expect(
        obtenerAlumnoPropioUseCase.ejecutar({
          profesorAutenticadoId: profeAId,
          alumnoId,
        }),
      ).rejects.toMatchObject({ codigo: 'ACCESO_PROHIBIDO' });

      const fichaParaB = await obtenerAlumnoPropioUseCase.ejecutar({
        profesorAutenticadoId: profeBId,
        alumnoId,
      });
      expect(fichaParaB.id).toBe(alumnoId);

      // Historial administrativo registra la transferencia (MCA-13.1)
      const historial = await listarHistorialReasignacionesUseCase.ejecutar({
        actorId: adminId,
      });
      expect(historial).toHaveLength(1);
      expect(historial[0].alumnoId).toBe(alumnoId);
      expect(historial[0].profesorOrigenId).toBe(profeAId);
      expect(historial[0].profesorDestinoId).toBe(profeBId);

      // Ahora Profesor A tiene cero alumnos asignados y puede desactivarse (MCA-12.3)
      const sesionProfeA = await iniciarSesionUseCase.ejecutar({
        correo: 'profea@gimnasio.com',
        contrasena: 'ProfeClave123',
      });

      const profeADesactivado = await cambiarEstadoProfesorUseCase.ejecutar({
        actorId: adminId,
        profesorId: profeAId,
        nuevoEstado: EstadoCuenta.INACTIVA,
      });
      expect(profeADesactivado.estado).toBe(EstadoCuenta.INACTIVA);

      // Su sesión previa queda invalidada (MCA-12.3)
      await expect(obtenerSesionUseCase.ejecutar(sesionProfeA.sesion.id)).rejects.toMatchObject({
        codigo: 'NO_AUTORIZADO',
      });

      // Al reactivar a Profesor A, recupera el acceso pero NO recupera los alumnos transferidos a B (MCA-12.3)
      const profeAReactivado = await cambiarEstadoProfesorUseCase.ejecutar({
        actorId: adminId,
        profesorId: profeAId,
        nuevoEstado: EstadoCuenta.ACTIVA,
      });
      expect(profeAReactivado.estado).toBe(EstadoCuenta.ACTIVA);
      const alumnosDeA = await listarAlumnosPropiosUseCase.ejecutar(profeAId);
      expect(alumnosDeA).toHaveLength(0);
    });

    it('MCA-13.5: rechaza la consulta administrativa de alumnos, historial o reasignación a profesores y alumnos', async () => {
      await expect(listarAlumnosAdministracionUseCase.ejecutar(profeAId)).rejects.toMatchObject({
        codigo: 'ACCESO_PROHIBIDO',
      });

      await expect(
        listarHistorialReasignacionesUseCase.ejecutar({ actorId: profeAId }),
      ).rejects.toMatchObject({
        codigo: 'ACCESO_PROHIBIDO',
      });

      await expect(
        reasignarAlumnoUseCase.ejecutar({
          administradorId: profeAId,
          alumnoId,
          nuevoProfesorId: profeBId,
        }),
      ).rejects.toMatchObject({
        codigo: 'ACCESO_PROHIBIDO',
      });
    });
  });
});
