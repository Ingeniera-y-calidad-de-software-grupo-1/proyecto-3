export enum PercepcionEsfuerzo {
  FACIL = 'FACIL',
  ADECUADA = 'ADECUADA',
  DIFICIL = 'DIFICIL',
}

export function esPercepcionEsfuerzoValida(valor: unknown): valor is PercepcionEsfuerzo {
  return (
    valor === PercepcionEsfuerzo.FACIL ||
    valor === PercepcionEsfuerzo.ADECUADA ||
    valor === PercepcionEsfuerzo.DIFICIL
  );
}
