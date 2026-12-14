import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { VistaAlumnoProfesor } from '../../../domain/alumnos/repositorio-alumno.interface';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoEditarAlumnoPropio {
  profesorAutenticadoId: string;
  alumnoId: string;
  nombre: string;
  correo: string;
}

/**
 * Caso de uso HU-02 (MCA-02.3, MCA-02.4, MR-01, MR-02, MR-03, MR-18):
 * Modifica el nombre y el correo de un alumno propio.
 *
 * Garantías:
 * - Protege la referencia del alumno dentro de la transacción (`SELECT ... FOR UPDATE`)
 *   y revalida que el profesor siga activo y continúe siendo el responsable actual (DOC-03-DOM §9).
 * - Rechaza nombres fuera de 1..100 caracteres, correos inválidos o correos duplicados normalizados
 *   conservando los datos previos.
 */
export class EditarAlumnoPropioUseCase {
  constructor(private readonly unidadDeTrabajo: UnidadDeTrabajo) {}

  public async ejecutar(comando: ComandoEditarAlumnoPropio): Promise<VistaAlumnoProfesor> {
    const nuevoCorreo = CorreoElectronico.crear(comando.correo);

    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const alumnoInicial = await ctx.repositorioAlumno.buscarPorId(comando.alumnoId);

      // Jerarquía global de bloqueos: alumno -> cuentas ordenadas por ID
      await ctx.bloquearAlumno(comando.alumnoId);
      const cuentasABloquear = alumnoInicial
        ? [comando.profesorAutenticadoId, alumnoInicial.cuentaId]
        : [comando.profesorAutenticadoId];
      await ctx.bloquearCuentasEnOrden(cuentasABloquear);

      const actor = await ctx.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
      if (!actor || !actor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'La cuenta del profesor no está activa.');
      }
      if (actor.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un profesor puede editar los datos de sus alumnos.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorId(comando.alumnoId);
      if (!alumno) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno indicado no existe.');
      }

      if (!alumno.esResponsableActual(actor.id)) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tiene permisos para modificar un alumno asignado a otro profesor.',
        );
      }

      const cuentaAlumno = await ctx.repositorioCuenta.buscarPorId(alumno.cuentaId);
      if (!cuentaAlumno || cuentaAlumno.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'La cuenta del alumno no existe.');
      }

      const cuentaConMismoCorreo = await ctx.repositorioCuenta.buscarPorCorreo(nuevoCorreo);
      if (cuentaConMismoCorreo && cuentaConMismoCorreo.id !== cuentaAlumno.id) {
        throw new ErrorDominioIdentidad(
          'CORREO_DUPLICADO',
          'El correo electrónico ya está registrado en otra cuenta.',
        );
      }

      cuentaAlumno.actualizarIdentidad({
        nombre: comando.nombre,
        correo: nuevoCorreo,
      });

      await ctx.repositorioCuenta.actualizarIdentidad(cuentaAlumno);

      return {
        id: alumno.id,
        cuentaId: cuentaAlumno.id,
        nombre: cuentaAlumno.nombre,
        correo: cuentaAlumno.correo.valor,
        estado: cuentaAlumno.estado,
        profesorResponsableId: alumno.profesorResponsableId,
      };
    });
  }
}
