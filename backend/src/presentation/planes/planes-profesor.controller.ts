import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { CrearBorradorActualizacionPlanUseCase } from '../../application/planes/casos-uso/crear-borrador-actualizacion-plan.use-case';
import {
  CrearBorradorPlanUseCase,
  EntradaDiaCrearBorradorDto,
} from '../../application/planes/casos-uso/crear-borrador-plan.use-case';
import { DescartarBorradorActualizacionUseCase } from '../../application/planes/casos-uso/descartar-borrador-actualizacion.use-case';
import { GuardarBorradorPlanUseCase } from '../../application/planes/casos-uso/guardar-borrador-plan.use-case';
import { ListarPlanesAlumnoProfesorUseCase } from '../../application/planes/casos-uso/listar-planes-alumno-profesor.use-case';
import { ObtenerPlanProfesorUseCase } from '../../application/planes/casos-uso/obtener-plan-profesor.use-case';
import { PublicarPlanUseCase } from '../../application/planes/casos-uso/publicar-plan.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { EntradaConfiguracionEstructura } from '../../domain/planes/configuracion-estructura.vo';
import { ModalidadPlan } from '../../domain/planes/modalidad-plan.enum';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

export interface CrearBorradorPlanBodyDto {
  modalidad?: ModalidadPlan;
  nombre?: string | null;
  objetivoEntrenamiento?: string | null;
  preparacionFisica?: string | null;
  fechaInicioPropuesta?: string | null;
  semanas?: number | null;
  dias?: EntradaDiaCrearBorradorDto[];
  configuracionEstructuras?: EntradaConfiguracionEstructura[];
}

export interface GuardarBorradorPlanBodyDto extends CrearBorradorPlanBodyDto {
  revisionEsperada?: number;
}

export interface PublicarPlanBodyDto {
  revisionEsperada?: number;
  fechaInicio?: string | null;
  semanas?: number | null;
  motivoActualizacion?: string | null;
}

/**
 * Controlador de preparación en borrador, publicación, modificación por versión y consulta de planes para el profesor responsable
 * según HU-04, HU-05 y HU-06 (MCA-04.1 a MCA-04.5, MCA-05.1 a MCA-05.5, MCA-06.1, MR-07 a MR-10, MR-17, MR-18).
 */
@Controller()
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.PROFESOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class PlanesProfesorController {
  constructor(
    private readonly crearBorradorPlanUseCase: CrearBorradorPlanUseCase,
    private readonly guardarBorradorPlanUseCase: GuardarBorradorPlanUseCase,
    private readonly publicarPlanUseCase: PublicarPlanUseCase,
    private readonly listarPlanesAlumnoProfesorUseCase: ListarPlanesAlumnoProfesorUseCase,
    private readonly obtenerPlanProfesorUseCase: ObtenerPlanProfesorUseCase,
    private readonly crearBorradorActualizacionPlanUseCase: CrearBorradorActualizacionPlanUseCase,
    private readonly descartarBorradorActualizacionUseCase: DescartarBorradorActualizacionUseCase,
  ) {}

  @Get('alumnos/:alumnoId/planes')
  public async listarPorAlumno(@Param('alumnoId') alumnoId: string, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    return this.listarPlanesAlumnoProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      alumnoId,
    });
  }

  @Post('alumnos/:alumnoId/planes')
  @HttpCode(HttpStatus.CREATED)
  public async crearBorrador(
    @Param('alumnoId') alumnoId: string,
    @Body() body: CrearBorradorPlanBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const plan = await this.crearBorradorPlanUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      alumnoId,
      modalidad: body?.modalidad,
      nombre: body?.nombre,
      objetivoEntrenamiento: body?.objetivoEntrenamiento,
      preparacionFisica: body?.preparacionFisica,
      fechaInicioPropuesta: body?.fechaInicioPropuesta,
      semanas: body?.semanas,
      dias: body?.dias,
      configuracionEstructuras: body?.configuracionEstructuras,
    });
    return { plan };
  }

  @Get('planes/:planId')
  public async obtenerDetalle(@Param('planId') planId: string, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const plan = await this.obtenerPlanProfesorUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      planId,
    });
    return { plan };
  }

  @Put('planes/:planId')
  public async guardarBorrador(
    @Param('planId') planId: string,
    @Body() body: GuardarBorradorPlanBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const plan = await this.guardarBorradorPlanUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      planId,
      revisionEsperada: body?.revisionEsperada as number,
      modalidad: body?.modalidad,
      nombre: body?.nombre,
      objetivoEntrenamiento: body?.objetivoEntrenamiento,
      preparacionFisica: body?.preparacionFisica,
      fechaInicioPropuesta: body?.fechaInicioPropuesta,
      semanas: body?.semanas,
      dias: body?.dias,
      configuracionEstructuras: body?.configuracionEstructuras,
    });
    return { plan };
  }

  @Post('planes/:planId/modificar')
  @HttpCode(HttpStatus.OK)
  public async crearBorradorActualizacion(
    @Param('planId') planId: string,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    return this.crearBorradorActualizacionPlanUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      planBaseId: planId,
    });
  }

  @Delete('planes/:planId')
  @HttpCode(HttpStatus.OK)
  public async descartarBorradorActualizacion(
    @Param('planId') planId: string,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    return this.descartarBorradorActualizacionUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      planId,
    });
  }

  @Post('planes/:planId/publicar')
  @HttpCode(HttpStatus.OK)
  public async publicar(
    @Param('planId') planId: string,
    @Body() body: PublicarPlanBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const plan = await this.publicarPlanUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      planId,
      revisionEsperada: body?.revisionEsperada,
      fechaInicio: body?.fechaInicio,
      semanas: body?.semanas,
      motivoActualizacion: body?.motivoActualizacion,
    });
    return { plan };
  }
}
