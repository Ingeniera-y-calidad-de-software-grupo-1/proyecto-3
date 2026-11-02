import { CorreoElectronico } from './correo-electronico.vo';
import { ErrorDominioIdentidad } from './errores-identidad';
import { EstadoCuenta } from './estado-cuenta.enum';
import { RolCuenta } from './rol-cuenta.enum';

export interface ReconstruirCuentaProps {
  id: string;
  nombre: string;
  correo: string;
  rol: RolCuenta;
  estado: EstadoCuenta;
  esAdministradorInicial: boolean;
}

/**
 * Agregado raíz Cuenta según RN-01, RN-02 y DOC-03-DOM §4 / §4.3.
 *
 * Reglas locales:
 * - Nombre de 1 a 100 caracteres tras recortar espacios.
 * - Correo electrónico validado y normalizado a minúsculas.
 * - Rol fijo desde la creación (ADMINISTRADOR, PROFESOR, ALUMNO); no cambia.
 * - El hash de contraseña se gestiona por el servicio de credenciales y no se expone en el agregado.
 * - La cuenta administradora inicial está protegida: no se desactiva ni se elimina.
 */
export class Cuenta {
  private static readonly MIN_LONGITUD_NOMBRE = 1;
  private static readonly MAX_LONGITUD_NOMBRE = 100;

  private readonly idInterno: string;
  private nombreInterno: string;
  private correoInterno: CorreoElectronico;
  private readonly rolInterno: RolCuenta;
  private estadoInterno: EstadoCuenta;
  private readonly esAdministradorInicialInterno: boolean;

  private constructor(props: {
    id: string;
    nombre: string;
    correo: CorreoElectronico;
    rol: RolCuenta;
    estado: EstadoCuenta;
    esAdministradorInicial: boolean;
  }) {
    this.idInterno = props.id;
    this.nombreInterno = props.nombre;
    this.correoInterno = props.correo;
    this.rolInterno = props.rol;
    this.estadoInterno = props.estado;
    this.esAdministradorInicialInterno = props.esAdministradorInicial;
  }

  public static validarYRecortarNombre(nombreCrudo: string): string {
    if (typeof nombreCrudo !== 'string') {
      throw new ErrorDominioIdentidad(
        'NOMBRE_CUENTA_INVALIDO',
        'El nombre debe tener entre 1 y 100 caracteres.',
      );
    }

    const recortado = nombreCrudo.trim();
    if (
      recortado.length < Cuenta.MIN_LONGITUD_NOMBRE ||
      recortado.length > Cuenta.MAX_LONGITUD_NOMBRE
    ) {
      throw new ErrorDominioIdentidad(
        'NOMBRE_CUENTA_INVALIDO',
        'El nombre debe tener entre 1 y 100 caracteres tras recortar espacios.',
      );
    }

    return recortado;
  }

  private static validarRol(rol: RolCuenta): void {
    const rolesValidos = Object.values(RolCuenta);
    if (!rolesValidos.includes(rol)) {
      throw new ErrorDominioIdentidad('ROL_CUENTA_INVALIDO', 'El rol de la cuenta no es válido.');
    }
  }

  /**
   * Crea la cuenta administradora inicial protegida (RN-02, CA-12.5).
   */
  public static crearAdministradorInicial(params: {
    id: string;
    nombre: string;
    correo: CorreoElectronico;
  }): Cuenta {
    const nombreValido = Cuenta.validarYRecortarNombre(params.nombre);

    return new Cuenta({
      id: params.id,
      nombre: nombreValido,
      correo: params.correo,
      rol: RolCuenta.ADMINISTRADOR,
      estado: EstadoCuenta.ACTIVA,
      esAdministradorInicial: true,
    });
  }

  /**
   * Crea una cuenta de profesor activa con rol fijo PROFESOR (CA-12.1).
   */
  public static crearProfesor(params: {
    id: string;
    nombre: string;
    correo: CorreoElectronico;
  }): Cuenta {
    const nombreValido = Cuenta.validarYRecortarNombre(params.nombre);

    return new Cuenta({
      id: params.id,
      nombre: nombreValido,
      correo: params.correo,
      rol: RolCuenta.PROFESOR,
      estado: EstadoCuenta.ACTIVA,
      esAdministradorInicial: false,
    });
  }

  /**
   * Crea una cuenta de alumno activa con rol fijo ALUMNO (para uso de dominio y pruebas de CA-01.1).
   */
  public static crearAlumno(params: {
    id: string;
    nombre: string;
    correo: CorreoElectronico;
  }): Cuenta {
    const nombreValido = Cuenta.validarYRecortarNombre(params.nombre);

    return new Cuenta({
      id: params.id,
      nombre: nombreValido,
      correo: params.correo,
      rol: RolCuenta.ALUMNO,
      estado: EstadoCuenta.ACTIVA,
      esAdministradorInicial: false,
    });
  }

  /**
   * Reconstruye la entidad desde persistencia validando que sus datos sean consistentes (DOC-03-DOM §9.1).
   */
  public static reconstruir(props: ReconstruirCuentaProps): Cuenta {
    Cuenta.validarRol(props.rol);
    const nombreValido = Cuenta.validarYRecortarNombre(props.nombre);
    const correoValido = CorreoElectronico.crear(props.correo);

    if (props.esAdministradorInicial && props.rol !== RolCuenta.ADMINISTRADOR) {
      throw new ErrorDominioIdentidad(
        'ROL_CUENTA_INVALIDO',
        'La cuenta administradora inicial debe tener rol ADMINISTRADOR.',
      );
    }

    if (props.esAdministradorInicial && props.estado !== EstadoCuenta.ACTIVA) {
      throw new ErrorDominioIdentidad(
        'ADMINISTRADOR_INICIAL_PROTEGIDO',
        'La cuenta administradora inicial no puede encontrarse inactiva.',
      );
    }

    return new Cuenta({
      id: props.id,
      nombre: nombreValido,
      correo: correoValido,
      rol: props.rol,
      estado: props.estado,
      esAdministradorInicial: props.esAdministradorInicial,
    });
  }

  /**
   * Actualiza los datos de identidad (nombre y correo) conservando ID, rol y estado (DOC-03-DOM §4.3, CA-12.2).
   */
  public actualizarIdentidad(params: { nombre: string; correo: CorreoElectronico }): void {
    const nombreValido = Cuenta.validarYRecortarNombre(params.nombre);
    this.nombreInterno = nombreValido;
    this.correoInterno = params.correo;
  }

  /**
   * Desactiva la cuenta si no es el administrador inicial protegido (RN-02, CA-12.5).
   * Nota: Para profesores, la política de cero alumnos asignados (RN-03, CA-12.3, CA-12.4)
   * se coordina en la capa de aplicación antes de invocar esta transición.
   */
  public desactivar(): void {
    if (this.esAdministradorInicialInterno) {
      throw new ErrorDominioIdentidad(
        'ADMINISTRADOR_INICIAL_PROTEGIDO',
        'La cuenta administradora inicial no se elimina ni desactiva.',
      );
    }
    this.estadoInterno = EstadoCuenta.INACTIVA;
  }

  /**
   * Reactiva la cuenta restituyendo su estado activo.
   */
  public reactivar(): void {
    this.estadoInterno = EstadoCuenta.ACTIVA;
  }

  public get id(): string {
    return this.idInterno;
  }

  public get nombre(): string {
    return this.nombreInterno;
  }

  public get correo(): CorreoElectronico {
    return this.correoInterno;
  }

  public get rol(): RolCuenta {
    return this.rolInterno;
  }

  public get estado(): EstadoCuenta {
    return this.estadoInterno;
  }

  public get esAdministradorInicial(): boolean {
    return this.esAdministradorInicialInterno;
  }

  public estaActiva(): boolean {
    return this.estadoInterno === EstadoCuenta.ACTIVA;
  }
}
