import { MedicionCorporal } from './medicion-corporal.entity';

export const REPOSITORIO_MEDICION = Symbol('REPOSITORIO_MEDICION');

export interface VistaMedicionCorporal {
  id: string;
  alumnoId: string;
  fecha: string;
  pesoKg: number;
  pesoTexto: string;
  creadaEn: Date;
  actualizadaEn: Date;
}

export function construirVistaMedicionCorporal(medicion: MedicionCorporal): VistaMedicionCorporal {
  return {
    id: medicion.id,
    alumnoId: medicion.alumnoId,
    fecha: medicion.fecha,
    pesoKg: medicion.peso.valor,
    pesoTexto: medicion.peso.toString(),
    creadaEn: medicion.creadaEn,
    actualizadaEn: medicion.actualizadaEn,
  };
}

export interface FiltroPeriodoMediciones {
  alumnoId: string;
  inicio?: string;
  fin?: string;
}

export interface RepositorioMedicion {
  guardar(medicion: MedicionCorporal): Promise<void>;
  buscarPorId(id: string): Promise<MedicionCorporal | null>;
  buscarPorAlumnoYFecha(alumnoId: string, fecha: string): Promise<MedicionCorporal | null>;
  listarPorAlumnoYPeriodo(filtro: FiltroPeriodoMediciones): Promise<MedicionCorporal[]>;
  eliminar(id: string): Promise<void>;
  contarPorAlumnoYFecha(alumnoId: string, fecha: string, excluirId?: string): Promise<number>;
}
