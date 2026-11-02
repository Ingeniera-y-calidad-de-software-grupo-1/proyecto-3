import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import {
  PaginaHistorialSesiones,
  RepositorioSesionEntrenamiento,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';

export const TAMANO_PAGINA_HISTORIAL_SESIONES = 20;

export interface ConsultaListarMisSesionesAlumno {
  cuentaAlumnoAutenticadoId: string;
  pagina?: number;
}

/**
 * Caso de uso MCA-09.1 (consulta mínima de sesiones para HU-06/HU-07):
 * Permite al alumno autenticado y activo listar su historial de sesiones de entrenamiento
 * ordenado de más reciente a más antigua con paginación de 20 sesiones por página (MR-16).
 */
export class ListarMisSesionesAlumnoUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(
    consulta: ConsultaListarMisSesionesAlumno,
  ): Promise<PaginaHistorialSesiones> {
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

    const pagina = consulta.pagina === undefined ? 1 : Number(consulta.pagina);
    if (!Number.isInteger(pagina) || pagina < 1) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'El número de página debe ser un entero mayor o igual a 1.',
      );
    }

    return this.repositorioSesionEntrenamiento.listarPorAlumnoPaginado({
      alumnoId: alumno.id,
      pagina,
      tamanoPagina: TAMANO_PAGINA_HISTORIAL_SESIONES,
    });
  }
}
