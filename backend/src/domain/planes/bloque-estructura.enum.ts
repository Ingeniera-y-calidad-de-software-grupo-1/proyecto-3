export const BloqueEstructura = {
  E1: 'E1',
  E2: 'E2',
  E3: 'E3',
} as const;

export type BloqueEstructura = (typeof BloqueEstructura)[keyof typeof BloqueEstructura];

export const BLOQUES_ESTRUCTURA_VALIDOS: readonly BloqueEstructura[] = ['E1', 'E2', 'E3'] as const;

export function esBloqueEstructuraValido(valor: unknown): valor is BloqueEstructura {
  return (
    typeof valor === 'string' && (BLOQUES_ESTRUCTURA_VALIDOS as readonly string[]).includes(valor)
  );
}
