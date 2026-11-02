export enum EstadoSesion {
  EN_CURSO = 'EN_CURSO',
  FINALIZADA = 'FINALIZADA',
  CANCELADA = 'CANCELADA',
}

export function esEstadoSesionValido(valor: unknown): valor is EstadoSesion {
  return (
    valor === EstadoSesion.EN_CURSO ||
    valor === EstadoSesion.FINALIZADA ||
    valor === EstadoSesion.CANCELADA
  );
}
