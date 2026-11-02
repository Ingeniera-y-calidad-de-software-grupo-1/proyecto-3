import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ListarAlumnosAdministracionUseCase } from '../../application/alumnos/casos-uso/listar-alumnos-administracion.use-case';
import { ListarHistorialReasignacionesUseCase } from '../../application/alumnos/casos-uso/listar-historial-reasignaciones.use-case';
import { ReasignarAlumnoUseCase } from '../../application/alumnos/casos-uso/reasignar-alumno.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

export interface ReasignarAlumnoBodyDto {
  nuevoProfesorId?: string;
}

/**
 * Controlador de consulta administrativa y reasignación de alumnos según HU-13 (MCA-13.1 a MCA-13.5).
 * Acceso exclusivo para cuentas con rol ADMINISTRADOR.
 * No expone datos deportivos (planes, sesiones ni peso corporal).
 */
@Controller('administracion/alumnos')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.ADMINISTRADOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class AlumnosAdministracionController {
  constructor(
    private readonly listarAlumnosAdministracionUseCase: ListarAlumnosAdministracionUseCase,
    private readonly reasignarAlumnoUseCase: ReasignarAlumnoUseCase,
    private readonly listarHistorialReasignacionesUseCase: ListarHistorialReasignacionesUseCase,
  ) {}

  @Get()
  public async listar(@Req() req: RequestConSesion) {
    const actorId = req.sesionActiva!.cuenta.id;
    const alumnos = await this.listarAlumnosAdministracionUseCase.ejecutar(actorId);
    return { alumnos };
  }

  @Get('reasignaciones')
  public async listarHistorial(
    @Query('alumnoId') alumnoId: string | undefined,
    @Req() req: RequestConSesion,
  ) {
    const actorId = req.sesionActiva!.cuenta.id;
    const reasignaciones = await this.listarHistorialReasignacionesUseCase.ejecutar({
      actorId,
      alumnoId,
    });
    return { reasignaciones };
  }

  @Post(':id/reasignaciones')
  @HttpCode(HttpStatus.OK)
  public async reasignar(
    @Param('id') alumnoId: string,
    @Body() body: ReasignarAlumnoBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const actorId = req.sesionActiva!.cuenta.id;
    const resultado = await this.reasignarAlumnoUseCase.ejecutar({
      administradorId: actorId,
      alumnoId,
      nuevoProfesorId: body?.nuevoProfesorId ?? '',
    });
    return resultado;
  }
}
