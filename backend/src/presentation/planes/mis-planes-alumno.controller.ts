import { Controller, Get, Param, Req, UseFilters, UseGuards } from '@nestjs/common';
import { ListarMisPlanesAlumnoUseCase } from '../../application/planes/casos-uso/listar-mis-planes-alumno.use-case';
import { ObtenerMiPlanPublicadoUseCase } from '../../application/planes/casos-uso/obtener-mi-plan-publicado.use-case';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import { ErrorIdentidadExceptionFilter } from '../identidad/error-identidad.filter';
import { RolesPermitidos } from '../identidad/roles-permitidos.decorator';
import { RequestConSesion, SesionAutenticadaGuard } from '../identidad/sesion-autenticada.guard';

/**
 * Controlador de consulta de planes publicados para el alumno autenticado
 * según HU-06 (MCA-06.1 a MCA-06.3, MCA-04.1, MR-01, MR-10, MR-11).
 *
 * Alcance estricto de este bloque:
 * - Permite consultar la lista de planes publicados propios y abrir el detalle de un plan,
 *   sus días y sus ejercicios con video bajo demanda.
 * - Nunca expone borradores ni crea sesiones de entrenamiento.
 */
@Controller('mis-planes')
@UseGuards(SesionAutenticadaGuard)
@RolesPermitidos(RolCuenta.ALUMNO)
@UseFilters(ErrorIdentidadExceptionFilter)
export class MisPlanesAlumnoController {
  constructor(
    private readonly listarMisPlanesAlumnoUseCase: ListarMisPlanesAlumnoUseCase,
    private readonly obtenerMiPlanPublicadoUseCase: ObtenerMiPlanPublicadoUseCase,
  ) {}

  @Get()
  public async listarMisPlanes(@Req() req: RequestConSesion) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    return this.listarMisPlanesAlumnoUseCase.ejecutar(cuentaAlumnoId);
  }

  @Get(':planId')
  public async obtenerMiPlan(@Param('planId') planId: string, @Req() req: RequestConSesion) {
    const cuentaAlumnoId = req.sesionActiva!.cuenta.id;
    const plan = await this.obtenerMiPlanPublicadoUseCase.ejecutar({
      cuentaAlumnoAutenticadoId: cuentaAlumnoId,
      planId,
    });
    return { plan };
  }
}
