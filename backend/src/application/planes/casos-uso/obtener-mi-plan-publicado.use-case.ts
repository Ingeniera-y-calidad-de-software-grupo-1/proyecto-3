import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioPlan } from '../../../domain/planes/errores-plan';
import { EstadoPlan } from '../../../domain/planes/estado-plan.enum';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import {
  RepositorioPlan,
  VistaDetallePlan,
} from '../../../domain/planes/repositorio-plan.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';

export interface ConsultaObtenerMiPlanPublicado {
  cuentaAlumnoAutenticadoId: string;
  planId: string;
}

/**
 * Caso de uso HU-06 (consulta de plan, día ampliado, ejercicio y video: MCA-06.1, MCA-06.2, MCA-06.3, MCA-04.1, MR-01, MR-10, MR-11):
 * Permite al alumno activo consultar el detalle completo de un plan propio PUBLICADO.
 * Rechaza cualquier intento de acceder a borradores propios o a planes de otros alumnos,
 * y nunca crea ni inicia una sesión de entrenamiento.
 */
export class ObtenerMiPlanPublicadoUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioPlan: RepositorioPlan,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(consulta: ConsultaObtenerMiPlanPublicado): Promise<VistaDetallePlan> {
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

    const fechaActualArgentina = obtenerFechaLocalArgentina(this.relojSistema.ahora());
    const vista = await this.repositorioPlan.obtenerVistaDetallePorId(
      consulta.planId,
      fechaActualArgentina,
    );

    if (!vista) {
      throw new ErrorDominioPlan('PLAN_NO_ENCONTRADO', 'El plan solicitado no existe.');
    }

    if (vista.alumnoId !== alumno.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés permiso para consultar planes de otro alumno.',
      );
    }

    if (vista.estado !== EstadoPlan.PUBLICADO) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'El alumno solo puede consultar planes publicados; los borradores no son accesibles (MCA-04.1).',
      );
    }

    return vista;
  }
}
