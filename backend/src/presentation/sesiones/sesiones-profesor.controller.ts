import { Controller, Get, Param, Query, Req, UseFilters, UseGuards } from '@nestjs/common';
import { ListarSesionesAlumnoProfesorUseCase } from '../../application/sesiones/casos-uso/listar-sesiones-alumno-profesor.use-case';
import { ObtenerSeguimientoPlanProfesorUseCase } from '../../application/sesiones/casos-uso/obtener-seguimiento-plan-profesor.use-case';
import { ObtenerSesionProfesorUseCase } from '../../application/sesiones/casos-uso/obtener-sesion-profesor.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

/**
 * Controlador de consulta de seguimiento por plan/semana, sesiones de entrenamiento y semáforo
 * para el profesor responsable actual según HU-07 (MCA-07.5) y MCA-09.1 (MR-01, MR-03, MR-14, MR-16, MR-18).
 */
@Controller()
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.PROFESOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class SesionesProfesorController {
  constructor(
    private readonly listarSesionesAlumnoProfesorUseCase: ListarSesionesAlumnoProfesorUseCase,
    private readonly obtenerSesionProfesorUseCase: ObtenerSesionProfesorUseCase,
    private readonly obtenerSeguimientoPlanProfesorUseCase: ObtenerSeguimientoPlanProfesorUseCase,
  ) {}

  @Get('alumnos/:alumnoId/planes/:planId/seguimiento')
  public async obtenerSeguimientoPlan(
    @Param('alumnoId') alumnoId: string,
    @Param('planId') planId: string,
    @Query('semana') semanaQuery: string | undefined,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const semana =
      semanaQuery !== undefined && semanaQuery.trim() !== '' ? Number(semanaQuery) : null;
    return this.obtenerSeguimientoPlanProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      alumnoId,
      planId,
      semana,
    });
  }

  @Get('alumnos/:alumnoId/sesiones')
  public async listarPorAlumno(
    @Param('alumnoId') alumnoId: string,
    @Query('pagina') paginaQuery: string | undefined,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const pagina =
      paginaQuery !== undefined && paginaQuery.trim() !== '' ? Number(paginaQuery) : undefined;
    return this.listarSesionesAlumnoProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      alumnoId,
      pagina,
    });
  }

  @Get('sesiones/:sesionId')
  public async obtenerDetalle(@Param('sesionId') sesionId: string, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const sesion = await this.obtenerSesionProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      sesionId,
    });
    return { sesion };
  }
}
