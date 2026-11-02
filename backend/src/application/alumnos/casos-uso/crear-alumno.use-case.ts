import { Alumno } from '../../../domain/alumnos/alumno.entity';
import { VistaAlumnoProfesor } from '../../../domain/alumnos/repositorio-alumno.interface';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { validarContrasenaPlana } from '../../../domain/identidad/validador-contrasena';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { ServicioHashContrasena } from '../../identidad/contratos/servicio-hash-contrasena.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoCrearAlumno {
  profesorAutenticadoId: string;
  nombre: string;
  correo: string;
  contrasenaInicial: string;
}

/**
 * Caso de uso HU-02 (MCA-02.1, MCA-02.2, MR-01, MR-02, MR-03, MR-17):
 * Crea atómicamente la Cuenta (rol ALUMNO, estado ACTIVA) y el Alumno asignado
 * al profesor autenticado y activo.
 *
 * Garantías:
 * - No acepta un profesor responsable impuesto por el cliente: utiliza exclusivamente `profesorAutenticadoId`.
 * - Bloquea la cuenta del profesor dentro de la transacción (`SELECT ... FOR UPDATE`) y revalida que siga
 *   activo con rol PROFESOR, impidiendo que una desactivación concurrente deje a un alumno con responsable inactivo (MCA-12.4).
 * - Si falla cualquiera de las validaciones o la inserción del alumno, toda la transacción se revierte sin dejar
 *   una cuenta huérfana ni un alumno incompleto.
 */
export class CrearAlumnoUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly servicioHash: ServicioHashContrasena,
    private readonly generadorIdentidad: GeneradorIdentidad,
  ) {}

  public async ejecutar(comando: ComandoCrearAlumno): Promise<VistaAlumnoProfesor> {
    const nombreValido = Cuenta.validarYRecortarNombre(comando.nombre);
    const correoValido = CorreoElectronico.crear(comando.correo);
    validarContrasenaPlana(comando.contrasenaInicial);

    const hashContrasena = await this.servicioHash.generarHash(comando.contrasenaInicial);
    const cuentaAlumnoId = this.generadorIdentidad.generarUuid();
    const alumnoId = this.generadorIdentidad.generarUuid();

    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      await ctx.bloquearCuentasEnOrden([comando.profesorAutenticadoId]);

      const actorProfesor = await ctx.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
      if (!actorProfesor || !actorProfesor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'La cuenta del profesor no está activa.');
      }
      if (actorProfesor.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un profesor activo puede registrar alumnos.',
        );
      }

      const cuentaExistente = await ctx.repositorioCuenta.buscarPorCorreo(correoValido);
      if (cuentaExistente) {
        throw new ErrorDominioIdentidad(
          'CORREO_DUPLICADO',
          'El correo electrónico ya está registrado en otra cuenta.',
        );
      }

      const nuevaCuenta = Cuenta.crearAlumno({
        id: cuentaAlumnoId,
        nombre: nombreValido,
        correo: correoValido,
      });

      const nuevoAlumno = Alumno.crear({
        id: alumnoId,
        cuentaId: nuevaCuenta.id,
        profesorResponsableId: actorProfesor.id,
      });

      await ctx.repositorioCuenta.guardarNuevaConCredencial(nuevaCuenta, hashContrasena);
      await ctx.repositorioAlumno.guardarNuevo(nuevoAlumno);

      return {
        id: nuevoAlumno.id,
        cuentaId: nuevaCuenta.id,
        nombre: nuevaCuenta.nombre,
        correo: nuevaCuenta.correo.valor,
        estado: nuevaCuenta.estado,
        profesorResponsableId: nuevoAlumno.profesorResponsableId,
      };
    });
  }
}
