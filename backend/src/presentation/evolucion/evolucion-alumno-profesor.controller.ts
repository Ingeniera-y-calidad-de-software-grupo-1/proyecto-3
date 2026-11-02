import { Controller, Get, Param, Query, Req, UseFilters, UseGuards } from '@nestjs/common';
import { ConsultarEvolucionCargasAlumnoProfesorUseCase } from '../../application/evolucion/casos-uso/consultar-evolucion-cargas-alumno-profesor.use-case';
import {
  ListarEjerciciosEvolucionUseCase,
  VistaEjercicioParaEvolucion,
} from '../../application/evolucion/casos-uso/listar-ejercicios-evolucion.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { ResultadoEvolucionCargas } from '../../domain/sesiones/calculador-evolucion-cargas.service';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

/**
 * Controlador para la consulta de evolución de cargas de un alumno por su profesor responsable (HU-09).
 */
@Controller('profesores/mis-alumnos/:alumnoId/evolucion')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.PROFESOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class EvolucionAlumnoProfesorController {
  constructor(
    private readonly consultarEvolucionCargasProfesorUseCase: ConsultarEvolucionCargasAlumnoProfesorUseCase,
    private readonly listarEjerciciosEvolucionUseCase: ListarEjerciciosEvolucionUseCase,
  ) {}

  @Get('cargas')
  public async consultarCargas(
    @Req() req: RequestConSesion,
    @Param('alumnoId') alumnoId: string,
    @Query('ejercicioId') ejercicioId: string,
    @Query('inicio') inicio?: string,
    @Query('fin') fin?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ): Promise<ResultadoEvolucionCargas> {
    return this.consultarEvolucionCargasProfesorUseCase.ejecutar({
      profesorAutenticadoId: req.sesionActiva!.cuenta.id,
      alumnoId,
      ejercicioId,
      inicio: inicio ?? desde,
      fin: fin ?? hasta,
    });
  }

  @Get('ejercicios')
  public async listarEjercicios(
    @Req() req: RequestConSesion,
    @Param('alumnoId') alumnoId: string,
  ): Promise<VistaEjercicioParaEvolucion[]> {
    return this.listarEjerciciosEvolucionUseCase.ejecutarParaProfesor(
      req.sesionActiva!.cuenta.id,
      alumnoId,
    );
  }
}
