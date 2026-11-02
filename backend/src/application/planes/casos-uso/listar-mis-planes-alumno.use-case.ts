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

/**
 * Caso de uso HU-06 (consulta de planes del alumno: MCA-06.1, MCA-04.1, MR-01, MR-11):
 * Permite al alumno autenticado y activo listar exclusivamente sus planes PUBLICADOS
 * (incluidos vigentes, futuros y vencidos), sin exponer jamás planes en estado BORRADOR.
 */
export class ListarMisPlanesAlumnoUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioPlan: RepositorioPlan,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(
    cuentaAlumnoAutenticadoId: string,
  ): Promise<{ planes: VistaResumenPlan[]; fechaActualArgentina: string }> {
    const cuenta = await this.repositorioCuenta.buscarPorId(cuentaAlumnoAutenticadoId);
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

    const fechaActualArgentina = obtenerFechaLocalArgentina(this.relojSistema.ahora());
    const planes = await this.repositorioPlan.listarResumenesPorAlumno(alumno.id, {
      incluirBorradores: false,
      fechaActualArgentina,
    });

    return { planes, fechaActualArgentina };
  }
}
