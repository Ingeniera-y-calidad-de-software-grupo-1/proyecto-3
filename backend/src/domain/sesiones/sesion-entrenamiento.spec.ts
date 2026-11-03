import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import { Ejercicio } from '../catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { CargaKg } from '../planes/carga-kg.vo';
import { FichaEjercicio } from '../planes/ficha-ejercicio.vo';
import { ModalidadPlan } from '../planes/modalidad-plan.enum';
import { PlanEntrenamiento } from '../planes/plan-entrenamiento.entity';
import { Prescripcion } from '../planes/prescripcion.vo';
import { ClasificadorEjecucion } from './clasificador-ejecucion.service';
import { EjercicioEnSesion } from './ejercicio-en-sesion.entity';
import { EncuestaWellness } from './encuesta-wellness.vo';
import { EstadoSerie } from './estado-serie.enum';
import { EstadoSesion } from './estado-sesion.enum';
import { Motivo } from './motivo.vo';
import { PercepcionEsfuerzo } from './percepcion-esfuerzo.enum';
import { SerieRegistrada } from './serie-registrada.entity';
import { SesionEntrenamiento } from './sesion-entrenamiento.entity';

function crearPlanPublicadoParaTest(): {
  plan: PlanEntrenamiento;
  ejerciciosCatalogo: Map<string, Ejercicio>;
} {
  const ejPressBanca = Ejercicio.crear({
    id: 'ej-press-banca',
    nombre: 'Press de banca',
    grupoMuscular: 'Pecho',
    indicaciones: 'Escápulas retraídas',
    modalidad: ModalidadEjercicio.REPETICIONES,
    admiteCarga: true,
    convencionCarga: ConvencionCarga.TOTAL,
    enlaceVideo: 'https://youtu.be/dQw4w9WgXcQ',
  });

  const ejPlancha = Ejercicio.crear({
    id: 'ej-plancha',
    nombre: 'Plancha abdominal',
    grupoMuscular: 'Core',
    indicaciones: 'Abdomen firme',
    modalidad: ModalidadEjercicio.TIEMPO,
    admiteCarga: false,
    convencionCarga: null,
    enlaceVideo: null,
  });

  const ejRemo = Ejercicio.crear({
    id: 'ej-remo',
    nombre: 'Remo con mancuerna',
    grupoMuscular: 'Espalda',
    indicaciones: null,
    modalidad: ModalidadEjercicio.REPETICIONES,
    admiteCarga: true,
    convencionCarga: ConvencionCarga.POR_MANCUERNA,
    enlaceVideo: null,
  });

  const catalogo = new Map<string, Ejercicio>([
    [ejPressBanca.id, ejPressBanca],
    [ejPlancha.id, ejPlancha],
    [ejRemo.id, ejRemo],
  ]);

  const plan = PlanEntrenamiento.crearBorrador({
    id: 'plan-1',
    alumnoId: 'alumno-1',
    autorId: 'prof-1',
    modalidad: ModalidadPlan.INDIVIDUAL,
    nombre: 'Plan Fuerza Mes 1',
    objetivoEntrenamiento: 'Hipertrofia general',
    preparacionFisica: null,
    semanas: 4,
  });

  plan.actualizarBorrador({
    revisionEsperada: 1,
    dias: [
      {
        id: 'dia-1',
        ocurrencias: [
          {
            id: 'oc-press-1',
            ejercicio: ejPressBanca,
            datosPrescripcion: {
              cantidadSeries: 2,
              repeticionesPrescritas: 10,
              descansoSegundos: 90,
              cargaKg: 60,
            },
          },
          {
            id: 'oc-press-2',
            ejercicio: ejPressBanca,
            datosPrescripcion: {
              cantidadSeries: 1,
              repeticionesPrescritas: 15,
              descansoSegundos: 60,
              cargaKg: 40,
            },
          },
          {
            id: 'oc-plancha-1',
            ejercicio: ejPlancha,
            datosPrescripcion: {
              cantidadSeries: 2,
              segundosPrescritos: 45,
              descansoSegundos: 45,
              cargaKg: null,
            },
          },
        ],
      },
      {
        id: 'dia-2',
        ocurrencias: [
          {
            id: 'oc-remo-1',
            ejercicio: ejRemo,
            datosPrescripcion: {
              cantidadSeries: 2,
              repeticionesPrescritas: 12,
              descansoSegundos: 60,
              cargaKg: null,
            },
          },
        ],
      },
    ],
  });

  plan.publicar({
    revisionEsperada: 2,
    fechaInicio: '2026-05-01',
    fechaActualArgentina: '2026-05-01',
    instantePublicacion: new Date('2026-05-01T12:00:00Z'),
    ejerciciosPorId: catalogo,
    planesPublicadosExistentes: [],
  });

  return { plan, ejerciciosCatalogo: catalogo };
}

describe('Dominio de Sesiones de Entrenamiento y Semáforo (HU-06, HU-07, MR-11..14, MR-17)', () => {
  describe('Motivo VO (MR-12, MR-13)', () => {
    it('normaliza espacios y exige entre 1 y 500 caracteres', () => {
      const motivo = Motivo.crear('  Molestia en hombro derecho  ');
      expect(motivo.valor).toBe('Molestia en hombro derecho');

      expect(() => Motivo.crear('   ')).toThrow(/obligatorio/);
      expect(() => Motivo.crear('a'.repeat(501))).toThrow(/entre 1 y 500/);
    });
  });

  describe('Inicio de sesión desde un DiaPlan vigente (MCA-06.4, MR-11)', () => {
    it('copia únicamente el día seleccionado, preservando ocurrencias independientes aunque repitan ejercicio', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;

      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[0].id,
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      expect(sesion.estado).toBe(EstadoSesion.EN_CURSO);
      expect(sesion.nombreDia).toBe('Día 1');
      expect(sesion.ejercicios).toHaveLength(3);
      // Las dos ocurrencias de Press de banca mantienen prescripciones e identidades independientes
      expect(sesion.ejercicios[0].ocurrenciaPlanId).toBe('oc-press-1');
      expect(sesion.ejercicios[0].prescripcion.cantidadSeries).toBe(2);
      expect(sesion.ejercicios[0].prescripcion.cargaKg?.valor).toBe(60);
      expect(sesion.ejercicios[1].ocurrenciaPlanId).toBe('oc-press-2');
      expect(sesion.ejercicios[1].prescripcion.cantidadSeries).toBe(1);
      expect(sesion.ejercicios[1].prescripcion.cargaKg?.valor).toBe(40);
      expect(sesion.ejercicios[2].ocurrenciaPlanId).toBe('oc-plancha-1');
      expect(sesion.ejercicios[2].series).toHaveLength(2);
      expect(sesion.ejercicios[2].series[0].estado).toBe(EstadoSerie.PENDIENTE);
    });

    it('rechaza iniciar sesión si el plan no está vigente en la fecha actual o pertenece a otro alumno', () => {
      const { plan } = crearPlanPublicadoParaTest();

      expect(() =>
        SesionEntrenamiento.iniciarDesdeDiaPlan({
          id: 'sesion-vencida',
          alumnoId: 'alumno-1',
          plan,
          diaPlanId: plan.dias[0].id,
          fechaActualArgentina: '2026-07-01',
          generarIdEjercicioEnSesion: () => 'ej-1',
        }),
      ).toThrow(/plan publicado y vigente/);

      expect(() =>
        SesionEntrenamiento.iniciarDesdeDiaPlan({
          id: 'sesion-ajena',
          alumnoId: 'otro-alumno',
          plan,
          diaPlanId: plan.dias[0].id,
          fechaActualArgentina: '2026-05-10',
          generarIdEjercicioEnSesion: () => 'ej-1',
        }),
      ).toThrow(/no pertenece al alumno/);
    });
  });

  describe('Registro de series, omisión, corrección y percepción (MCA-07.1, MR-12, MR-13)', () => {
    it('registra serie realizada con carga, exige carga si admiteCarga=true y usa 0 kg si admiteCarga=false', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[0].id,
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      // Ejercicio con carga externa sin informar carga -> falla (ausencia != 0 kg)
      expect(() =>
        sesion.registrarSerieRealizada({
          ejercicioEnSesionId: 'ej-sesion-1',
          ordinal: 1,
          cumplioObjetivo: true,
          cargaUtilizada: null,
        }),
      ).toThrow(/requiere informar la carga utilizada/);

      // Ejercicio con carga externa informando 0 kg -> válido (MR-12)
      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.cero(),
      });
      expect(sesion.ejercicios[0].series[0].cargaUtilizada?.valor).toBe(0);

      // Ejercicio sin carga externa: registra automáticamente 0 kg y rechaza carga positiva
      expect(() =>
        sesion.registrarSerieRealizada({
          ejercicioEnSesionId: 'ej-sesion-3',
          ordinal: 1,
          cumplioObjetivo: true,
          cargaUtilizada: CargaKg.crear(5),
        }),
      ).toThrow(/no admite carga externa/);

      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-3',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: null,
      });
      expect(sesion.ejercicios[2].series[0].cargaUtilizada?.valor).toBe(0);
    });

    it('al cambiar de omitida a realizada limpia el motivo, y al cambiar de realizada a omitida limpia cumplimiento y carga', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[0].id,
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      sesion.omitirSerie({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        motivo: Motivo.crear('Máquina ocupada'),
      });
      expect(sesion.ejercicios[0].series[0].estado).toBe(EstadoSerie.OMITIDA);
      expect(sesion.ejercicios[0].series[0].motivoOmision?.valor).toBe('Máquina ocupada');

      // Corrección a realizada: limpia motivoOmision
      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.crear(60),
      });
      expect(sesion.ejercicios[0].series[0].estado).toBe(EstadoSerie.REALIZADA);
      expect(sesion.ejercicios[0].series[0].motivoOmision).toBeNull();
      expect(sesion.ejercicios[0].series[0].cumplioObjetivo).toBe(true);
      expect(sesion.ejercicios[0].series[0].cargaUtilizada?.valor).toBe(60);

      // Corrección de realizada a omitida: limpia cumplioObjetivo y cargaUtilizada
      sesion.omitirSerie({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        motivo: Motivo.crear('Fatiga súbita'),
      });
      expect(sesion.ejercicios[0].series[0].estado).toBe(EstadoSerie.OMITIDA);
      expect(sesion.ejercicios[0].series[0].cumplioObjetivo).toBeNull();
      expect(sesion.ejercicios[0].series[0].cargaUtilizada).toBeNull();
      expect(sesion.ejercicios[0].series[0].motivoOmision?.valor).toBe('Fatiga súbita');
    });

    it('impide registrar percepción en una ocurrencia sin series realizadas y limpia la percepción si luego se omiten todas sus series', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[0].id,
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      expect(() =>
        sesion.informarPercepcion({
          ejercicioEnSesionId: 'ej-sesion-2',
          percepcion: PercepcionEsfuerzo.ADECUADA,
        }),
      ).toThrow(/no tiene ninguna serie realizada/);

      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-2',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.crear(40),
      });
      sesion.informarPercepcion({
        ejercicioEnSesionId: 'ej-sesion-2',
        percepcion: PercepcionEsfuerzo.ADECUADA,
      });
      expect(sesion.ejercicios[1].percepcion).toBe(PercepcionEsfuerzo.ADECUADA);

      sesion.omitirSerie({
        ejercicioEnSesionId: 'ej-sesion-2',
        ordinal: 1,
        motivo: Motivo.crear('Omitido completo'),
      });
      expect(sesion.ejercicios[1].percepcion).toBeNull();
    });
  });

  describe('Finalización, cancelación, idempotencia e inmutabilidad (MCA-07.3, MCA-07.4, MR-13)', () => {
    it('rechaza finalizar si quedan series pendientes, si todas fueron omitidas o si falta percepción en ejercicio con realización', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[1].id, // Día 2: 1 ejercicio con 2 series
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      // Series pendientes
      expect(() => sesion.finalizar()).toThrow(/quedan series pendientes/);

      // Todas omitidas -> pide cancelar
      sesion.omitirSerie({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        motivo: Motivo.crear('Sin mancuernas'),
      });
      sesion.omitirSerie({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 2,
        motivo: Motivo.crear('Sin mancuernas'),
      });
      expect(() => sesion.finalizar()).toThrow(/al menos una serie realizada/);

      // 1 realizada y 1 omitida pero sin percepción -> exige percepción
      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.crear(20),
      });
      expect(() => sesion.finalizar()).toThrow(/percepción de esfuerzo/);

      // Informa percepción pero falta Wellness -> rechaza finalizar
      sesion.informarPercepcion({
        ejercicioEnSesionId: 'ej-sesion-1',
        percepcion: PercepcionEsfuerzo.ADECUADA,
      });
      expect(() => sesion.finalizar()).toThrow(/encuesta de bienestar \(Wellness\)/);

      // Registra Wellness y finaliza con éxito
      sesion.registrarWellness(
        EncuestaWellness.crear({
          fatiga: 4,
          calidadSueno: 4,
          dolorMuscular: 4,
          nivelEstres: 4,
          estadoAnimico: 4,
        }),
      );
      expect(sesion.finalizar()).toBe(true);
      expect(sesion.estado).toBe(EstadoSesion.FINALIZADA);

      // Repetir finalizar es idempotente
      expect(sesion.finalizar()).toBe(false);

      // Intentar cancelar una finalizada o modificarla se rechaza
      expect(() => sesion.cancelar({ motivo: Motivo.crear('Intento tardío') })).toThrow(
        /ya fue finalizada/,
      );
      expect(() =>
        sesion.informarPercepcion({
          ejercicioEnSesionId: 'ej-sesion-1',
          percepcion: PercepcionEsfuerzo.FACIL,
        }),
      ).toThrow(/ya fue cerrada/);
    });

    it('permite finalizar cuando una ocurrencia está totalmente omitida y otra tiene series realizadas, asignando ROJO a la omitida sin requerir percepción', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      // diaPlan[0] tiene 3 ocurrencias: press1 (2 series), press2 (1 serie), plancha1 (2 series)
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-parcial-omitida',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[0].id,
        wellness: EncuestaWellness.crear({
          fatiga: 3,
          calidadSueno: 4,
          dolorMuscular: 3,
          nivelEstres: 3,
          estadoAnimico: 4,
        }),
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      // Ocurrencia 1 (ej-sesion-1): 2 series realizadas + percepción ADECUADA -> VERDE
      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.crear(60),
      });
      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 2,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.crear(60),
      });
      sesion.informarPercepcion({
        ejercicioEnSesionId: 'ej-sesion-1',
        percepcion: PercepcionEsfuerzo.ADECUADA,
      });

      // Ocurrencia 2 (ej-sesion-2): 1 serie realizada + percepción DIFICIL -> AMARILLO
      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-2',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.crear(40),
      });
      sesion.informarPercepcion({
        ejercicioEnSesionId: 'ej-sesion-2',
        percepcion: PercepcionEsfuerzo.DIFICIL,
      });

      // Ocurrencia 3 (ej-sesion-3): totalmente omitida (2 series omitidas)
      sesion.omitirSerie({
        ejercicioEnSesionId: 'ej-sesion-3',
        ordinal: 1,
        motivo: Motivo.crear('Molestia articular'),
      });
      sesion.omitirSerie({
        ejercicioEnSesionId: 'ej-sesion-3',
        ordinal: 2,
        motivo: Motivo.crear('Molestia articular'),
      });

      // La sesión PUEDE finalizar sin pedir percepción en la ocurrencia totalmente omitida
      expect(sesion.finalizar()).toBe(true);
      expect(sesion.estado).toBe(EstadoSesion.FINALIZADA);

      // Verificación de semáforo por ocurrencia
      const semaforoEj1 = sesion.clasificarEjercicio('ej-sesion-1');
      expect(semaforoEj1.color).toBe('VERDE');
      expect(semaforoEj1.texto).toBe('Verde');

      const semaforoEj2 = sesion.clasificarEjercicio('ej-sesion-2');
      expect(semaforoEj2.color).toBe('AMARILLO');
      expect(semaforoEj2.texto).toBe('Amarillo');

      const semaforoEj3 = sesion.clasificarEjercicio('ej-sesion-3');
      expect(semaforoEj3.color).toBe('ROJO');
      expect(semaforoEj3.texto).toBe('Rojo');
      expect(semaforoEj3.explicacion).toContain(
        'Ocurrencia omitida; todas las series fueron omitidas',
      );
    });

    it('cancela sesión con motivo obligatorio conservando el avance parcial y siendo idempotente', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-cancel',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[1].id,
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      sesion.registrarSerieRealizada({
        ejercicioEnSesionId: 'ej-sesion-1',
        ordinal: 1,
        cumplioObjetivo: true,
        cargaUtilizada: CargaKg.crear(15),
      });

      expect(sesion.cancelar({ motivo: Motivo.crear('Debo retirarme antes de tiempo') })).toBe(
        true,
      );
      expect(sesion.estado).toBe(EstadoSesion.CANCELADA);
      expect(sesion.motivoCancelacion?.valor).toBe('Debo retirarme antes de tiempo');
      // Conserva el avance parcial
      expect(sesion.ejercicios[0].series[0].estado).toBe(EstadoSerie.REALIZADA);
      expect(sesion.ejercicios[0].series[1].estado).toBe(EstadoSerie.PENDIENTE);
      // Semáforo en sesión cancelada no asigna color de rendimiento
      const semaforo = sesion.clasificarEjercicio('ej-sesion-1');
      expect(semaforo.color).toBeNull();
      expect(semaforo.texto).toBe('Cancelada');

      // Idempotente al repetir cancelar
      expect(sesion.cancelar({ motivo: Motivo.crear('Repetido') })).toBe(false);
    });
  });

  describe('Tabla parametrizada de ClasificadorEjecucion (DOC-03-DOM §7, MR-14, MCA-07.5)', () => {
    interface CasoSemaforo {
      descripcion: string;
      modalidad: ModalidadEjercicio;
      admiteCarga: boolean;
      cargaPrescritaKg: number | null;
      series: Array<{
        estado: EstadoSerie;
        cumplioObjetivo?: boolean;
        cargaUtilizadaKg?: number | null;
        motivoOmision?: string;
      }>;
      percepcion: PercepcionEsfuerzo | null;
      estadoSesion: EstadoSesion;
      colorEsperado: 'VERDE' | 'AMARILLO' | 'ROJO' | null;
      textoEsperado: 'Verde' | 'Amarillo' | 'Rojo' | 'Pendiente' | 'Cancelada';
      fragmentoExplicacionEsperado: string;
      fragmentoNoPermitido?: string;
    }

    const tablaCasos: CasoSemaforo[] = [
      {
        descripcion: '1. Todo cumplido con carga igual o mayor y percepción FACIL -> VERDE',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 50,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 52.5 },
        ],
        percepcion: PercepcionEsfuerzo.FACIL,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'VERDE',
        textoEsperado: 'Verde',
        fragmentoExplicacionEsperado: 'Completó lo indicado sin dificultad informada',
      },
      {
        descripcion: '2. Todo cumplido con carga igual y percepción ADECUADA -> VERDE',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 50,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
        ],
        percepcion: PercepcionEsfuerzo.ADECUADA,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'VERDE',
        textoEsperado: 'Verde',
        fragmentoExplicacionEsperado: 'Completó lo indicado sin dificultad informada',
      },
      {
        descripcion: '3. Todo cumplido y percepción DIFICIL -> AMARILLO',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 50,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
        ],
        percepcion: PercepcionEsfuerzo.DIFICIL,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'AMARILLO',
        textoEsperado: 'Amarillo',
        fragmentoExplicacionEsperado: 'Completó lo indicado con dificultad',
      },
      {
        descripcion:
          '4. Una serie no cumple repeticiones con carga mayor -> ROJO (más carga no compensa y sin contradicción de carga)',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 50,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: false, cargaUtilizadaKg: 70 },
        ],
        percepcion: PercepcionEsfuerzo.FACIL,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'ROJO',
        textoEsperado: 'Rojo',
        fragmentoExplicacionEsperado: 'Serie #2: no alcanzó el objetivo de repeticiones prescrito',
        fragmentoNoPermitido: 'no alcanzó la carga indicada',
      },
      {
        descripcion: '5. Una serie no cumple segundos en modalidad TIEMPO -> ROJO',
        modalidad: ModalidadEjercicio.TIEMPO,
        admiteCarga: false,
        cargaPrescritaKg: null,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: false },
        ],
        percepcion: PercepcionEsfuerzo.ADECUADA,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'ROJO',
        textoEsperado: 'Rojo',
        fragmentoExplicacionEsperado: 'Serie #2: no alcanzó el objetivo de segundos prescrito',
      },
      {
        descripcion: '6. Carga utilizada menor a carga prescrita en una serie -> ROJO',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 60,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 57.5 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 60 },
        ],
        percepcion: PercepcionEsfuerzo.FACIL,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'ROJO',
        textoEsperado: 'Rojo',
        fragmentoExplicacionEsperado: 'Serie #1: no alcanzó la carga indicada en esa serie',
      },
      {
        descripcion:
          '7. Una serie omitida y otra realizada (1 de 2 + FACIL) -> ROJO (prioridad de Rojo sobre percepción)',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 40,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 40 },
          { estado: EstadoSerie.OMITIDA, motivoOmision: 'Dolor lumbar' },
        ],
        percepcion: PercepcionEsfuerzo.FACIL,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'ROJO',
        textoEsperado: 'Rojo',
        fragmentoExplicacionEsperado: 'Serie #2: serie omitida (Dolor lumbar)',
      },
      {
        descripcion:
          '7b. Una de dos realizada + ADECUADA, otra omitida -> ROJO (prioridad de Rojo sobre percepción)',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 40,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 40 },
          { estado: EstadoSerie.OMITIDA, motivoOmision: 'Dolor lumbar' },
        ],
        percepcion: PercepcionEsfuerzo.ADECUADA,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'ROJO',
        textoEsperado: 'Rojo',
        fragmentoExplicacionEsperado: 'Serie #2: serie omitida (Dolor lumbar)',
      },
      {
        descripcion:
          '7c. Cuatro de cinco realizadas + FACIL, una omitida -> ROJO (sin umbrales porcentuales, 1 omitida = ROJO)',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 50,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.OMITIDA, motivoOmision: 'Falta de tiempo' },
        ],
        percepcion: PercepcionEsfuerzo.FACIL,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'ROJO',
        textoEsperado: 'Rojo',
        fragmentoExplicacionEsperado: 'Serie #5: serie omitida (Falta de tiempo)',
      },
      {
        descripcion: '7d. Carga igual o superior al objetivo, todo cumple + DIFICIL -> AMARILLO',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 50,
        series: [
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 50 },
          { estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 55 },
        ],
        percepcion: PercepcionEsfuerzo.DIFICIL,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'AMARILLO',
        textoEsperado: 'Amarillo',
        fragmentoExplicacionEsperado: 'Completó lo indicado con dificultad',
      },
      {
        descripcion: '8. Todas las series de la ocurrencia omitidas -> ROJO',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 40,
        series: [
          { estado: EstadoSerie.OMITIDA, motivoOmision: 'Máquina fuera de servicio' },
          { estado: EstadoSerie.OMITIDA, motivoOmision: 'Máquina fuera de servicio' },
        ],
        percepcion: null,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'ROJO',
        textoEsperado: 'Rojo',
        fragmentoExplicacionEsperado: 'Ocurrencia omitida; todas las series fueron omitidas',
      },
      {
        descripcion:
          '9. Sin carga objetivo prescrita (null) y serie realizada con 0 kg -> VERDE (no inventa carga mínima)',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: null,
        series: [{ estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 0 }],
        percepcion: PercepcionEsfuerzo.ADECUADA,
        estadoSesion: EstadoSesion.FINALIZADA,
        colorEsperado: 'VERDE',
        textoEsperado: 'Verde',
        fragmentoExplicacionEsperado: 'Completó lo indicado sin dificultad informada',
      },
      {
        descripcion: '10. Sesión EN_CURSO -> sin color de rendimiento (Pendiente)',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 40,
        series: [{ estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 40 }],
        percepcion: PercepcionEsfuerzo.ADECUADA,
        estadoSesion: EstadoSesion.EN_CURSO,
        colorEsperado: null,
        textoEsperado: 'Pendiente',
        fragmentoExplicacionEsperado: 'Sesión en curso',
      },
      {
        descripcion: '11. Sesión CANCELADA -> sin color de rendimiento (Cancelada)',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        cargaPrescritaKg: 40,
        series: [{ estado: EstadoSerie.REALIZADA, cumplioObjetivo: true, cargaUtilizadaKg: 40 }],
        percepcion: PercepcionEsfuerzo.ADECUADA,
        estadoSesion: EstadoSesion.CANCELADA,
        colorEsperado: null,
        textoEsperado: 'Cancelada',
        fragmentoExplicacionEsperado: 'Sesión cancelada',
      },
    ];

    it.each(tablaCasos)('$descripcion', (caso) => {
      const ficha = FichaEjercicio.reconstruir({
        nombre: 'Ejercicio Test',
        grupoMuscular: 'Grupo Test',
        indicaciones: null,
        modalidad: caso.modalidad,
        admiteCarga: caso.admiteCarga,
        convencionCarga: caso.admiteCarga ? ConvencionCarga.TOTAL : null,
        video: null,
      });

      const prescripcion = Prescripcion.crear({
        modalidad: caso.modalidad,
        admiteCarga: caso.admiteCarga,
        convencionCarga: caso.admiteCarga ? ConvencionCarga.TOTAL : null,
        cantidadSeries: caso.series.length,
        repeticionesPrescritas: caso.modalidad === ModalidadEjercicio.REPETICIONES ? 10 : null,
        segundosPrescritos: caso.modalidad === ModalidadEjercicio.TIEMPO ? 30 : null,
        descansoSegundos: 60,
        cargaKg: caso.cargaPrescritaKg !== null ? CargaKg.crear(caso.cargaPrescritaKg) : null,
      });

      const seriesReconstruidas = caso.series.map((s, idx) =>
        SerieRegistrada.reconstruir(
          {
            ordinal: idx + 1,
            estado: s.estado,
            cumplioObjetivo: s.cumplioObjetivo ?? null,
            cargaUtilizada:
              s.cargaUtilizadaKg !== undefined && s.cargaUtilizadaKg !== null
                ? CargaKg.crear(s.cargaUtilizadaKg)
                : null,
            motivoOmision: s.motivoOmision ? Motivo.crear(s.motivoOmision) : null,
          },
          caso.admiteCarga,
        ),
      );

      const ejercicio = EjercicioEnSesion.reconstruir({
        id: 'ej-sesion-test',
        ocurrenciaPlanId: 'oc-test',
        ejercicioId: 'ej-test',
        orden: 1,
        fichaEjercicio: ficha,
        prescripcion,
        series: seriesReconstruidas,
        percepcion: caso.percepcion,
      });

      const resultado = ClasificadorEjecucion.clasificar(ejercicio, caso.estadoSesion);
      expect(resultado.color).toBe(caso.colorEsperado);
      expect(resultado.texto).toBe(caso.textoEsperado);
      expect(resultado.explicacion).toContain(caso.fragmentoExplicacionEsperado);
      if (caso.fragmentoNoPermitido) {
        expect(resultado.explicacion).not.toContain(caso.fragmentoNoPermitido);
      }
    });
  });

  describe('Encuesta Wellness en Sesión de Entrenamiento (McLean et al. 2010)', () => {
    it('permite registrar la encuesta Wellness en una sesión en curso y exponer sus métricas', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-wellness-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[0].id,
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      expect(sesion.wellness).toBeNull();

      const wellness = EncuestaWellness.crear({
        fatiga: 5,
        calidadSueno: 4,
        dolorMuscular: 4,
        nivelEstres: 5,
        estadoAnimico: 4,
      });

      sesion.registrarWellness(wellness);
      expect(sesion.wellness).not.toBeNull();
      expect(sesion.wellness?.calcularPuntajeTotal()).toBe(22);
      expect(sesion.wellness?.calcularPromedio()).toBe(4.4);
      expect(sesion.wellness?.determinarNivelAlerta()).toBe('VERDE');
    });

    it('impide registrar la encuesta Wellness en una sesión cerrada (inmutabilidad)', () => {
      const { plan } = crearPlanPublicadoParaTest();
      let seqEj = 0;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-cancelada-wellness',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: plan.dias[0].id,
        fechaActualArgentina: '2026-05-10',
        generarIdEjercicioEnSesion: () => `ej-sesion-${++seqEj}`,
      });

      sesion.cancelar({ motivo: Motivo.crear('Fuerza mayor') });

      const wellness = EncuestaWellness.crear({
        fatiga: 3,
        calidadSueno: 3,
        dolorMuscular: 3,
        nivelEstres: 3,
        estadoAnimico: 3,
      });

      expect(() => sesion.registrarWellness(wellness)).toThrow(
        /Solo se puede registrar la encuesta Wellness en una sesión en curso/,
      );
    });
  });
});
