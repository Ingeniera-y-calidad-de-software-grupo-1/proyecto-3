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

export type EstadoDiaPlanAlumno = 'SIN_REALIZAR' | 'EN_CURSO' | 'REALIZADO';

export interface VistaEstadoDiaPlanAlumno {
  diaPlanId: string;
  orden: number;
  etiqueta: string;
  estado: EstadoDiaPlanAlumno;
  sesionEnCursoId: string | null;
  ultimaSesionFinalizadaId: string | null;
  ultimaSesionFinalizadaEn: Date | null;
  cantidadFinalizadas: number;
}

export interface ResultadoEstadoDiasPlanAlumno {
  planId: string;
  versionPlan: number;
  semana: number | null;
  dias: VistaEstadoDiaPlanAlumno[];
  sesiones: VistaResumenSesion[];
}

export interface ConsultaEstadoDiasPlanAlumno {
  cuentaAlumnoAutenticadoId: string;
  planId: string;
  semana?: number | null;
}

/**
 * Deriva el estado de realización de cada día de un plan publicado para una semana concreta
 * a partir de las sesiones persistidas del alumno para la combinación exacta:
 *   (alumnoId, planId [versión exacta], diaPlanId, semana).
 *
 * Reglas:
 * - No modifica ni persiste un booleano en el plan: el estado se deriva de las sesiones.
 * - Una sesión CANCELADA nunca marca el día como realizado.
 * - Una sesión FINALIZADA marca el día como REALIZADO independientemente del color del semáforo.
 * - Si un día ya realizado tiene además una nueva sesión EN_CURSO, prioriza EN_CURSO conservando
 *   `cantidadFinalizadas` y `ultimaSesionFinalizadaId`.
 * - En planes INDIVIDUAL, la semana efectiva es `null`.
 */
export class ObtenerEstadoDiasPlanAlumnoUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioPlan: RepositorioPlan,
    private readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(
    consulta: ConsultaEstadoDiasPlanAlumno,
  ): Promise<ResultadoEstadoDiasPlanAlumno> {
    const cuenta = await this.repositorioCuenta.buscarPorId(consulta.cuentaAlumnoAutenticadoId);
    if (!cuenta || !cuenta.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuenta.rol !== RolCuenta.ALUMNO) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Este recurso es exclusivo para cuentas con rol ALUMNO.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorCuentaId(cuenta.id);
    if (!alumno) {
      throw new ErrorDominioIdentidad(
        'CUENTA_NO_ENCONTRADA',
        'No se encontró la ficha de alumno asociada a la cuenta autenticada.',
      );
    }

    const plan = await this.repositorioPlan.buscarPorId(consulta.planId);
    if (!plan || plan.estado !== EstadoPlan.PUBLICADO) {
      throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan publicado solicitado no existe.');
    }
    if (plan.alumnoId !== alumno.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés permiso para consultar sesiones de un plan de otro alumno.',
      );
    }

    let semanaEfectiva: number | null = null;
    if (plan.modalidad === ModalidadPlan.CIRCUITO_SEMANAL) {
      const duracion = plan.semanas ?? 4;
      const semanaSolicitada =
        consulta.semana !== undefined && consulta.semana !== null ? consulta.semana : 1;
      if (
        !Number.isInteger(semanaSolicitada) ||
        semanaSolicitada < 1 ||
        semanaSolicitada > duracion
      ) {
        throw new ErrorDominioSesion(
          'DATOS_SESION_INVALIDOS',
          `La semana indicada (${semanaSolicitada}) no es válida para este plan (1 a ${duracion}).`,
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

    return {
      planId: plan.id,
      versionPlan: plan.versionNumero,
      semana: semanaEfectiva,
      dias,
      sesiones,
    };
  }
}
