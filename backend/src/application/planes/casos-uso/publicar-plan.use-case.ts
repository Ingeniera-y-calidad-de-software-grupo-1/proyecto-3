import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import { VistaDetallePlan } from '../../../domain/planes/repositorio-plan.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoPublicarPlan {
  profesorAutenticadoId: string;
  planId: string;
  revisionEsperada?: number;
  fechaInicio?: string | null;
  semanas?: number | null;
  motivoActualizacion?: string | null;
}

/**
 * Caso de uso HU-05 (MCA-05.1 a MCA-05.5, MCA-03.4, MCA-03.5, MR-05, MR-08 a MR-10, MR-17, DOC-03-DOM §9):
 * Publica de manera atómica un plan de entrenamiento.
 *
 * Protocolo de consistencia en la transacción (DOC-03-DOM §9):
 * 1. Bloquear alumno y cuentas implicadas; comprobar que el profesor autenticado sea el responsable actual activo
 *    y que el alumno siga activo.
 * 2. Bloquear y cargar el plan verificando su revisión esperada; si ya está publicado, aplicar idempotencia o rechazar cambios.
 * 3. Consultar los planes publicados actuales del alumno dentro de la transacción para impedir solapamientos concurrentes.
 * 4. Bloquear los ejercicios implicados en orden determinista de ID; revalidar fichas y estado activo.
 * 5. Ejecutar `plan.publicar(...)` copiando `FichaEjercicio` y `Prescripcion` inmutables por cada ocurrencia.
 * 6. Marcar `usadoEnPlanPublicado = true` en los ejercicios implicados en la misma transacción.
 * 7. Persistir todo o revertir todo ante cualquier fallo.
 */
export class PublicarPlanUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoPublicarPlan): Promise<VistaDetallePlan> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const planPreliminar = await ctx.repositorioPlan.buscarPorId(comando.planId);
      if (!planPreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
      }

      const alumnoPreliminar = await ctx.repositorioAlumno.buscarPorId(planPreliminar.alumnoId);
      if (!alumnoPreliminar) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno titular del plan no existe.');
      }

      // Jerarquía global de bloqueos: alumno -> cuentas -> planes ordenados -> ejercicios ordenados
      await ctx.bloquearAlumno(planPreliminar.alumnoId);
      await ctx.bloquearCuentasEnOrden([comando.profesorAutenticadoId, alumnoPreliminar.cuentaId]);

      const planesIdsABloquear = Array.from(
        new Set([comando.planId, planPreliminar.planBaseId].filter((id): id is string => Boolean(id))),
      ).sort((a, b) => a.localeCompare(b));
      for (const idPlan of planesIdsABloquear) {
        await ctx.bloquearPlan(idPlan);
      }

      const alumno = await ctx.repositorioAlumno.buscarPorId(planPreliminar.alumnoId);
      if (!alumno) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno titular del plan no existe.');
      }

      const plan = await ctx.repositorioPlan.buscarPorId(comando.planId);
      if (!plan) {
        throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
      }

      const cuentaProfesor = await ctx.repositorioCuenta.buscarPorId(comando.profesorAutenticadoId);
      if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un profesor activo puede publicar planes de entrenamiento.',
        );
      }

      if (alumno.profesorResponsableId !== cuentaProfesor.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para publicar este plan porque el alumno ya no está bajo tu responsabilidad.',
        );
      }

      const cuentaAlumno = await ctx.repositorioCuenta.buscarPorId(alumno.cuentaId);
      if (!cuentaAlumno || !cuentaAlumno.estaActiva()) {
        throw new ErrorDominioPlan(
          'ALUMNO_NO_ACTIVO_PARA_PLAN',
          'No se puede publicar un plan para un alumno cuya cuenta está inactiva (MR-09).',
        );
      }

      const instanteActual = this.relojSistema.ahora();
      const fechaActualArgentina = obtenerFechaLocalArgentina(instanteActual);

      // Si ya estaba publicado, verificar si es repetición idempotente o intento inválido de cambio (MCA-05.4, MCA-05.5)
      if (plan.estado === EstadoPlan.PUBLICADO) {
        plan.publicar({
          fechaInicio: comando.fechaInicio,
          semanas: comando.semanas,
          fechaActualArgentina,
          instantePublicacion: instanteActual,
          ejerciciosPorId: new Map(),
          planesPublicadosExistentes: [],
        });

        const vistaExistente = await ctx.repositorioPlan.obtenerVistaDetallePorId(
          plan.id,
          fechaActualArgentina,
        );
        return vistaExistente!;
      }

      const planesPublicadosExistentes = await ctx.repositorioPlan.listarPublicadosPorAlumno(
        plan.alumnoId,
      );

      let planBase: import('../../../domain/planes/plan-entrenamiento.entity').PlanEntrenamiento | null =
        null;
      if (plan.planBaseId) {
        planBase = await ctx.repositorioPlan.buscarPorId(plan.planBaseId);
      }

      // Bloquear todos los ejercicios implicados en orden lexicográfico de ID (DOC-03-DOM §9)
      const idsEjercicios = plan.obtenerIdsEjerciciosImplicados();
      await ctx.bloquearEjerciciosEnOrden(idsEjercicios);

      const ejerciciosPorId = new Map<string, Ejercicio>();
      for (const idEj of idsEjercicios) {
        const ej = await ctx.repositorioEjercicio.buscarPorId(idEj);
        if (ej) {
          ejerciciosPorId.set(idEj, ej);
        }
      }

      plan.publicar({
        revisionEsperada: comando.revisionEsperada,
        fechaInicio: comando.fechaInicio,
        semanas: comando.semanas,
        fechaActualArgentina,
        instantePublicacion: instanteActual,
        ejerciciosPorId,
        planesPublicadosExistentes,
        planBase,
        motivoActualizacion: comando.motivoActualizacion,
      });

      // Marcar primer uso en plan publicado para congelar características estructurales del catálogo (MCA-03.4, MR-05)
      for (const ejercicio of ejerciciosPorId.values()) {
        if (!ejercicio.usadoEnPlanPublicado) {
          ejercicio.marcarUsadoEnPlanPublicado();
          await ctx.repositorioEjercicio.guardar(ejercicio);
        }
      }

      if (planBase) {
        await ctx.repositorioPlan.guardar(planBase);
      }
      await ctx.repositorioPlan.guardar(plan);

      const vistaPublicada = await ctx.repositorioPlan.obtenerVistaDetallePorId(
        plan.id,
        fechaActualArgentina,
      );
      if (!vistaPublicada) {
        throw new ErrorDominioPlan(
          'PLAN_NO_ENCONTRADO',
          'No se pudo recuperar el plan recién publicado.',
        );
      }

      if (planBase && ctx.repositorioSesionEntrenamiento) {
        const sesionEnCurso = await ctx.repositorioSesionEntrenamiento.buscarEnCursoPorAlumno(
          plan.alumnoId,
        );
        if (sesionEnCurso && sesionEnCurso.planId !== plan.id) {
          const planDeSesion = await ctx.repositorioPlan.buscarPorId(sesionEnCurso.planId);
          if (planDeSesion && planDeSesion.seriePlanId === plan.seriePlanId) {
            vistaPublicada.avisoSesionEnCurso = {
              sesionId: sesionEnCurso.id,
              versionPlan: sesionEnCurso.versionPlan,
              mensaje: `El alumno tiene un entrenamiento en curso iniciado con la versión v${sesionEnCurso.versionPlan}. Esa sesión conservará su versión original; para aplicar la v${plan.versionNumero} inmediatamente, el alumno debe cancelar la sesión actual e iniciar una nueva.`,
            };
          }
        }
      }

      return vistaPublicada;
    });
  }
}
