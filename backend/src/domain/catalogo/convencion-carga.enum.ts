/**
 * Convención de representación de carga externa en kg (MR-04, DOC-03-DOM §1.4 / §5).
 */
export enum ConvencionCarga {
  TOTAL = 'TOTAL',
  POR_MANCUERNA = 'POR_MANCUERNA',
  MAQUINA = 'MAQUINA',
}

export function esConvencionCargaValida(valor: unknown): valor is ConvencionCarga {
  return (
    valor === ConvencionCarga.TOTAL ||
    valor === ConvencionCarga.POR_MANCUERNA ||
    valor === ConvencionCarga.MAQUINA
  );
}
