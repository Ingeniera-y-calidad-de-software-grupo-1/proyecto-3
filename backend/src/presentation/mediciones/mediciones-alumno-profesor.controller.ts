import { Controller, Get, Param, Query, Req, UseFilters, UseGuards } from '@nestjs/common';
import { ListarMedicionesAlumnoProfesorUseCase } from '../../application/mediciones/casos-uso/listar-mediciones-alumno-profesor.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { VistaMedicionCorporal } from '../../domain/mediciones/repositorio-medicion.interface';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

/**
 * Controlador para la consulta de mediciones de un alumno por su profesor responsable (HU-08, CA-08.5).
 * Acceso estrictamente en modo solo lectura; no expone operaciones de modificación o eliminación.
 */
@Controller('profesores/mis-alumnos/:alumnoId/mediciones')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.PROFESOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class MedicionesAlumnoProfesorController {
  constructor(
    private readonly listarMedicionesProfesorUseCase: ListarMedicionesAlumnoProfesorUseCase,
  ) {}

  @Get()
  public async listar(
    @Req() req: RequestConSesion,
    @Param('alumnoId') alumnoId: string,
    @Query('inicio') inicio?: string,
    @Query('fin') fin?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ): Promise<VistaMedicionCorporal[]> {
    return this.listarMedicionesProfesorUseCase.ejecutar({
      profesorAutenticadoId: req.sesionActiva!.cuenta.id,
      alumnoId,
      inicio: inicio ?? desde,
      fin: fin ?? hasta,
    });
  }
}
