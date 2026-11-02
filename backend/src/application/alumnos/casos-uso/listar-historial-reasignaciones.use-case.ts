import {
  RepositorioAlumno,
  VistaRegistroReasignacion,
} from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

export interface ConsultaHistorialReasignaciones {
  actorId: string;
  alumnoId?: string;
  limite?: number;
}

/**
 * Caso de uso HU-13 (MCA-13.1, MCA-13.5, MR-01, MR-18):
 * Consulta el historial administrativo de reasignaciones de forma separada y acotada
 * (sin cargarlo dentro del agregado Alumno ni exponer información deportiva).
 * Acceso exclusivo del administrador activo.
 */
export class ListarHistorialReasignacionesUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
  ) {}

  public async ejecutar(
    consulta: ConsultaHistorialReasignaciones,
  ): Promise<VistaRegistroReasignacion[]> {
    const actor = await this.repositorioCuenta.buscarPorId(consulta.actorId);
    if (!actor || !actor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (actor.rol !== RolCuenta.ADMINISTRADOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el administrador puede consultar el historial administrativo de reasignaciones.',
      );
    }

    const limiteSeguro =
      typeof consulta.limite === 'number' && consulta.limite > 0
        ? Math.min(consulta.limite, 100)
        : 50;

    return this.repositorioAlumno.listarHistorialReasignaciones({
      alumnoId: consulta.alumnoId?.trim() || undefined,
      limite: limiteSeguro,
    });
  }
}
