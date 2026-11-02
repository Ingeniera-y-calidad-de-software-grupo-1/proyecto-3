import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import { PesoCorporalKg } from '../../../domain/mediciones/peso-corporal-kg.vo';
import {
  construirVistaMedicionCorporal,
  VistaMedicionCorporal,
} from '../../../domain/mediciones/repositorio-medicion.interface';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoEditarMedicion {
  cuentaAlumnoAutenticadoId: string;
  medicionId: string;
  fecha: string;
  pesoKg: number;
}

/**
 * Caso de uso HU-08 (CA-08.4, MR-15, MR-17):
 * Permite a un alumno activo corregir el peso o la fecha de una medición propia.
 *
 * Invariantes:
 * - Titularidad exclusiva del alumno sobre la medición.
 * - Validación de nueva fecha no futura y peso positivo finito hasta 2 decimales.
 * - Si la fecha cambia, valida que no colisione con otra medición del mismo alumno.
 */
export class EditarMedicionCorporalUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoEditarMedicion): Promise<VistaMedicionCorporal> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const cuenta = await ctx.repositorioCuenta.buscarPorId(comando.cuentaAlumnoAutenticadoId);
      if (!cuenta || !cuenta.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuenta.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo los alumnos activos pueden editar sus propias mediciones de peso.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuenta.id);
      if (!alumno) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'No se encontró el perfil de alumno.');
      }

      const medicion = await ctx.repositorioMedicion.buscarPorId(comando.medicionId);
      if (!medicion) {
        throw new ErrorDominioMedicion(
          'MEDICION_NO_ENCONTRADA',
          'La medición especificada no existe.',
        );
      }

      if (medicion.alumnoId !== alumno.id) {
        throw new ErrorDominioMedicion(
          'PERMISO_DENEGADO',
          'No podés modificar mediciones que pertenecen a otro alumno.',
        );
      }

      const fechaHoy = obtenerFechaLocalArgentina(this.relojSistema.ahora());
      const fechaLimpia = (comando.fecha ?? '').trim();

      // Si la fecha cambia, verificar que no colisione con otra medición del alumno (CA-08.4)
      if (fechaLimpia !== medicion.fecha) {
        const duplicadas = await ctx.repositorioMedicion.contarPorAlumnoYFecha(
          alumno.id,
          fechaLimpia,
          medicion.id,
        );
        if (duplicadas > 0) {
          throw new ErrorDominioMedicion(
            'MEDICION_DUPLICADA',
            'Ya existe otra medición registrada para esa fecha. La corrección no puede producir duplicados.',
          );
        }
      }

      const pesoVo = PesoCorporalKg.crear(comando.pesoKg);
      medicion.corregir({
        fecha: fechaLimpia,
        peso: pesoVo,
        fechaHoyArgentina: fechaHoy,
        instanteActual: this.relojSistema.ahora(),
      });

      try {
        await ctx.repositorioMedicion.guardar(medicion);
      } catch (err: unknown) {
        const mensajeErr = err instanceof Error ? err.message : String(err);
        if (
          mensajeErr.includes('ER_DUP_ENTRY') ||
          mensajeErr.includes('uq_mediciones_alumno_fecha')
        ) {
          throw new ErrorDominioMedicion(
            'MEDICION_DUPLICADA',
            'Ya existe otra medición registrada para esa fecha.',
          );
        }
        throw err;
      }

      return construirVistaMedicionCorporal(medicion);
    });
  }
}
