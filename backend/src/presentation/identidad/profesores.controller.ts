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
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { CambiarEstadoProfesorUseCase } from '../../application/identidad/casos-uso/cambiar-estado-profesor.use-case';
import { CrearProfesorUseCase } from '../../application/identidad/casos-uso/crear-profesor.use-case';
import { EditarProfesorUseCase } from '../../application/identidad/casos-uso/editar-profesor.use-case';
import { ListarProfesoresUseCase } from '../../application/identidad/casos-uso/listar-profesores.use-case';
import { EstadoCuenta } from '../../domain/identidad/estado-cuenta.enum';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { ErrorIdentidadExceptionFilter } from './error-identidad.filter';
import { RolesPermitidos } from './roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from './sesion-autenticada.guard';

export interface CrearProfesorBodyDto {
  nombre?: string;
  correo?: string;
  contrasenaInicial?: string;
}

export interface EditarProfesorBodyDto {
  nombre?: string;
  correo?: string;
}

export interface CambiarEstadoProfesorBodyDto {
  estado?: EstadoCuenta;
}

/**
 * Controlador de gestión de cuentas de profesores según HU-12 (CA-12.1 a CA-12.5).
 * Acceso exclusivo para cuentas con rol ADMINISTRADOR.
 */
@Controller('profesores')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.ADMINISTRADOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class ProfesoresController {
  constructor(
    private readonly listarProfesoresUseCase: ListarProfesoresUseCase,
    private readonly crearProfesorUseCase: CrearProfesorUseCase,
    private readonly editarProfesorUseCase: EditarProfesorUseCase,
    private readonly cambiarEstadoProfesorUseCase: CambiarEstadoProfesorUseCase,
  ) {}

  @Get()
  public async listar(@Req() req: RequestConSesion) {
    const actorId = req.sesionActiva!.cuenta.id;
    const profesores = await this.listarProfesoresUseCase.ejecutar(actorId);
    return { profesores };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  public async crear(@Body() body: CrearProfesorBodyDto, @Req() req: RequestConSesion) {
    const actorId = req.sesionActiva!.cuenta.id;
    const profesor = await this.crearProfesorUseCase.ejecutar({
      actorId,
      nombre: body?.nombre ?? '',
      correo: body?.correo ?? '',
      contrasenaInicial: body?.contrasenaInicial ?? '',
    });
    return { profesor };
  }

  @Put(':id')
  public async editar(
    @Param('id') profesorId: string,
    @Body() body: EditarProfesorBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const actorId = req.sesionActiva!.cuenta.id;
    const profesor = await this.editarProfesorUseCase.ejecutar({
      actorId,
      profesorId,
      nombre: body?.nombre ?? '',
      correo: body?.correo ?? '',
    });
    return { profesor };
  }

  @Patch(':id/estado')
  public async cambiarEstado(
    @Param('id') profesorId: string,
    @Body() body: CambiarEstadoProfesorBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const actorId = req.sesionActiva!.cuenta.id;
    const profesor = await this.cambiarEstadoProfesorUseCase.ejecutar({
      actorId,
      profesorId,
      nuevoEstado: body?.estado as EstadoCuenta,
    });
    return { profesor };
  }
}
