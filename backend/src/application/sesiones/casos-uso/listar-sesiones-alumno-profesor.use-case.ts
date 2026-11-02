import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import {
  PaginaHistorialSesiones,
  RepositorioSesionEntrenamiento,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { TAMANO_PAGINA_HISTORIAL_SESIONES } from './listar-mis-sesiones-alumno.use-case';

export interface ConsultaListarSesionesAlumnoProfesor {
  profesorAutenticadoId: string;
  alumnoId: string;
  pagina?: number;
}

/**
 * Caso de uso MCA-09.1 / HU-07 (consulta mínima del profesor responsable actual):
 * Permite al profesor activo responsable actual del alumno listar el historial de sesiones
 * del alumno ordenado de más reciente a más antigua con paginación de 20 sesiones por página (MR-01, MR-03, MR-16, MR-18).
 */
export class ListarSesionesAlumnoProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioSesionEntrenamiento: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(
    consulta: ConsultaListarSesionesAlumnoProfesor,
  ): Promise<PaginaHistorialSesiones> {
    const cuentaProfesor = await this.repositorioCuenta.buscarPorId(consulta.profesorAutenticadoId);
    if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo un profesor activo puede consultar las sesiones de sus alumnos.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorId(consulta.alumnoId);
    if (!alumno) {
      throw new ErrorDominioIdentidad('CUENTA_NO_ENCONTRADA', 'El alumno solicitado no existe.');
    }

    if (alumno.profesorResponsableId !== cuentaProfesor.id) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'No tenés permiso para consultar las sesiones de un alumno asignado a otro profesor.',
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
