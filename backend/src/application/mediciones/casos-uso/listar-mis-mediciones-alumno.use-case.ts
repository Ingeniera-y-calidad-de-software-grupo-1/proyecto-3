import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import {
  construirVistaMedicionCorporal,
  RepositorioMedicion,
  VistaMedicionCorporal,
} from '../../../domain/mediciones/repositorio-medicion.interface';
import { esFechaCalendarioValida } from '../../../domain/planes/fecha-argentina.util';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';

export interface ParametrosListarMisMediciones {
  cuentaAlumnoAutenticadoId: string;
  inicio?: string;
  fin?: string;
}

/**
 * Caso de uso HU-08 y HU-09 (CA-08.1, CA-09.2, MR-15, MR-16):
 * Lista las mediciones corporales del alumno autenticado, ordenadas por fecha ascendente.
 * Admite filtro de intervalo [inicio, fin] con extremos incluidos.
 */
export class ListarMisMedicionesAlumnoUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioMedicion: RepositorioMedicion,
  ) {}

  public async ejecutar(params: ParametrosListarMisMediciones): Promise<VistaMedicionCorporal[]> {
    const cuenta = await this.repositorioCuenta.buscarPorId(params.cuentaAlumnoAutenticadoId);
    if (!cuenta || !cuenta.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuenta.rol !== RolCuenta.ALUMNO) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo los alumnos pueden consultar sus propias mediciones.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorCuentaId(cuenta.id);
    if (!alumno) {
      throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'No se encontró el perfil de alumno.');
    }

    const inicioLimpio = params.inicio ? params.inicio.trim() : undefined;
    const finLimpio = params.fin ? params.fin.trim() : undefined;

    if (inicioLimpio && !esFechaCalendarioValida(inicioLimpio)) {
      throw new ErrorDominioMedicion(
        'FECHA_INVALIDA',
        'La fecha de inicio debe tener formato AAAA-MM-DD.',
      );
    }
    if (finLimpio && !esFechaCalendarioValida(finLimpio)) {
      throw new ErrorDominioMedicion(
        'FECHA_INVALIDA',
        'La fecha de fin debe tener formato AAAA-MM-DD.',
      );
    }

    if (inicioLimpio && finLimpio && inicioLimpio > finLimpio) {
      throw new ErrorDominioMedicion(
        'FECHA_INVALIDA',
        'La fecha de inicio no puede ser posterior a la fecha de fin.',
      );
    }

    const mediciones = await this.repositorioMedicion.listarPorAlumnoYPeriodo({
      alumnoId: alumno.id,
      inicio: inicioLimpio,
      fin: finLimpio,
    });

    return mediciones.map((m) => construirVistaMedicionCorporal(m));
  }
}
