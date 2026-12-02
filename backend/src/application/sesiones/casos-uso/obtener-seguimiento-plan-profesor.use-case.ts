import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { ModalidadPlan } from '../../../domain/planes/modalidad-plan.enum';
import { RepositorioPlan } from '../../../domain/planes/repositorio-plan.interface';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import { EstadoSesion } from '../../../domain/sesiones/estado-sesion.enum';
import {
  RepositorioSesionEntrenamiento,
  VistaResumenSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import {
  EstadoDiaPlanAlumno,
  VistaEstadoDiaPlanAlumno,
} from './obtener-estado-dias-plan-alumno.use-case';

export interface ConsultaSeguimientoPlanProfesor {
  profesorAutenticadoId: string;
  alumnoId: string;
  planId: string;
  semana?: number | null;
}

export interface ResultadoSeguimientoPlanProfesor {
  alumnoId: string;
  planId: string;
  nombrePlan: string;
  versionPlan: number;
  modalidad: ModalidadPlan;
  semanasPlan: number;
  semana: number | null;
  diasTotales: number;
  diasRealizados: number;
  dias: VistaEstadoDiaPlanAlumno[];
  sesiones: VistaResumenSesion[];
}

/**
 * Consulta de seguimiento por plan/versión y semana para el profesor responsable del alumno.
 *
 * Reutiliza la misma derivación de estado por día que ve el alumno (sin columnas manuales ni
 * cálculos desde páginas incompletas del historial):
 * - Autoriza exclusivamente al profesor responsable actual activo del alumno.
 * - Verifica que el plan publicado pertenezca al alumno solicitado.
 * - Cuenta días distintos con al menos una sesión FINALIZADA (repetir un día no suma más de 1;
 *   CANCELADA no cuenta; FINALIZADA con semáforo rojo sí cuenta como entrenamiento registrado).
 * - Prioriza EN_CURSO si el día repetido tiene una sesión abierta, conservando `cantidadFinalizadas`.
 */
export class ObtenerSeguimientoPlanProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioPlan: RepositorioPlan,
    private readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(
    consulta: ConsultaSeguimientoPlanProfesor,
  ): Promise<ResultadoSeguimientoPlanProfesor> {
    const cuentaProfesor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede consultar el seguimiento de un alumno.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorId(consulta.alumnoId);
    if (!alumno) {
      throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El alumno solicitado no existe.');
    }
    if (alumno.profesorResponsableId !== cuentaProfesor.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés permiso para consultar el seguimiento de un alumno que no está bajo tu responsabilidad.',
      );
    }

    const plan = await this.repositorioPlan.buscarPorId(consulta.planId);
    if (!plan || plan.estado !== EstadoPlan.PUBLICADO) {
      throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan publicado solicitado no existe.');
    }
    if (plan.alumnoId !== alumno.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'El plan indicado no pertenece al alumno seleccionado.',
      );
    }

    const semanasPlan = plan.vigenciaPublicada?.semanas ?? plan.semanas ?? 1;
    let semanaEfectiva: number | null = null;

    if (plan.modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      const semanaSolicitada =
        consulta.semana !== undefined && consulta.semana !== null ? consulta.semana : 1;
      if (
        !Number.isInteger(semanaSolicitada) ||
        semanaSolicitada < 1 ||
        semanaSolicitada > semanasPlan
      ) {
        throw new ErrorDominioSesion(
          'DATOS_SESION_INVALIDOS',
          `La semana indicada (${semanaSolicitada}) no es válida para este plan (1 a ${semanasPlan}).`,
        );
      }
      semanaEfectiva = semanaSolicitada;
    }

    const sesiones = this.repositorioSesionEntrenamiento.listarResumenesPorAlumnoYPlan
      ? await this.repositorioSesionEntrenamiento.listarResumenesPorAlumnoYPlan(
          alumno.id,
          plan.id,
          semanaEfectiva,
        )
      : [];

    const dias: VistaEstadoDiaPlanAlumno[] = [...plan.dias]
      .sort((a, b) => a.orden - b.orden)
      .map((dia) => {
        const sesionesDia = sesiones.filter((s) => s.diaPlanId === dia.id);
        const enCurso = sesionesDia.find((s) => s.estado === EstadoSesion.EN_CURSO) ?? null;
        const finalizadas = sesionesDia.filter((s) => s.estado === EstadoSesion.FINALIZADA);
        const ultimaFinalizada = finalizadas[0] ?? null;

        let estado: EstadoDiaPlanAlumno = 'SIN_REALIZAR';
        if (enCurso) {
          estado = 'EN_CURSO';
        } else if (finalizadas.length > 0) {
          estado = 'REALIZADO';
        }

        return {
          diaPlanId: dia.id,
          orden: dia.orden,
          etiqueta: dia.etiqueta,
          estado,
          sesionEnCursoId: enCurso ? enCurso.id : null,
          ultimaSesionFinalizadaId: ultimaFinalizada ? ultimaFinalizada.id : null,
          ultimaSesionFinalizadaEn: ultimaFinalizada
            ? (ultimaFinalizada.cerradaEn ?? ultimaFinalizada.iniciadaEn)
            : null,
          cantidadFinalizadas: finalizadas.length,
        };
      });

    const diasRealizados = dias.filter((d) => d.cantidadFinalizadas > 0).length;

    return {
      alumnoId: alumno.id,
      planId: plan.id,
      nombrePlan: plan.nombre ?? 'Plan de entrenamiento',
      versionPlan: plan.versionNumero,
      modalidad: plan.modalidad,
      semanasPlan,
      semana: semanaEfectiva,
      diasTotales: dias.length,
      diasRealizados,
      dias,
      sesiones,
    };
  }
}
