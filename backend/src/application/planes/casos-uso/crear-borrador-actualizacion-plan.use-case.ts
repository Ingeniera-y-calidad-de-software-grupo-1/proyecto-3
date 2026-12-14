import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import { PlanEntrenamiento } from '../../../domain/planes/plan-entrenamiento.entity';
import { VistaDetallePlan } from '../../../domain/planes/repositorio-plan.interface';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoCrearBorradorActualizacionPlan {
  profesorAutenticadoId: string;
  planBaseId: string;
}

export interface ResultadoCrearBorradorActualizacion {
  plan: VistaDetallePlan;
  existente: boolean;
}

/**
 * Crea o abre un borrador de actualización (nueva versión) a partir de un plan publicado vigente o futuro.
 * - Autoriza únicamente al profesor responsable actual del alumno.
 * - Si ya existe un borrador de actualización para esa serie sobre la misma versión base, lo devuelve sin duplicarlo.
 * - No modifica ni altera el plan publicado visible para el alumno.
 */
export class CrearBorradorActualizacionPlanUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly generadorIdentidad: GeneradorIdentidad,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(
    comando: ComandoCrearBorradorActualizacionPlan,
  ): Promise<ResultadoCrearBorradorActualizacion> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const planBasePreliminar = await ctx.repositorioPlan.buscarPorId(comando.planBaseId);
      if (!planBasePreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
      }

      const alumnoPreliminar = await ctx.repositorioAlumno.buscarPorId(planBasePreliminar.alumnoId);
      if (!alumnoPreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno titular del plan no existe.');
      }

      // Jerarquía global de bloqueos: alumno -> cuentas -> plan
      await ctx.bloquearAlumno(planBasePreliminar.alumnoId);
      await ctx.bloquearCuentasEnOrden([comando.profesorAutenticadoId, alumnoPreliminar.cuentaId]);
      await ctx.bloquearPlan(comando.planBaseId);

      const planBase = await ctx.repositorioPlan.buscarPorId(comando.planBaseId);
      if (!planBase) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
      }

      const alumno = await ctx.repositorioAlumno.buscarPorId(planBase.alumnoId);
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
          'Solo un profesor activo puede modificar planes de entrenamiento.',
        );
      }
      if (alumno.profesorResponsableId !== cuentaProfesor.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para modificar este plan porque el alumno no está bajo tu responsabilidad actual.',
        );
      }

      const cuentaAlumno = await ctx.repositorioCuenta.buscarPorId(alumno.cuentaId);
      if (!cuentaAlumno || !cuentaAlumno.estaActiva()) {
        throw new ErrorDominioPlan(
          'ALUMNO_NO_ACTIVO_PARA_PLAN',
          'No se puede modificar un plan para un alumno cuya cuenta está inactiva.',
        );
      }

      if (planBase.estado !== EstadoPlan.PUBLICADO) {
        throw new ErrorDominioPlan(
          'DATOS_PLAN_INVALIDOS',
          'Solo se puede iniciar una actualización a partir de un plan publicado.',
        );
      }

      const instanteActual = this.relojSistema.ahora();
      const fechaActualArgentina = obtenerFechaLocalArgentina(instanteActual);

      // Si ya existe un borrador de actualización para esta serie sobre esta versión base, abrirlo sin duplicar
      if (ctx.repositorioPlan.buscarBorradorActualizacionPorSerie) {
        const borradorExistente = await ctx.repositorioPlan.buscarBorradorActualizacionPorSerie(
          planBase.seriePlanId,
        );
        if (borradorExistente && borradorExistente.planBaseId === planBase.id) {
          const vistaExistente = await ctx.repositorioPlan.obtenerVistaDetallePorId(
            borradorExistente.id,
            fechaActualArgentina,
          );
          if (vistaExistente) {
            return { plan: vistaExistente, existente: true };
          }
        }
      }

      const nuevoBorrador = PlanEntrenamiento.crearBorradorActualizacion({
        id: this.generadorIdentidad.generarUuid(),
        planBase,
        autorId: cuentaProfesor.id,
        fechaActualArgentina,
        generarIdDia: () => this.generadorIdentidad.generarUuid(),
        generarIdOcurrencia: () => this.generadorIdentidad.generarUuid(),
      });

      await ctx.repositorioPlan.guardar(nuevoBorrador);

      const vistaCreada = await ctx.repositorioPlan.obtenerVistaDetallePorId(
        nuevoBorrador.id,
        fechaActualArgentina,
      );
      if (!vistaCreada) {
        throw new ErrorDominioPlan(
          'PLAN_NO_ENCONTRADO',
          'No se pudo recuperar el borrador de actualización recién creado.',
        );
      }

      return { plan: vistaCreada, existente: false };
    });
  }
}
