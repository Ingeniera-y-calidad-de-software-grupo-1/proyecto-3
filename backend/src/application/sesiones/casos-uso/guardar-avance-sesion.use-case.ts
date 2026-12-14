import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioSesion } from '../../../domain/sesiones/errores-sesion';
import {
  VistaDetalleSesion,
  construirVistaDetalleSesion,
} from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { EntradaEjercicioAvance } from '../../../domain/sesiones/sesion-entrenamiento.entity';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoGuardarAvanceSesion {
  cuentaAlumnoAutenticadoId: string;
  sesionId: string;
  revisionEsperada: number;
  ejercicios: EntradaEjercicioAvance[];
}

/**
 * Caso de uso HU-07 (MCA-07.1, MCA-07.2, MCA-06.5, MR-12, MR-13, MR-17, DOC-03-DOM §9):
 * Persiste el avance de series y percepciones de la sesión en curso del alumno autenticado y activo,
 * validando control de revisión (`revisionEsperada`) para evitar sobrescrituras silenciosas.
 */
export class GuardarAvanceSesionUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoGuardarAvanceSesion): Promise<VistaDetalleSesion> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const sesionPreliminar = await ctx.repositorioSesionEntrenamiento.buscarPorId(
        comando.sesionId,
      );
      if (!sesionPreliminar) {
        throw new ErrorDominioSesion(
          'SESION_NO_ENCONTRADA',
          'La sesión de entrenamiento solicitada no existe.',
        );
      }

      // Jerarquía global de bloqueos: alumno -> cuentas -> sesión
      await ctx.bloquearAlumno(sesionPreliminar.alumnoId);
      await ctx.bloquearCuentasEnOrden([comando.cuentaAlumnoAutenticadoId]);
      await ctx.bloquearSesionEntrenamiento(comando.sesionId);

      const sesion = await ctx.repositorioSesionEntrenamiento.buscarPorId(comando.sesionId);
      if (!sesion) {
        throw new ErrorDominioSesion(
          'SESION_NO_ENCONTRADA',
          'La sesión de entrenamiento solicitada no existe.',
        );
      }

      const cuenta = await ctx.repositorioCuenta.buscarPorId(comando.cuentaAlumnoAutenticadoId);
      if (!cuenta || !cuenta.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuenta.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo el alumno titular puede registrar el avance de su entrenamiento.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuenta.id);
      if (!alumno || sesion.alumnoId !== alumno.id) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No tenés permiso para modificar una sesión de entrenamiento de otro alumno.',
        );
      }

      sesion.guardarAvance({
        revisionEsperada: comando.revisionEsperada,
        ejercicios: comando.ejercicios,
        fechaActualizacion: this.relojSistema.ahora(),
      });

      await ctx.repositorioSesionEntrenamiento.guardar(sesion);

      return construirVistaDetalleSesion(sesion);
    });
  }
}
