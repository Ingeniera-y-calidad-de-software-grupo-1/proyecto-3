import { ErrorDominioSesion } from './errores-sesion';

export class PuntajeWellnessItem {
  private readonly _valor: number;

  private constructor(valor: number) {
    this._valor = valor;
  }

  public static esValido(valor: unknown): valor is number {
    return typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= 5;
  }

  public static crear(valor: unknown, nombreCampo = 'puntaje wellness'): PuntajeWellnessItem {
    if (!this.esValido(valor)) {
      throw new ErrorDominioSesion(
        'PUNTAJE_WELLNESS_INVALIDO',
        `El valor de ${nombreCampo} debe ser un número entero entre 1 y 5 (recibido: ${String(valor)}).`,
      );
    }
    return new PuntajeWellnessItem(valor);
  }

  public get valor(): number {
    return this._valor;
  }
}
