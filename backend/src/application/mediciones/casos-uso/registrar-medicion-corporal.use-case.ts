import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import { MedicionCorporal } from '../../../domain/mediciones/medicion-corporal.entity';
import { PesoCorporalKg } from '../../../domain/mediciones/peso-corporal-kg.vo';
import {
  construirVistaMedicionCorporal,
  VistaMedicionCorporal,
} from '../../../domain/mediciones/repositorio-medicion.interface';
import { obtenerFechaLocalArgentina } from '../../../domain/planes/fecha-argentina.util';
import { GeneradorIdentidad } from '../../identidad/contratos/generador-identidad.interface';
import { RelojSistema } from '../../identidad/contratos/reloj-sistema.interface';
import { UnidadDeTrabajo } from '../../identidad/contratos/unidad-de-trabajo.interface';

export interface ComandoRegistrarMedicion {
  cuentaAlumnoAutenticadoId: string;
  fecha: string;
  pesoKg: number;
}

/**
 * Caso de uso HU-08 (CA-08.1, CA-08.2, CA-08.3, MR-15, MR-17, DOC-03-DOM §4.3 / §9):
 * Permite a un alumno activo registrar una nueva medición de peso corporal.
 *
 * Invariantes:
 * - Cuenta activa con rol ALUMNO.
 * - Fecha en formato local AAAA-MM-DD, no futura respecto a America/Argentina/Buenos_Aires.
 * - Peso corporal > 0 con hasta dos decimales (PesoCorporalKg).
 * - Una sola medición por alumno y fecha: si ya existe una para esa fecha, rechaza con
 *   MEDICION_DUPLICADA y mensaje ofreciendo editar la existente.
 * - No requiere un plan activo ni sesión previa (MR-15).
 */
export class RegistrarMedicionCorporalUseCase {
  constructor(
    private readonly unidadDeTrabajo: UnidadDeTrabajo,
    private readonly generadorId: GeneradorIdentidad,
    private readonly relojSistema: RelojSistema,
  ) {}

  public async ejecutar(comando: ComandoRegistrarMedicion): Promise<VistaMedicionCorporal> {
    return this.unidadDeTrabajo.ejecutarEnTransaccion(async (ctx) => {
      const cuenta = await ctx.repositorioCuenta.buscarPorId(comando.cuentaAlumnoAutenticadoId);
      if (!cuenta || !cuenta.estaActiva()) {
        throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
      }
      if (cuenta.rol !== RolCuenta.ALUMNO) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'Solo los alumnos activos pueden registrar sus propias mediciones de peso.',
        );
      }

      const alumno = await ctx.repositorioAlumno.buscarPorCuentaId(cuenta.id);
      if (!alumno) {
        throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'No se encontró el perfil de alumno.');
      }

      const fechaHoy = obtenerFechaLocalArgentina(this.relojSistema.ahora());
      const fechaLimpia = (comando.fecha ?? '').trim();

      // Verificar unicidad alumno + fecha antes de crear
      const medicionExistente = await ctx.repositorioMedicion.buscarPorAlumnoYFecha(
        alumno.id,
        fechaLimpia,
      );
      if (medicionExistente) {
        throw new ErrorDominioMedicion(
          'MEDICION_DUPLICADA',
          'Ya existe una medición registrada para esta fecha. Podés editar la medición existente.',
        );
      }

      const pesoVo = PesoCorporalKg.crear(comando.pesoKg);
      const nuevaMedicion = MedicionCorporal.crear({
        id: this.generadorId.generarUuid(),
        alumnoId: alumno.id,
        fecha: fechaLimpia,
        peso: pesoVo,
        fechaHoyArgentina: fechaHoy,
        creadaEn: this.relojSistema.ahora(),
      });

      try {
        await ctx.repositorioMedicion.guardar(nuevaMedicion);
      } catch (err: unknown) {
        const mensajeErr = err instanceof Error ? err.message : String(err);
        if (
          mensajeErr.includes('ER_DUP_ENTRY') ||
          mensajeErr.includes('uq_mediciones_alumno_fecha')
        ) {
          throw new ErrorDominioMedicion(
            'MEDICION_DUPLICADA',
            'Ya existe una medición registrada para esta fecha. Podés editar la medición existente.',
          );
        }
        throw err;
      }

      return construirVistaMedicionCorporal(nuevaMedicion);
    });
  }
}
