import { ErrorDominioAlumno } from '../../../domain/alumnos/errores-alumno';
import { RepositorioAlumno } from '../../../domain/alumnos/repositorio-alumno.interface';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { RepositorioEjercicio } from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { RepositorioSesionEntrenamiento } from '../../../domain/sesiones/repositorio-sesion-entrenamiento.interface';

export interface VistaEjercicioParaEvolucion {
  id: string;
  nombre: string;
  grupoMuscular: string;
  admiteCarga: boolean;
  convencionCarga: ConvencionCarga | null;
}

export class ListarEjerciciosEvolucionUseCase {
  constructor(
    private readonly repositorioCuenta: RepositorioCuenta,
    private readonly repositorioAlumno: RepositorioAlumno,
    private readonly repositorioEjercicio: RepositorioEjercicio,
    private readonly repositorioSesion: RepositorioSesionEntrenamiento,
  ) {}

  public async ejecutarParaAlumno(
    cuentaAlumnoAutenticadoId: string,
  ): Promise<VistaEjercicioParaEvolucion[]> {
    const cuenta = await this.repositorioCuenta.buscarPorId(cuentaAlumnoAutenticadoId);
    if (!cuenta || !cuenta.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuenta.rol !== RolCuenta.ALUMNO) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo los alumnos pueden listar ejercicios para su evolución.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorCuentaId(cuenta.id);
    if (!alumno) {
      throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'No se encontró el perfil de alumno.');
    }

    return this.obtenerListaUnificada(alumno.id);
  }

  public async ejecutarParaProfesor(
    profesorAutenticadoId: string,
    alumnoId: string,
  ): Promise<VistaEjercicioParaEvolucion[]> {
    const cuentaProfesor = await this.repositorioCuenta.buscarPorId(profesorAutenticadoId);
    if (!cuentaProfesor || !cuentaProfesor.estaActiva()) {
      throw new ErrorDominioIdentidad('NO_AUTORIZADO', 'Cuenta autenticada no activa.');
    }
    if (cuentaProfesor.rol !== RolCuenta.PROFESOR) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo los profesores pueden listar ejercicios de sus alumnos.',
      );
    }

    const alumno = await this.repositorioAlumno.buscarPorId(alumnoId);
    if (!alumno) {
      throw new ErrorDominioAlumno('ALUMNO_NO_ENCONTRADO', 'El alumno solicitado no existe.');
    }

    if (alumno.profesorResponsableId !== profesorAutenticadoId) {
      throw new ErrorDominioIdentidad(
        'ACCESO_PROHIBIDO',
        'Solo el profesor responsable actual puede listar los ejercicios del alumno.',
      );
    }

    return this.obtenerListaUnificada(alumno.id);
  }

  private async obtenerListaUnificada(alumnoId: string): Promise<VistaEjercicioParaEvolucion[]> {
    const mapa = new Map<string, VistaEjercicioParaEvolucion>();

    // 1. Agregar ejercicios que aparezcan en las sesiones del alumno (con su ficha histórica guardada)
    // Permite seleccionar ejercicios desactivados que tengan historial del alumno y conserva sus resultados históricos.
    const sesiones = await this.repositorioSesion.listarTodasFinalizadasPorAlumno(alumnoId);
    for (const sesion of sesiones) {
      for (const ej of sesion.ejercicios) {
        if (!mapa.has(ej.ejercicioId)) {
          mapa.set(ej.ejercicioId, {
            id: ej.ejercicioId,
            nombre: ej.fichaEjercicio.nombre,
            grupoMuscular: ej.fichaEjercicio.grupoMuscular,
            admiteCarga: ej.fichaEjercicio.admiteCarga,
            convencionCarga: ej.fichaEjercicio.convencionCarga,
          });
        }
      }
    }

    // 2. Agregar ejercicios del catálogo que el alumno aún no haya realizado
    const ejerciciosCatalogo = await this.repositorioEjercicio.buscarCatalogo();
    for (const ej of ejerciciosCatalogo) {
      if (!mapa.has(ej.id)) {
        mapa.set(ej.id, {
          id: ej.id,
          nombre: ej.nombre,
          grupoMuscular: ej.grupoMuscular,
          admiteCarga: ej.admiteCarga,
          convencionCarga: ej.convencionCarga,
        });
      }
    }

    return Array.from(mapa.values()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }
}
