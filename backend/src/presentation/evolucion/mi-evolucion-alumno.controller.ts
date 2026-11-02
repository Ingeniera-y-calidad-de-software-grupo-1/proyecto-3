import { Controller, Get, Query, Req, UseFilters, UseGuards } from '@nestjs/common';
import { ConsultarEvolucionCargasAlumnoUseCase } from '../../application/evolucion/casos-uso/consultar-evolucion-cargas-alumno.use-case';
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
 * Controlador de consulta de evolución para el alumno autenticado (HU-09, CA-09.2 a CA-09.5).
 */
@Controller('mi-evolucion')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.ALUMNO)
@UseFilters(ErrorIdentidadExceptionFilter)
export class MiEvolucionAlumnoController {
  constructor(
    private readonly consultarEvolucionCargasUseCase: ConsultarEvolucionCargasAlumnoUseCase,
    private readonly listarEjerciciosEvolucionUseCase: ListarEjerciciosEvolucionUseCase,
  ) {}

  @Get('cargas')
  public async consultarCargas(
    @Req() req: RequestConSesion,
    @Query('ejercicioId') ejercicioId: string,
    @Query('inicio') inicio?: string,
    @Query('fin') fin?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ): Promise<ResultadoEvolucionCargas> {
    return this.consultarEvolucionCargasUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: req.sesionActiva!.cuenta.id,
      ejercicioId,
      inicio: inicio ?? desde,
      fin: fin ?? hasta,
    });
  }

  @Get('ejercicios')
  public async listarEjercicios(
    @Req() req: RequestConSesion,
  ): Promise<VistaEjercicioParaEvolucion[]> {
    return this.listarEjerciciosEvolucionUseCase.ejecutarParaAlumno(req.sesionActiva!.cuenta.id);
  }
}
