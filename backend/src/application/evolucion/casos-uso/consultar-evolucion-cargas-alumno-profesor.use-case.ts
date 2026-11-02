import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { RepositorioEjercicio } from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import {
  CalculadorEvolucionCargas,
  ResultadoEvolucionCargas,
} from '../../../domain/sesiones/calculador-evolucion-cargas.service';
import { RepositorioSesionEntrenamiento } from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';
import { esFechaCalendarioValida } from '../../../domain/planes/fecha-argentina.util';

export interface ParametrosConsultarEvolucionCargasAlumnoProfesor {
  profesorAutenticadoId: string;
  alumnoId: string;
  ejercicioId: string;
  inicio?: string;
  fin?: string;
}

/**
 * Caso de uso HU-09 (CA-09.3 a CA-09.5, MR-01, MR-03, MR-16):
 * Permite al profesor responsable actual consultar la evolución de cargas de su alumno asignado.
 */
export class ConsultarEvolucionCargasAlumnoProfesorUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioEjercicio: RepositorioEjercicio,
    private readonly repositorioSesion: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutar(
    params: ParametrosConsultarEvolucionCargasAlumnoProfesor,
  ): Promise<ResultadoEvolucionCargas> {
    const cuentaProfesor = await this.repositorioCuenta.buscarPorId(params.profesorAutenticadoId);
    if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo los profesores pueden consultar la evolución de sus alumnos.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorId(params.alumnoId);
    if (!alumno) {
      throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno solicitado no existe.');
    }

    if (alumno.profesorResponsableId !== params.profesorAutenticadoId) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el profesor responsable actual tiene permiso para consultar la evolución del alumno.',
      );
    }

    const ejercicioIdLimpio = (params.ejercicioId ?? '').trim();
    if (!ejercicioIdLimpio) {
      throw new ErrorDominioMedicion(
        'DATOS_MEDICION_INVALIDOS',
        'El identificador del ejercicio es obligatorio para consultar evolución de cargas.',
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

    const sesionesFinalizadas = await this.repositorioSesion.listarTodasFinalizadasPorAlumno(
      alumno.id,
    );

    let nombreEjercicio = '';
    let admiteCarga = false;
    let convencionCarga = null;
    let encontradoEnHistorial = false;

    for (const sesion of sesionesFinalizadas) {
      const oc = sesion.ejercicios.find((e) => e.ejercicioId === ejercicioIdLimpio);
      if (oc) {
        nombreEjercicio = oc.fichaEjercicio.nombre;
        admiteCarga = oc.fichaEjercicio.admiteCarga;
        convencionCarga = oc.fichaEjercicio.convencionCarga;
        encontradoEnHistorial = true;
        break;
      }
    }

    if (!encontradoEnHistorial) {
      const ejercicioCatalogo = await this.repositorioEjercicio.buscarPorId(ejercicioIdLimpio);
      if (ejercicioCatalogo) {
        nombreEjercicio = ejercicioCatalogo.nombre;
        admiteCarga = ejercicioCatalogo.admiteCarga;
        convencionCarga = ejercicioCatalogo.convencionCarga;
      } else {
        nombreEjercicio = 'Ejercicio no encontrado';
        admiteCarga = false;
      }
    }

    return CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioIdLimpio,
      admiteCarga,
      nombreEjercicio,
      convencionCarga,
      sesiones: sesionesFinalizadas,
      filtroInicio: inicioLimpio,
      filtroFin: finLimpio,
    });
  }
}
