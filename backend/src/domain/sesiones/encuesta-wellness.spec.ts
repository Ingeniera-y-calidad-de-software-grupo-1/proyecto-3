import { EncuestaWellness } from './encuesta-wellness.vo';
import { ErrorDominioSesion } from './errores-sesion';

describe('EncuestaWellness (Value Object / Monitorización McLean et al. 2010)', () => {
  it('crea exitosamente una encuesta con valores válidos del 1 al 5', () => {
    const ahora = new Date('2026-11-02T10:00:00.000Z');
    const encuesta = EncuestaWellness.crear({
      fatiga: 5,
      calidadSueno: 4,
      dolorMuscular: 3,
      nivelEstres: 2,
      estadoAnimico: 1,
      registradaEn: ahora,
    });

    expect(encuesta.fatiga.valor).toBe(5);
    expect(encuesta.calidadSueno.valor).toBe(4);
    expect(encuesta.dolorMuscular.valor).toBe(3);
    expect(encuesta.nivelEstres.valor).toBe(2);
    expect(encuesta.estadoAnimico.valor).toBe(1);
    expect(encuesta.registradaEn).toEqual(ahora);
  });

  it('rechaza valores fuera del rango 1 a 5 o no enteros', () => {
    expect(() =>
      EncuestaWellness.crear({
        fatiga: 0,
        calidadSueno: 4,
        dolorMuscular: 3,
        nivelEstres: 2,
        estadoAnimico: 1,
      }),
    ).toThrow(ErrorDominioSesion);

    expect(() =>
      EncuestaWellness.crear({
        fatiga: 6,
        calidadSueno: 4,
        dolorMuscular: 3,
        nivelEstres: 2,
        estadoAnimico: 1,
      }),
    ).toThrow(/entre 1 y 5/);

    expect(() =>
      EncuestaWellness.crear({
        fatiga: 3.5,
        calidadSueno: 4,
        dolorMuscular: 3,
        nivelEstres: 2,
        estadoAnimico: 1,
      }),
    ).toThrow(/número entero/);
  });

  it('calcula puntaje total (5 a 25) y promedio (1.00 a 5.00) correctamente', () => {
    const optima = EncuestaWellness.crear({
      fatiga: 5,
      calidadSueno: 5,
      dolorMuscular: 5,
      nivelEstres: 5,
      estadoAnimico: 5,
    });
    expect(optima.calcularPuntajeTotal()).toBe(25);
    expect(optima.calcularPromedio()).toBe(5.0);
    expect(optima.determinarNivelAlerta()).toBe('VERDE');

    const critica = EncuestaWellness.crear({
      fatiga: 1,
      calidadSueno: 1,
      dolorMuscular: 1,
      nivelEstres: 1,
      estadoAnimico: 1,
    });
    expect(critica.calcularPuntajeTotal()).toBe(5);
    expect(critica.calcularPromedio()).toBe(1.0);
    expect(critica.determinarNivelAlerta()).toBe('ROJO');

    const moderada = EncuestaWellness.crear({
      fatiga: 3,
      calidadSueno: 3,
      dolorMuscular: 4,
      nivelEstres: 3,
      estadoAnimico: 3,
    });
    expect(moderada.calcularPuntajeTotal()).toBe(16);
    expect(moderada.calcularPromedio()).toBe(3.2);
    expect(moderada.determinarNivelAlerta()).toBe('AMARILLO');
  });

  it('clasifica alertas según los umbrales definidos', () => {
    // Promedio exactamente 4.0 -> VERDE
    const verdeLimite = EncuestaWellness.crear({
      fatiga: 4,
      calidadSueno: 4,
      dolorMuscular: 4,
      nivelEstres: 4,
      estadoAnimico: 4,
    });
    expect(verdeLimite.determinarNivelAlerta()).toBe('VERDE');

    // Promedio 2.6 -> AMARILLO (total 13)
    const amarilloInferior = EncuestaWellness.crear({
      fatiga: 3,
      calidadSueno: 3,
      dolorMuscular: 3,
      nivelEstres: 2,
      estadoAnimico: 2,
    });
    expect(amarilloInferior.calcularPromedio()).toBe(2.6);
    expect(amarilloInferior.determinarNivelAlerta()).toBe('AMARILLO');

    // Promedio 2.4 -> ROJO (total 12)
    const rojoSuperior = EncuestaWellness.crear({
      fatiga: 3,
      calidadSueno: 3,
      dolorMuscular: 2,
      nivelEstres: 2,
      estadoAnimico: 2,
    });
    expect(rojoSuperior.calcularPromedio()).toBe(2.4);
    expect(rojoSuperior.determinarNivelAlerta()).toBe('ROJO');
  });

  it('devuelve las descripciones textuales exactas de McLean et al. (2010)', () => {
    const encuesta = EncuestaWellness.crear({
      fatiga: 2,
      calidadSueno: 1,
      dolorMuscular: 4,
      nivelEstres: 5,
      estadoAnimico: 3,
    });

    const plano = encuesta.aObjetoPlano();
    expect(plano.fatigaTexto).toBe('Más cansado que lo normal');
    expect(plano.calidadSuenoTexto).toBe('Insomnio');
    expect(plano.dolorMuscularTexto).toBe('Bajo');
    expect(plano.nivelEstresTexto).toBe('Muy relajado');
    expect(plano.estadoAnimicoTexto).toBe('Menos interesado en distintas actividades');
  });

  it('reconstituye correctamente desde valores primitivos', () => {
    const fecha = new Date('2026-11-02T12:30:00.000Z');
    const reconstituida = EncuestaWellness.reconstituir({
      fatiga: 4,
      calidadSueno: 4,
      dolorMuscular: 5,
      nivelEstres: 3,
      estadoAnimico: 4,
      registradaEn: fecha,
    });

    expect(reconstituida.calcularPuntajeTotal()).toBe(20);
    expect(reconstituida.calcularPromedio()).toBe(4.0);
    expect(reconstituida.registradaEn).toEqual(fecha);
  });
});

