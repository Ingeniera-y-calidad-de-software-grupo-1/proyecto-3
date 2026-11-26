export enum PercepcionEsfuerzo {
  FACIL = 'FACIL',
  ADECUADA = 'ADECUADA',
  DIFICIL = 'DIFICIL',
  NO_COMPLETADO = 'NO_COMPLETADO',
}

export function esPercepcionEsfuerzoValida(valor: unknown): valor is PercepcionEsfuerzo {
  return (
    valor === PercepcionEsfuerzo.FACIL ||
    valor === PercepcionEsfuerzo.ADECUADA ||
    valor === PercepcionEsfuerzo.DIFICIL ||
    valor === PercepcionEsfuerzo.NO_COMPLETADO
  );
}
