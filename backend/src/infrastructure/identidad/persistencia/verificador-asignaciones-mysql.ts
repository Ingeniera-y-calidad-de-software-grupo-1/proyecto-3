import { Injectable } from '@nestjs/common';
import {
  ResultadoVerificacionAsignaciones,
  VerificadorAsignacionesProfesor,
} from '../../../application/identidad/contratos/verificador-asignaciones-profesor.interface';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';

/**
 * Verificador real de asignaciones de alumnos (activos e inactivos) para un profesor (MR-03, MCA-12.3, MCA-12.4).
 */
@Injectable()
export class VerificadorAsignacionesMysql implements VerificadorAsignacionesProfesor {
  constructor(private readonly repositorioAlumno: RepositorioAlumno) {}

  public async verificarAsignacionesDeProfesor(
    profesorId: string,
  ): Promise<ResultadoVerificacionAsignaciones> {
    const cantidadAlumnosAsignados =
      await this.repositorioAlumno.contarPorProfesorResponsable(profesorId);
    return {
      estado: 'DISPONIBLE',
      cantidadAlumnosAsignados,
    };
  }
}
