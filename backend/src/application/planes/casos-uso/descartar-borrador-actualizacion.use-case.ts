import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoDescartarBorradorActualizacion {
  profesorAutenticadoId: string;
  planId: string;
}

export interface ResultadoDescartarBorradorActualizacion {
  descartado: boolean;
  planBaseId: string;
}

/**
 * Descarta un borrador de actualización sin afectar la versión publicada vigente ni el historial.
 */
export class DescartarBorradorActualizacionUseCase {
  constructor(private readonly unidadDeTrabajo: UnidadDeTrabajo) {}

  public async ejecutar(
    comando: ComandoDescartarBorradorActualizacion,
  ): Promise<ResultadoDescartarBorradorActualizacion> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const planPreliminar = await ctx.repositorioPlan.buscarPorId(comando.planId);
      if (!planPreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El borrador solicitado no existe.');
      }

      const alumnoPreliminar = await ctx.repositorioAlumno.buscarPorId(planPreliminar.alumnoId);
      if (!alumnoPreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno titular del plan no existe.');
      }

      // Jerarquía global de bloqueos: alumno -> cuentas -> plan
      await ctx.bloquearAlumno(planPreliminar.alumnoId);
      await ctx.bloquearCuentasEnOrden([comando.profesorAutenticadoId, alumnoPreliminar.cuentaId]);
      await ctx.bloquearPlan(comando.planId);

      const plan = await ctx.repositorioPlan.buscarPorId(comando.planId);
      if (!plan) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El borrador solicitado no existe.');
      }

      const alumno = await ctx.repositorioAlumno.buscarPorId(plan.alumnoId);
      if (!alumno) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno titular del plan no existe.');
      }

      const cuentaProfesor = await ctx.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
      if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un profesor activo puede descartar borradores de actualización.',
        );
      }
      if (alumno.profesorResponsableId !== cuentaProfesor.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para descartar este borrador porque el alumno no está bajo tu responsabilidad actual.',
        );
      }

      if (!plan.esBorradorActualizacion || !plan.planBaseId) {
        throw new ErrorDominioPlan(
          'BORRADOR_NO_DESCARTABLE',
          'Solo se pueden descartar borradores de actualización en estado BORRADOR.',
        );
      }

      const planBaseId = plan.planBaseId;
      if (ctx.repositorioPlan.eliminarBorrador) {
        await ctx.repositorioPlan.eliminarBorrador(plan.id);
      }

      return { descartado: true, planBaseId };
    });
  }
}
