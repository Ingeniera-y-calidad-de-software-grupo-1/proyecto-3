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
import { CambiarEstadoAlumnoPropioUseCase } from '../../application/alumnos/casos-uso/cambiar-estado-alumno-propio.use-case';
import { CrearAlumnoUseCase } from '../../application/alumnos/casos-uso/crear-alumno.use-case';
import { EditarAlumnoPropioUseCase } from '../../application/alumnos/casos-uso/editar-alumno-propio.use-case';
import { ListarAlumnosPropiosUseCase } from '../../application/alumnos/casos-uso/listar-alumnos-propios.use-case';
import { ObtenerAlumnoPropioUseCase } from '../../application/alumnos/casos-uso/obtener-alumno-propio.use-case';
import { EstadoCuenta } from '../../domain/identidad/estado-cuenta.enum';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

export interface CrearAlumnoBodyDto {
  nombre?: string;
  correo?: string;
  contrasenaInicial?: string;
}

export interface EditarAlumnoBodyDto {
  nombre?: string;
  correo?: string;
}

export interface CambiarEstadoAlumnoBodyDto {
  estado?: EstadoCuenta;
}

/**
 * Controlador de gestión de alumnos propios del profesor según HU-02 (MCA-02.1 a MCA-02.5).
 * Acceso exclusivo para cuentas con rol PROFESOR.
 * Nunca acepta otro profesor responsable enviado en el cuerpo de la solicitud.
 */
@Controller('alumnos')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.PROFESOR)
@UseFilters(ErrorIdentidadExceptionFilter)
export class AlumnosProfesorController {
  constructor(
    private readonly crearAlumnoUseCase: CrearAlumnoUseCase,
    private readonly listarAlumnosPropiosUseCase: ListarAlumnosPropiosUseCase,
    private readonly obtenerAlumnoPropioUseCase: ObtenerAlumnoPropioUseCase,
    private readonly editarAlumnoPropioUseCase: EditarAlumnoPropioUseCase,
    private readonly cambiarEstadoAlumnoPropioUseCase: CambiarEstadoAlumnoPropioUseCase,
  ) {}

  @Get()
  public async listarPropios(@Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const alumnos = await this.listarAlumnosPropiosUseCase.ejecutar(profesorId);
    return { alumnos };
  }

  @Get(':id')
  public async obtenerPropio(@Param('id') alumnoId: string, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const alumno = await this.obtenerAlumnoPropioUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      alumnoId,
    });
    return { alumno };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  public async crear(@Body() body: CrearAlumnoBodyDto, @Req() req: RequestConSesion) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const alumno = await this.crearAlumnoUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      nombre: body?.nombre ?? '',
      correo: body?.correo ?? '',
      contrasenaInicial: body?.contrasenaInicial ?? '',
    });
    return { alumno };
  }

  @Put(':id')
  public async editar(
    @Param('id') alumnoId: string,
    @Body() body: EditarAlumnoBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const alumno = await this.editarAlumnoPropioUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      alumnoId,
      nombre: body?.nombre ?? '',
      correo: body?.correo ?? '',
    });
    return { alumno };
  }

  @Patch(':id/estado')
  public async cambiarEstado(
    @Param('id') alumnoId: string,
    @Body() body: CambiarEstadoAlumnoBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const profesorId = req.sesionActiva!.cuenta.id;
    const alumno = await this.cambiarEstadoAlumnoPropioUseCase.ejecutar({
      profesorAutenticadoId: profesorId,
      alumnoId,
      nuevoEstado: body?.estado as EstadoCuenta,
    });
    return { alumno };
  }
}
