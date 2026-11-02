import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import {
  RepositorioSesionEntrenamiento,
  VistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';

export interface ConsultaObtenerMiSesionAlumno {
  cuentaAlumnoAutenticadoId: string;
  sesionId: string;
}

/**
 * Caso de uso HU-07 / MCA-09.1:
 * Permite al alumno autenticado y activo consultar el detalle completo de una sesión propia
 * (en curso, finalizada o cancelada), incluyendo series, percepción y ResultadoSemaforo.
 */
export class ObtenerMiSesionAlumnoUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(consulta: ConsultaObtenerMiSesionAlumno): Promise<VistaDetalleSesion> {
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

    const detalle = await this.repositorioSesionEntrenamiento.obtenerDetallePorId(
      consulta.sesionId,
    );
    if (!detalle) {
      throw new ErrorDominioSesion(
        'SESION_NO_ENCONTRADA',
        'La sesión de entrenamiento solicitada no existe.',
      );
    }

    if (detalle.alumnoId !== alumno.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés permiso para consultar una sesión de entrenamiento de otro alumno.',
      );
    }

    return detalle;
  }
}
