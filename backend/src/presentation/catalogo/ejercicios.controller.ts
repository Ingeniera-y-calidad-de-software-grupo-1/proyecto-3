import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { CrearEjercicioUseCase } from '../../application/catalogo/casos-uso/crear-ejercicio.use-case';
import { DesactivarEjercicioUseCase } from '../../application/catalogo/casos-uso/desactivar-ejercicio.use-case';
import { EditarEjercicioUseCase } from '../../application/catalogo/casos-uso/editar-ejercicio.use-case';
import { ListarCatalogoEjerciciosUseCase } from '../../application/catalogo/casos-uso/listar-catalogo-ejercicios.use-case';
import { ObtenerEjercicioUseCase } from '../../application/catalogo/casos-uso/obtener-ejercicio.use-case';
import { ConvencionCarga } from '../../domain/catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../../domain/catalogo/modalidad-ejercicio.enum';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

export interface CrearOEditarEjercicioBodyDto {
  nombre?: string;
  grupoMuscular?: string;
  modalidad?: string;
  admiteCarga?: boolean;
  convencionCarga?: string | null;
  indicaciones?: string | null;
  urlVideo?: string | null;
  enlaceVideo?: string | null;
}

/**
 * Controlador del catálogo compartido de ejercicios según HU-03 (MCA-03.1 a MCA-03.5, MR-04 a MR-06).
 * Acceso exclusivo para cuentas activas con rol PROFESOR.
 * Nunca acepta desde el cliente el campo `usadoEnPlanPublicado` ni habilita reactivación o eliminación física.
 */
@Controller('ejercicios')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.PROFESOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class EjerciciosController {
  constructor(
    private readonly crearEjercicioUseCase: CrearEjercicioUseCase,
    private readonly listarCatalogoEjerciciosUseCase: ListarCatalogoEjerciciosUseCase,
    private readonly obtenerEjercicioUseCase: ObtenerEjercicioUseCase,
    private readonly editarEjercicioUseCase: EditarEjercicioUseCase,
    private readonly desactivarEjercicioUseCase: DesactivarEjercicioUseCase,
  ) {}

  @Get()
  public async listar(
    @Req() req: RequestConSesion,
    @Query('busqueda') busqueda?: string,
    @Query('grupoMuscular') grupoMuscular?: string,
    @Query('soloActivos') soloActivos?: string,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    return this.listarCatalogoEjerciciosUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      busquedaNombre: busqueda,
      grupoMuscular,
      soloActivos: soloActivos === 'true',
    });
  }

  @Get(':id')
  public async obtener(@Param('id') ejercicioId: string, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const ejercicio = await this.obtenerEjercicioUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      ejercicioId,
    });
    return { ejercicio };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  public async crear(@Body() body: CrearOEditarEjercicioBodyDto, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const ejercicio = await this.crearEjercicioUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      nombre: body?.nombre ?? '',
      grupoMuscular: body?.grupoMuscular ?? '',
      modalidad: (body?.modalidad ?? '') as ModalidadEjercicio,
      admiteCarga: Boolean(body?.admiteCarga),
      convencionCarga: (body?.convencionCarga ?? null) as ConvencionCarga | null,
      indicaciones: body?.indicaciones ?? null,
      enlaceVideo: body?.urlVideo !== undefined ? body.urlVideo : (body?.enlaceVideo ?? null),
    });
    return { ejercicio };
  }

  @Put(':id')
  public async editar(
    @Param('id') ejercicioId: string,
    @Body() body: CrearOEditarEjercicioBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const ejercicio = await this.editarEjercicioUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      ejercicioId,
      nombre: body?.nombre ?? '',
      grupoMuscular: body?.grupoMuscular ?? '',
      modalidad: (body?.modalidad ?? '') as ModalidadEjercicio,
      admiteCarga: Boolean(body?.admiteCarga),
      convencionCarga: (body?.convencionCarga ?? null) as ConvencionCarga | null,
      indicaciones: body?.indicaciones ?? null,
      enlaceVideo: body?.urlVideo !== undefined ? body.urlVideo : (body?.enlaceVideo ?? null),
    });
    return { ejercicio };
  }

  @Patch(':id/desactivar')
  public async desactivar(@Param('id') ejercicioId: string, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const ejercicio = await this.desactivarEjercicioUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      ejercicioId,
    });
    return { ejercicio };
  }
}
