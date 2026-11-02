export enum EstadoSerie {
  PENDIENTE = 'PENDIENTE',
  REALIZADA = 'REALIZADA',
  OMITIDA = 'OMITIDA',
}

export function esEstadoSerieValido(valor: unknown): valor is EstadoSerie {
  return (
    valor === EstadoSerie.PENDIENTE ||
    valor === EstadoSerie.REALIZADA ||
    valor === EstadoSerie.OMITIDA
  );
}
