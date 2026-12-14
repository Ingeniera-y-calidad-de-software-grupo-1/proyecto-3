import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { CancelarSesionUseCase } from '../../application/sesiones/casos-uso/cancelar-sesion.use-case';
import { FinalizarSesionUseCase } from '../../application/sesiones/casos-uso/finalizar-sesion.use-case';
import { GuardarAvanceSesionUseCase } from '../../application/sesiones/casos-uso/guardar-avance-sesion.use-case';
import { IniciarEntrenamientoUseCase } from '../../application/sesiones/casos-uso/iniciar-entrenamiento.use-case';
import { RegistrarEncuestaWellnessUseCase } from '../../application/sesiones/casos-uso/registrar-encuesta-wellness.use-case';
import { ListarMisSesionesAlumnoUseCase } from '../../application/sesiones/casos-uso/listar-mis-sesiones-alumno.use-case';
import { ObtenerEstadoDiasPlanAlumnoUseCase } from '../../application/sesiones/casos-uso/obtener-estado-dias-plan-alumno.use-case';
import { ObtenerMiSesionAlumnoUseCase } from '../../application/sesiones/casos-uso/obtener-mi-sesion-alumno.use-case';
import { ObtenerMiSesionEnCursoUseCase } from '../../application/sesiones/casos-uso/obtener-mi-sesion-en-curso.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { EntradaEjercicioAvance } from '../../domain/sesiones/sesion-entrenamiento.entity';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

export interface EntradaWellnessDto {
  fatiga?: number;
  calidadSueno?: number;
  dolorMuscular?: number;
  nivelEstres?: number;
  estadoAnimico?: number;
}

export interface IniciarEntrenamientoBodyDto {
  planId?: string;
  diaPlanId?: string;
  semana?: number;
  wellness?: EntradaWellnessDto;
}

export interface RegistrarWellnessBodyDto {
  revisionEsperada?: number;
  fatiga: number;
  calidadSueno: number;
  dolorMuscular: number;
  nivelEstres: number;
  estadoAnimico: number;
}

export interface GuardarAvanceSesionBodyDto {
  revisionEsperada?: number;
  ejercicios?: EntradaEjercicioAvance[];
}

export interface FinalizarSesionBodyDto {
  revisionEsperada?: number;
  ejercicios?: EntradaEjercicioAvance[];
}

export interface CancelarSesionBodyDto {
  motivo?: string;
  revisionEsperada?: number;
}

/**
 * Controlador de inicio, registro de avance, cierre y consulta de sesiones de entrenamiento
 * para el alumno autenticado según HU-06 (MCA-06.4, MCA-06.5), HU-07 (MCA-07.1..07.5) y MCA-09.1.
 *
 * Nunca acepta colores de semáforo enviados por el cliente; el ResultadoSemaforo es calculado
 * exclusivamente por ClasificadorEjecucion en el backend (MR-14).
 */
@Controller('mis-sesiones')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.ALUMNO)
@UseFilters(ErrorIdentidadExceptionFilter)
export class MisSesionesAlumnoController {
  constructor(
    private readonly iniciarEntrenamientoUseCase: IniciarEntrenamientoUseCase,
    private readonly registrarEncuestaWellnessUseCase: RegistrarEncuestaWellnessUseCase,
    private readonly obtenerMiSesionEnCursoUseCase: ObtenerMiSesionEnCursoUseCase,
    private readonly guardarAvanceSesionUseCase: GuardarAvanceSesionUseCase,
    private readonly finalizarSesionUseCase: FinalizarSesionUseCase,
    private readonly cancelarSesionUseCase: CancelarSesionUseCase,
    private readonly listarMisSesionesAlumnoUseCase: ListarMisSesionesAlumnoUseCase,
    private readonly obtenerMiSesionAlumnoUseCase: ObtenerMiSesionAlumnoUseCase,
    private readonly obtenerEstadoDiasPlanAlumnoUseCase: ObtenerEstadoDiasPlanAlumnoUseCase,
  ) {}

  @Post('iniciar')
  @HttpCode(HttpStatus.OK)
  public async iniciar(@Body() body: IniciarEntrenamientoBodyDto, @Req() req: RequestConSesion) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const wellness =
      body?.wellness &&
      typeof body.wellness.fatiga === 'number' &&
      typeof body.wellness.calidadSueno === 'number' &&
      typeof body.wellness.dolorMuscular === 'number' &&
      typeof body.wellness.nivelEstres === 'number' &&
      typeof body.wellness.estadoAnimico === 'number'
        ? {
            fatiga: body.wellness.fatiga,
            calidadSueno: body.wellness.calidadSueno,
            dolorMuscular: body.wellness.dolorMuscular,
            nivelEstres: body.wellness.nivelEstres,
            estadoAnimico: body.wellness.estadoAnimico,
          }
        : undefined;

    return this.iniciarEntrenamientoUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      planId: body?.planId ?? '',
      diaPlanId: body?.diaPlanId ?? '',
      semana: body?.semana,
      wellness,
    });
  }

  @Post(':sesionId/wellness')
  @HttpCode(HttpStatus.OK)
  public async registrarWellness(
    @Param('sesionId') sesionId: string,
    @Body() body: RegistrarWellnessBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const sesion = await this.registrarEncuestaWellnessUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      sesionId,
      revisionEsperada: body?.revisionEsperada,
      fatiga: Number(body?.fatiga),
      calidadSueno: Number(body?.calidadSueno),
      dolorMuscular: Number(body?.dolorMuscular),
      nivelEstres: Number(body?.nivelEstres),
      estadoAnimico: Number(body?.estadoAnimico),
    });
    return { sesion };
  }

  @Get('en-curso')
  public async obtenerEnCurso(@Req() req: RequestConSesion) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const sesion = await this.obtenerMiSesionEnCursoUseCase.ejecutar(cuentaAlumnoId);
    return { sesion };
  }

  @Get('estado-plan/:planId')
  public async obtenerEstadoDiasPlan(
    @Param('planId') planId: string,
    @Query('semana') semanaQuery: string | undefined,
    @Req() req: RequestConSesion,
  ) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const semana =
      semanaQuery !== undefined && semanaQuery.trim() !== '' ? Number(semanaQuery) : null;
    return this.obtenerEstadoDiasPlanAlumnoUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      planId,
      semana,
    });
  }

  @Get()
  public async listarMisSesiones(
    @Query('pagina') paginaQuery: string | undefined,
    @Req() req: RequestConSesion,
  ) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const pagina =
      paginaQuery !== undefined && paginaQuery.trim() !== '' ? Number(paginaQuery) : undefined;
    return this.listarMisSesionesAlumnoUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      pagina,
    });
  }

  @Get(':sesionId')
  public async obtenerDetalle(@Param('sesionId') sesionId: string, @Req() req: RequestConSesion) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const sesion = await this.obtenerMiSesionAlumnoUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      sesionId,
    });
    return { sesion };
  }

  @Put(':sesionId')
  public async guardarAvance(
    @Param('sesionId') sesionId: string,
    @Body() body: GuardarAvanceSesionBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const ejerciciosNormalizados = Array.isArray(body?.ejercicios)
      ? body.ejercicios.map((ej) => ({
          ejercicioEnSesionId: ej.ejercicioEnSesionId,
          percepcion: ej.percepcion,
          series: Array.isArray(ej.series)
            ? ej.series.map((s) => ({
                ordinal: s.ordinal,
                estado: s.estado,
                cumplioObjetivo: s.cumplioObjetivo,
                cargaKg: s.cargaKg,
                motivoOmision: s.motivoOmision,
              }))
            : [],
        }))
      : [];

    const sesion = await this.guardarAvanceSesionUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      sesionId,
      revisionEsperada: body?.revisionEsperada as number,
      ejercicios: ejerciciosNormalizados,
    });
    return { sesion };
  }

  @Post(':sesionId/finalizar')
  @HttpCode(HttpStatus.OK)
  public async finalizar(
    @Param('sesionId') sesionId: string,
    @Body() body: FinalizarSesionBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const ejerciciosNormalizados = Array.isArray(body?.ejercicios)
      ? body.ejercicios.map((ej) => ({
          ejercicioEnSesionId: ej.ejercicioEnSesionId,
          percepcion: ej.percepcion,
          series: Array.isArray(ej.series)
            ? ej.series.map((s) => ({
                ordinal: s.ordinal,
                estado: s.estado,
                cumplioObjetivo: s.cumplioObjetivo,
                cargaKg: s.cargaKg,
                motivoOmision: s.motivoOmision,
              }))
            : [],
        }))
      : undefined;

    const sesion = await this.finalizarSesionUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      sesionId,
      revisionEsperada: body?.revisionEsperada,
      ejercicios: ejerciciosNormalizados,
    });
    return { sesion };
  }

  @Post(':sesionId/cancelar')
  @HttpCode(HttpStatus.OK)
  public async cancelar(
    @Param('sesionId') sesionId: string,
    @Body() body: CancelarSesionBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const sesion = await this.cancelarSesionUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      sesionId,
      motivo: body?.motivo ?? '',
      revisionEsperada: body?.revisionEsperada,
    });
    return { sesion };
  }
}
