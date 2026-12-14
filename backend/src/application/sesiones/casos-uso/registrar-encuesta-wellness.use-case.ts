import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { EncuestaWellness } from '../../../domain/sesiones/encuesta-wellness.vo';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import {
  VistaDetalleSesion,
  construirVistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoRegistrarEncuestaWellness {
  cuentaAlumnoAutenticadoId: string;
  sesionId: string;
  revisionEsperada?: number;
  fatiga: number;
  calidadSueno: number;
  dolorMuscular: number;
  nivelEstres: number;
  estadoAnimico: number;
}

export class RegistrarEncuestaWellnessUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoRegistrarEncuestaWellness): Promise<VistaDetalleSesion> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const sesionPreliminar = await ctx.repositorioSesionEntrenamiento.buscarPorId(
        comando.sesionId,
      );
      if (!sesionPreliminar) {
        throw new ErrorDominioSesion('SESION_NO_ENCONTRADA', 'La sesión solicitada no existe.');
      }

      // Jerarquía global de bloqueos: alumno -> cuentas -> sesión (previene deadlocks y carreras)
      await ctx.bloquearAlumno(sesionPreliminar.alumnoId);
      await ctx.bloquearCuentasEnOrden([comando.cuentaAlumnoAutenticadoId]);
      await ctx.bloquearSesionEntrenamiento(comando.sesionId);

      const cuenta = await ctx.repositorioCuenta.buscarPorId(comando.cuentaAlumnoAutenticadoId);
      if (!cuenta || !cuenta.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuenta.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo un alumno activo puede registrar su propia encuesta Wellness.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuenta.id);
      if (!alumno) {
        throw new ErrorDominioIdentidad(
          'CUENTA_NO_ENCONTRADA',
          'No se encontró la ficha de alumno asociada a la cuenta autenticada.',
        );
      }

      const sesion = await ctx.repositorioSesionEntrenamiento.buscarPorId(comando.sesionId);
      if (!sesion) {
        throw new ErrorDominioSesion('SESION_NO_ENCONTRADA', 'La sesión solicitada no existe.');
      }

      if (sesion.alumnoId !== alumno.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para registrar la encuesta Wellness en una sesión de otro alumno.',
        );
      }

      const instanteActual = this.relojSistema.ahora();
      const encuesta = EncuestaWellness.crear({
        fatiga: comando.fatiga,
        calidadSueno: comando.calidadSueno,
        dolorMuscular: comando.dolorMuscular,
        nivelEstres: comando.nivelEstres,
        estadoAnimico: comando.estadoAnimico,
        registradaEn: instanteActual,
      });

      sesion.registrarWellness(encuesta, {
        revisionEsperada: comando.revisionEsperada,
        fechaActualizacion: instanteActual,
      });

      await ctx.repositorioSesionEntrenamiento.guardar(sesion);

      return construirVistaDetalleSesion(sesion);
    });
  }
}
