import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import {
  construirVistaMedicionCorporal,
  RepositorioMedicion,
  VistaMedicionCorporal,
} from '../../../domain/mediciones/repositorio-medicion.interface';
import { esFechaCalendarioValida } from '../../../domain/planes/fecha-argentina.util';

export interface ParametrosListarMedicionesAlumnoProfesor {
  profesorAutenticadoId: string;
  alumnoId: string;
  inicio?: string;
  fin?: string;
}

/**
 * Caso de uso HU-08 (CA-08.5, MR-01, MR-15):
 * Permite al profesor responsable actual consultar las mediciones de peso corporal de su alumno asignado
 * en modo solo lectura (no permite modificarlas ni eliminarlas).
 * Administradores y otros profesores no tienen acceso.
 */
export class ListarMedicionesAlumnoProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioMedicion: RepositorioMedicion,
  ) {}

  public async ejecutar(
    params: ParametrosListarMedicionesAlumnoProfesor,
  ): Promise<VistaMedicionCorporal[]> {
    const cuentaProfesor = await this.repositorioCuenta.buscarPorId(params.profesorAutenticadoId);
    if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo los profesores pueden consultar mediciones de alumnos.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorId(params.alumnoId);
    if (!alumno) {
      throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno solicitado no existe.');
    }

    if (alumno.profesorResponsableId !== params.profesorAutenticadoId) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el profesor responsable actual tiene permiso para consultar las mediciones del alumno.',
      );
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
