import { ErrorDominioMedicion } from './errores-medicion';
import { MedicionCorporal } from './medicion-corporal.entity';
import { PesoCorporalKg } from './peso-corporal-kg.vo';

describe('Dominio MedicionCorporal y PesoCorporalKg (HU-08, MR-15, DOC-02-HU §CA-08.1..CA-08.4)', () => {
  describe('PesoCorporalKg', () => {
    it('crea correctamente pesos positivos finitos con hasta 2 decimales', () => {
      const p1 = PesoCorporalKg.crear(75.5);
      expect(p1.valor).toBe(75.5);
      expect(p1.centesimas).toBe(7550);
      expect(p1.toFixed(2)).toBe('75.50');
      expect(p1.toString()).toBe('75.50 kg');

      const p2 = PesoCorporalKg.crear(80);
      expect(p2.valor).toBe(80);
      expect(p2.toString()).toBe('80.00 kg');

      const p3 = PesoCorporalKg.crear(0.01);
      expect(p3.valor).toBe(0.01);
    });

    it('rechaza peso cero según MR-15', () => {
      expect(() => PesoCorporalKg.crear(0)).toThrow(ErrorDominioMedicion);
      expect(() => PesoCorporalKg.crear(0)).toThrow(/estrictamente mayor a cero/);
    });

    it('rechaza pesos negativos', () => {
      expect(() => PesoCorporalKg.crear(-1)).toThrow(ErrorDominioMedicion);
      expect(() => PesoCorporalKg.crear(-75.5)).toThrow(/estrictamente mayor a cero/);
    });

    it('rechaza entradas no numéricas, NaN o infinitos', () => {
      expect(() => PesoCorporalKg.crear('75.5')).toThrow(ErrorDominioMedicion);
      expect(() => PesoCorporalKg.crear(NaN)).toThrow(ErrorDominioMedicion);
      expect(() => PesoCorporalKg.crear(Infinity)).toThrow(ErrorDominioMedicion);
      expect(() => PesoCorporalKg.crear(null)).toThrow(ErrorDominioMedicion);
    });

    it('rechaza valores con más de dos decimales sin redondear (CA-08.2)', () => {
      expect(() => PesoCorporalKg.crear(75.125)).toThrow(ErrorDominioMedicion);
      expect(() => PesoCorporalKg.crear(75.125)).toThrow(/dos decimales sin redondeo/);
      expect(() => PesoCorporalKg.crear(80.001)).toThrow(/dos decimales sin redondeo/);
    });

    it('rechaza valores que superen el límite máximo permitido', () => {
      expect(() => PesoCorporalKg.crear(1000)).toThrow(ErrorDominioMedicion);
    });
  });

  describe('MedicionCorporal', () => {
    const fechaHoy = '2026-10-31';

    it('crea una medición válida para el día de hoy o una fecha pasada (CA-08.1)', () => {
      const peso = PesoCorporalKg.crear(75.5);
      const medicion = MedicionCorporal.crear({
        id: 'med-01',
        alumnoId: 'alum-01',
        fecha: '2026-10-31',
        peso,
        fechaHoyArgentina: fechaHoy,
      });

      expect(medicion.id).toBe('med-01');
      expect(medicion.alumnoId).toBe('alum-01');
      expect(medicion.fecha).toBe('2026-10-31');
      expect(medicion.peso.valor).toBe(75.5);

      const medicionPasada = MedicionCorporal.crear({
        id: 'med-02',
        alumnoId: 'alum-01',
        fecha: '2026-10-15',
        peso,
        fechaHoyArgentina: fechaHoy,
      });
      expect(medicionPasada.fecha).toBe('2026-10-15');
    });

    it('rechaza fechas futuras respecto a la fecha actual del servidor (CA-08.2)', () => {
      const peso = PesoCorporalKg.crear(75.5);
      expect(() =>
        MedicionCorporal.crear({
          id: 'med-03',
          alumnoId: 'alum-01',
          fecha: '2026-11-01',
          peso,
          fechaHoyArgentina: fechaHoy,
        }),
      ).toThrow(ErrorDominioMedicion);
    });

    it('rechaza fechas con formato inválido o días no calendario', () => {
      const peso = PesoCorporalKg.crear(75.5);
      expect(() =>
        MedicionCorporal.crear({
          id: 'med-04',
          alumnoId: 'alum-01',
          fecha: '2026-02-30',
          peso,
          fechaHoyArgentina: fechaHoy,
        }),
      ).toThrow(ErrorDominioMedicion);

      expect(() =>
        MedicionCorporal.crear({
          id: 'med-05',
          alumnoId: 'alum-01',
          fecha: 'fecha-invalida',
          peso,
          fechaHoyArgentina: fechaHoy,
        }),
      ).toThrow(ErrorDominioMedicion);
    });

    it('permite corregir fecha y peso válidos (CA-08.4)', () => {
      const pesoInicial = PesoCorporalKg.crear(75.5);
      const medicion = MedicionCorporal.crear({
        id: 'med-06',
        alumnoId: 'alum-01',
        fecha: '2026-10-25',
        peso: pesoInicial,
        fechaHoyArgentina: fechaHoy,
      });

      const nuevoPeso = PesoCorporalKg.crear(74.8);
      medicion.corregir({
        fecha: '2026-10-26',
        peso: nuevoPeso,
        fechaHoyArgentina: fechaHoy,
      });

      expect(medicion.fecha).toBe('2026-10-26');
      expect(medicion.peso.valor).toBe(74.8);
    });

    it('rechaza corregir con fecha futura conservando los datos anteriores (CA-08.4)', () => {
      const pesoInicial = PesoCorporalKg.crear(75.5);
      const medicion = MedicionCorporal.crear({
        id: 'med-07',
        alumnoId: 'alum-01',
        fecha: '2026-10-25',
        peso: pesoInicial,
        fechaHoyArgentina: fechaHoy,
      });

      const nuevoPeso = PesoCorporalKg.crear(74.8);
      expect(() =>
        medicion.corregir({
          fecha: '2026-11-05',
          peso: nuevoPeso,
          fechaHoyArgentina: fechaHoy,
        }),
      ).toThrow(ErrorDominioMedicion);

      expect(medicion.fecha).toBe('2026-10-25');
      expect(medicion.peso.valor).toBe(75.5);
    });
  });
});
