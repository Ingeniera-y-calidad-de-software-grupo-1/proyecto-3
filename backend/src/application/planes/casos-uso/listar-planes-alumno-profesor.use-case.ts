import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import {
  RepositorioPlan,
  VistaResumenPlan,
} from '../../../domain/planes/repositorio-plan.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';

export interface ConsultaListarPlanesAlumnoProfesor {
  profesorAutenticadoId: string;
  alumnoId: string;
}

/**
 * Caso de uso HU-04 / HU-05 / HU-06 (MCA-04.1, MCA-06.1, MCA-13.3, MR-01, MR-18):
 * Lista los planes (borradores y publicados) de un alumno bajo la responsabilidad actual del profesor autenticado.
 */
export class ListarPlanesAlumnoProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioPlan: RepositorioPlan,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(
    consulta: ConsultaListarPlanesAlumnoProfesor,
  ): Promise<{ planes: VistaResumenPlan[]; fechaActualArgentina: string }> {
    const actor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede consultar y gestionar los planes de sus alumnos.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorId(consulta.alumnoId);
    if (!alumno) {
      throw new ErrorDominioIdentidad('CUENTA_NO_ENCONTRADA', 'El alumno solicitado no existe.');
    }

    if (alumno.profesorResponsableId !== actor.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés acceso a los planes de un alumno que no está bajo tu responsabilidad actual.',
      );
    }

    const fechaActualArgentina = obtenerFechaLocalArgentina(this.relojSistema.ahora());
    const planes = await this.repositorioPlan.listarResumenesPorAlumno(alumno.id, {
      incluirBorradores: true,
      fechaActualArgentina,
    });

    return { planes, fechaActualArgentina };
  }
}
