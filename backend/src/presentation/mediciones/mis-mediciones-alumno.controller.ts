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
  Query,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { EditarMedicionCorporalUseCase } from '../../application/mediciones/casos-uso/editar-medicion-corporal.use-case';
import { EliminarMedicionCorporalUseCase } from '../../application/mediciones/casos-uso/eliminar-medicion-corporal.use-case';
import { ListarMisMedicionesAlumnoUseCase } from '../../application/mediciones/casos-uso/listar-mis-mediciones-alumno.use-case';
import { RegistrarMedicionCorporalUseCase } from '../../application/mediciones/casos-uso/registrar-medicion-corporal.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { VistaMedicionCorporal } from '../../domain/mediciones/repositorio-medicion.interface';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

export interface RegistrarOEditarMedicionBodyDto {
  fecha?: string;
  pesoKg?: number;
}

/**
 * Controlador para la gestión de mediciones de peso corporal por el alumno autenticado (HU-08, MR-15).
 */
@Controller('mis-mediciones')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.ALUMNO)
@UseFilters(ErrorIdentidadExceptionFilter)
export class MisMedicionesAlumnoController {
  constructor(
    private readonly registrarMedicionUseCase: RegistrarMedicionCorporalUseCase,
    private readonly editarMedicionUseCase: EditarMedicionCorporalUseCase,
    private readonly eliminarMedicionUseCase: EliminarMedicionCorporalUseCase,
    private readonly listarMisMedicionesUseCase: ListarMisMedicionesAlumnoUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  public async registrar(
    @Req() req: RequestConSesion,
    @Body() body: RegistrarOEditarMedicionBodyDto,
  ): Promise<VistaMedicionCorporal> {
    return this.registrarMedicionUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: req.sesionActiva!.cuenta.id,
      fecha: body.fecha ?? '',
      pesoKg: body.pesoKg as number,
    });
  }

  @Get()
  public async listar(
    @Req() req: RequestConSesion,
    @Query('inicio') inicio?: string,
    @Query('fin') fin?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ): Promise<VistaMedicionCorporal[]> {
    return this.listarMisMedicionesUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: req.sesionActiva!.cuenta.id,
      inicio: inicio ?? desde,
      fin: fin ?? hasta,
    });
  }

  @Put(':id')
  public async editar(
    @Req() req: RequestConSesion,
    @Param('id') id: string,
    @Body() body: RegistrarOEditarMedicionBodyDto,
  ): Promise<VistaMedicionCorporal> {
    return this.editarMedicionUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: req.sesionActiva!.cuenta.id,
      medicionId: id,
      fecha: body.fecha ?? '',
      pesoKg: body.pesoKg as number,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async eliminar(@Req() req: RequestConSesion, @Param('id') id: string): Promise<void> {
    await this.eliminarMedicionUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: req.sesionActiva!.cuenta.id,
      medicionId: id,
    });
  }
}
