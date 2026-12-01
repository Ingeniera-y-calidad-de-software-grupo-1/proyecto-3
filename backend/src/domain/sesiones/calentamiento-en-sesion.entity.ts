import { FichaEjercicio } from '../planes/ficha-ejercicio.vo';
import { OcurrenciaPlan } from '../planes/ocurrencia-plan.entity';
import { Prescripcion } from '../planes/prescripcion.vo';
import { ErrorDominioSesion } from './errores-sesion';

export interface PropiedadesCalentamientoEnSesion {
  id: string;
  ocurrenciaPlanId: string;
  ejercicioId: string;
  orden: number;
  fichaEjercicio: FichaEjercicio;
  prescripcion: Prescripcion;
  nota: string | null;
}

/**
 * Snapshot inmutable de un ejercicio de calentamiento dentro de una SesionEntrenamiento.
 *
 * Es únicamente informativo/de consulta:
 * - Se copia desde la ocurrencia publicada del día al iniciar la sesión (independiente de cambios posteriores en el catálogo).
 * - No genera series registrables, no requiere percepción final ni participa del semáforo de ejecución.
 */
export class CalentamientoEnSesion {
  public readonly id: string;
  public readonly ocurrenciaPlanId: string;
  public readonly ejercicioId: string;
  public readonly orden: number;
  public readonly fichaEjercicio: FichaEjercicio;
  public readonly prescripcion: Prescripcion;
  public readonly nota: string | null;

  private constructor(props: PropiedadesCalentamientoEnSesion) {
    this.id = props.id;
    this.ocurrenciaPlanId = props.ocurrenciaPlanId;
    this.ejercicioId = props.ejercicioId;
    this.orden = props.orden;
    this.fichaEjercicio = props.fichaEjercicio;
    this.prescripcion = props.prescripcion;
    this.nota = props.nota;
  }

  public static crearDesdeOcurrenciaPublicada(params: {
    id: string;
    ocurrencia: OcurrenciaPlan;
    orden: number;
  }): CalentamientoEnSesion {
    const idLimpio = (params.id ?? '').trim();
    if (!idLimpio) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'Todo ejercicio de calentamiento en sesión requiere identificador propio.',
      );
    }
    if (!params.ocurrencia.fichaPublicada || !params.ocurrencia.prescripcionPublicada) {
      throw new ErrorDominioSesion(
        'DATOS_SESION_INVALIDOS',
        'No se puede iniciar una sesión desde un ejercicio de calentamiento sin ficha ni prescripción publicada.',
      );
    }

    return new CalentamientoEnSesion({
      id: idLimpio,
      ocurrenciaPlanId: params.ocurrencia.id,
      ejercicioId: params.ocurrencia.ejercicioId,
      orden: params.orden,
      fichaEjercicio: params.ocurrencia.fichaPublicada,
      prescripcion: params.ocurrencia.prescripcionPublicada,
      nota: params.ocurrencia.notaCalentamiento,
    });
  }

  public static reconstruir(props: PropiedadesCalentamientoEnSesion): CalentamientoEnSesion {
    return new CalentamientoEnSesion(props);
  }
}
