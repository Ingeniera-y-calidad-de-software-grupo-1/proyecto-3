import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import {
  RepositorioPlan,
  VistaDetallePlan,
} from '../../../domain/planes/repositorio-plan.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';

export interface ConsultaObtenerPlanProfesor {
  profesorAutenticadoId: string;
  planId: string;
}

/**
 * Caso de uso HU-04 / HU-05 / HU-06 (MCA-04.1, MCA-04.4, MCA-06.1, MCA-13.3, MR-01, MR-18):
 * Obtiene el detalle completo de un borrador o plan publicado perteneciente a un alumno bajo la responsabilidad
 * actual del profesor autenticado.
 */
export class ObtenerPlanProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioPlan: RepositorioPlan,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(consulta: ConsultaObtenerPlanProfesor): Promise<VistaDetallePlan> {
    const actor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede consultar este recurso.',
      );
    }

    const fechaActualArgentina = obtenerFechaLocalArgentina(this.relojSistema.ahora());
    const vista = await this.repositorioPlan.obtenerVistaDetallePorId(
      consulta.planId,
      fechaActualArgentina,
    );

    if (!vista) {
      throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
    }

    const alumno = await this.repositorioAlumno.buscarPorId(vista.alumnoId);
    if (!alumno || alumno.profesorResponsableId !== actor.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés permiso para consultar planes de un alumno ajeno a tu responsabilidad actual.',
      );
    }

    return vista;
  }
}
