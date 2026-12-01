import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import { Ejercicio } from '../catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { SesionEntrenamiento } from '../sesiones/sesion-entrenamiento.entity';
import { BloqueEstructura } from './bloque-estructura.enum';
import { ConfiguracionEstructura } from './configuracion-estructura.vo';
import { EstadoPlan } from './estado-plan.enum';
import { ModalidadPlan } from './modalidad-plan.enum';
import { PlanEntrenamiento } from './plan-entrenamiento.entity';
import { PrescripcionSemanaEstructura } from './prescripcion-semana-estructura.vo';

describe('Ampliación Funcional: Circuitos (E1, E2, E3), Semanas y Sesiones', () => {
  function crearEjercicio(
    id: string,
    nombre: string,
    modalidad = ModalidadEjercicio.REPETICIONES,
    admiteCarga = true,
  ): Ejercicio {
    return Ejercicio.crear({
      id,
      nombre,
      grupoMuscular: 'Pecho',
      modalidad,
      admiteCarga,
      convencionCarga: admiteCarga ? ConvencionCarga.TOTAL : undefined,
    });
  }

  describe('ConfiguracionEstructura y PrescripcionSemanaEstructura', () => {
    it('crea prescripción semanal válida para repeticiones con RIR', () => {
      const sem = PrescripcionSemanaEstructura.crear({
        semana: 1,
        vueltas: 4,
        repeticiones: 12,
        rirObjetivo: 2,
      });

      expect(sem.semana).toBe(1);
      expect(sem.vueltas).toBe(4);
      expect(sem.repeticiones).toBe(12);
      expect(sem.segundos).toBeNull();
      expect(sem.rirObjetivo).toBe(2);
    });

    it('admite modalidades mixtas con repeticiones, segundos y RIR objetivo simultáneamente', () => {
      const sem = PrescripcionSemanaEstructura.crear({
        semana: 1,
        vueltas: 3,
        repeticiones: 10,
        segundos: 45,
        rirObjetivo: 2,
      });
      expect(sem.vueltas).toBe(3);
      expect(sem.repeticiones).toBe(10);
      expect(sem.segundos).toBe(45);
      expect(sem.rirObjetivo).toBe(2);

      // En estructura mixta (tiene repeticiones y tiempo), la validación de publicación acepta RIR
      expect(() =>
        sem.validarParaPublicar({
          tieneRepeticiones: true,
          tieneTiempo: true,
          etiquetaContexto: 'Estructura E1',
        }),
      ).not.toThrow();

      // Si la estructura solo tiene ejercicios por tiempo (sin repeticiones), se rechaza RIR al publicar
      expect(() =>
        sem.validarParaPublicar({
          tieneRepeticiones: false,
          tieneTiempo: true,
          etiquetaContexto: 'Estructura E1',
        }),
      ).toThrow(/no admite RIR objetivo/i);
    });

    it('valida pausas no negativas y enteras en la estructura', () => {
      expect(() =>
        ConfiguracionEstructura.crear({
          estructura: BloqueEstructura.E1,
          micropausaSegundos: -10,
          macropausaSegundos: 60,
          semanas: [],
        }),
      ).toThrow(/micropausa/i);

      expect(() =>
        ConfiguracionEstructura.crear({
          estructura: BloqueEstructura.E1,
          micropausaSegundos: 30,
          macropausaSegundos: -5,
          semanas: [],
        }),
      ).toThrow(/macropausa/i);
    });

    it('ajusta la duración de semanas manteniendo prescripciones existentes o completando faltantes', () => {
      const config = ConfiguracionEstructura.crear(
        {
          estructura: BloqueEstructura.E1,
          micropausaSegundos: 30,
          macropausaSegundos: 90,
          semanas: [
            { semana: 1, vueltas: 3, repeticiones: 10 },
            { semana: 2, vueltas: 4, repeticiones: 12 },
          ],
        },
        2,
      );

      const ampliada = ConfiguracionEstructura.crear(
        {
          estructura: config.estructura,
          micropausaSegundos: config.micropausaSegundos,
          macropausaSegundos: config.macropausaSegundos,
          semanas: config.semanas.map((s) => ({
            semana: s.semana,
            vueltas: s.vueltas,
            repeticiones: s.repeticiones,
            segundos: s.segundos,
            rirObjetivo: s.rirObjetivo,
          })),
        },
        4,
      );

      expect(ampliada.semanas).toHaveLength(4);
      expect(ampliada.obtenerSemana(1)?.vueltas).toBe(3);
      expect(ampliada.obtenerSemana(2)?.vueltas).toBe(4);
      expect(ampliada.obtenerSemana(3)?.vueltas).toBeNull();
      expect(ampliada.obtenerSemana(4)?.vueltas).toBeNull();
    });
  });

  describe('PlanEntrenamiento en modalidad CIRCUITO_SEMANAL', () => {
    it('crea borrador en CIRCUITO_SEMANAL con ocurrencias asignadas a bloques E1 y E2', () => {
      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-circuito-1',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        nombre: 'Plan Circuito Fuerza',
        semanas: 3,
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 45,
            macropausaSegundos: 120,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
              { semana: 2, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
              { semana: 3, vueltas: 4, repeticiones: 8, rirObjetivo: 1 },
            ],
          },
        ],
      });

      expect(plan.modalidad).toBe(ModalidadPlan.CIRCUITO_SEMANAL);
      expect(plan.configuracionEstructuras).toHaveLength(1);
      expect(plan.obtenerConfiguracionEstructura(BloqueEstructura.E1)?.micropausaSegundos).toBe(45);
    });

    it('los nuevos planes nacen por defecto en CIRCUITO_SEMANAL si no se especifica modalidad', () => {
      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-defecto',
        alumnoId: 'alu-1',
        autorId: 'profe-1',
      });
      expect(plan.modalidad).toBe(ModalidadPlan.CIRCUITO_SEMANAL);
    });

    it('impide publicar si una estructura utilizada en un día no tiene prescripción completa para todas las semanas', () => {
      const ej1 = crearEjercicio('ej-1', 'Press banca');

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-circuito-2',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        nombre: 'Plan Incompleto',
        objetivoEntrenamiento: 'Fuerza',
        fechaInicioPropuesta: '2026-11-02',
        semanas: 2,
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 30,
            macropausaSegundos: 60,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 10 },
              // Semana 2 sin vueltas
            ],
          },
        ],
      });

      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 50 },
              },
            ],
          },
        ],
      });

      expect(() =>
        plan.publicar({
          fechaActualArgentina: '2026-11-02',
          instantePublicacion: new Date('2026-11-02T10:00:00Z'),
          ejerciciosPorId: new Map([[ej1.id, ej1]]),
          planesPublicadosExistentes: [],
        }),
      ).toThrow(/obligatorio definir las vueltas de la Semana 2/i);
    });

    it('publica correctamente cuando todos los bloques utilizados tienen prescripciones completas', () => {
      const ej1 = crearEjercicio('ej-1', 'Sentadilla');
      const ej2 = crearEjercicio('ej-2', 'Flexiones', ModalidadEjercicio.REPETICIONES, false);

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-circuito-ok',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        nombre: 'Plan Circuito Completo',
        objetivoEntrenamiento: 'Acondicionamiento',
        fechaInicioPropuesta: '2026-11-02',
        semanas: 2,
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 40,
            macropausaSegundos: 90,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 12, rirObjetivo: 2 },
              { semana: 2, vueltas: 4, repeticiones: 10, rirObjetivo: 1 },
            ],
          },
        ],
      });

      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 50 },
              },
              {
                id: 'oc-2',
                ejercicio: ej2,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: {},
              },
            ],
          },
        ],
      });

      plan.publicar({
        fechaActualArgentina: '2026-11-02',
        instantePublicacion: new Date('2026-11-02T10:00:00Z'),
        ejerciciosPorId: new Map([
          [ej1.id, ej1],
          [ej2.id, ej2],
        ]),
        planesPublicadosExistentes: [],
      });
      expect(plan.estado).toBe(EstadoPlan.PUBLICADO);
      expect(plan.vigenciaPublicada?.semanas).toBe(2);
    });

    it('la configuración semanal de una estructura (E1) es compartida a nivel plan y aplica a todos los días que la utilizan', () => {
      const ej1 = crearEjercicio('ej-1', 'Sentadilla');
      const ej2 = crearEjercicio('ej-2', 'Press de banca');

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-compartido',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        nombre: 'Plan Estructuras Compartidas',
        objetivoEntrenamiento: 'Comprobación regla compartida',
        fechaInicioPropuesta: '2026-11-02',
        semanas: 2,
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 30,
            macropausaSegundos: 90,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
              { semana: 2, vueltas: 4, repeticiones: 8, rirObjetivo: 1 },
            ],
          },
        ],
      });

      // Día 1 y Día 2 utilizan ambos la estructura E1 con ejercicios y cargas distintas
      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 50 },
              },
            ],
          },
          {
            id: 'dia-2',
            ocurrencias: [
              {
                id: 'oc-2',
                ejercicio: ej2,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 70 },
              },
            ],
          },
        ],
      });

      // Modificar la configuración de E1 a nivel de plan impacta a ambos días de forma unificada
      plan.actualizarBorrador({
        revisionEsperada: 2,
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 35,
            macropausaSegundos: 100,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 12, rirObjetivo: 3 },
              { semana: 2, vueltas: 5, repeticiones: 6, rirObjetivo: 1 },
            ],
          },
        ],
      });

      plan.publicar({
        fechaActualArgentina: '2026-11-02',
        instantePublicacion: new Date('2026-11-02T10:00:00Z'),
        ejerciciosPorId: new Map([
          [ej1.id, ej1],
          [ej2.id, ej2],
        ]),
        planesPublicadosExistentes: [],
      });

      // Iniciar sesión Día 1 en Semana 2: Sentadilla con 5 vueltas, 6 reps, carga 50
      const sesionDia1 = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-d1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: 'dia-1',
        semana: 2,
        fechaActualArgentina: '2026-11-02',
        generarIdEjercicioEnSesion: () => `ej-s1-${Math.random()}`,
      });
      expect(sesionDia1.ejercicios[0].series).toHaveLength(5);
      expect(sesionDia1.ejercicios[0].prescripcion.repeticionesPrescritas).toBe(6);
      expect(sesionDia1.ejercicios[0].prescripcion.cargaKg?.valor).toBe(50);
      expect(sesionDia1.ejercicios[0].micropausaSegundos).toBe(35);
      expect(sesionDia1.ejercicios[0].macropausaSegundos).toBe(100);

      // Iniciar sesión Día 2 en Semana 2: Press de banca con 5 vueltas, 6 reps, carga 70
      const sesionDia2 = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-d2',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: 'dia-2',
        semana: 2,
        fechaActualArgentina: '2026-11-02',
        generarIdEjercicioEnSesion: () => `ej-s2-${Math.random()}`,
      });
      expect(sesionDia2.ejercicios[0].series).toHaveLength(5);
      expect(sesionDia2.ejercicios[0].prescripcion.repeticionesPrescritas).toBe(6);
      expect(sesionDia2.ejercicios[0].prescripcion.cargaKg?.valor).toBe(70);
      expect(sesionDia2.ejercicios[0].micropausaSegundos).toBe(35);
      expect(sesionDia2.ejercicios[0].macropausaSegundos).toBe(100);
    });
  });

  describe('Sesión de entrenamiento desde plan CIRCUITO_SEMANAL', () => {
    it('inicia sesión organizando ejercicios por bloque y generando series = vueltas de la semana seleccionada', () => {
      const ej1 = crearEjercicio('ej-1', 'Sentadilla');
      const ej2 = crearEjercicio('ej-2', 'Plancha', ModalidadEjercicio.TIEMPO, false);

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-sesion-c',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        nombre: 'Plan para Sesión',
        objetivoEntrenamiento: 'Fuerza y Core',
        fechaInicioPropuesta: '2026-11-02',
        semanas: 2,
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 30,
            macropausaSegundos: 90,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 10, rirObjetivo: 2 },
              { semana: 2, vueltas: 4, repeticiones: 12, rirObjetivo: 1 },
            ],
          },
          {
            estructura: BloqueEstructura.E2,
            micropausaSegundos: 20,
            macropausaSegundos: 60,
            semanas: [
              { semana: 1, vueltas: 2, segundos: 30 },
              { semana: 2, vueltas: 3, segundos: 45 },
            ],
          },
        ],
      });

      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 60 },
              },
              {
                id: 'oc-2',
                ejercicio: ej2,
                bloque: BloqueEstructura.E2,
                datosPrescripcion: {},
              },
            ],
          },
        ],
      });

      plan.publicar({
        fechaActualArgentina: '2026-11-02',
        instantePublicacion: new Date('2026-11-02T10:00:00Z'),
        ejerciciosPorId: new Map([
          [ej1.id, ej1],
          [ej2.id, ej2],
        ]),
        planesPublicadosExistentes: [],
      });

      // Intentar iniciar sin indicar semana debe fallar
      expect(() =>
        SesionEntrenamiento.iniciarDesdeDiaPlan({
          id: 'sesion-1',
          alumnoId: 'alumno-1',
          plan,
          diaPlanId: 'dia-1',
          fechaActualArgentina: '2026-11-02',
          generarIdEjercicioEnSesion: () => `ej-ses-${Math.random()}`,
        }),
      ).toThrow(/obligatorio seleccionar la semana/i);

      // Iniciar con semana 2
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: 'dia-1',
        semana: 2,
        fechaActualArgentina: '2026-11-02',
        generarIdEjercicioEnSesion: () => `ej-ses-${Math.random()}`,
      });

      expect(sesion.modalidad).toBe(ModalidadPlan.CIRCUITO_SEMANAL);
      expect(sesion.semanaSeleccionada).toBe(2);
      expect(sesion.ejercicios).toHaveLength(2);

      // E1: Sentadilla semana 2 -> 4 vueltas (series), 12 reps, RIR 1, micropausa 30, macropausa 90
      const ejSes1 = sesion.ejercicios[0];
      expect(ejSes1.bloque).toBe(BloqueEstructura.E1);
      expect(ejSes1.series).toHaveLength(4);
      expect(ejSes1.prescripcion.cantidadSeries).toBe(4);
      expect(ejSes1.prescripcion.repeticionesPrescritas).toBe(12);
      expect(ejSes1.prescripcion.cargaKg?.valor).toBe(60);
      expect(ejSes1.rirObjetivo).toBe(1);
      expect(ejSes1.micropausaSegundos).toBe(30);
      expect(ejSes1.macropausaSegundos).toBe(90);

      // E2: Plancha semana 2 -> 3 vueltas (series), 45 segs, micropausa 20, macropausa 60
      const ejSes2 = sesion.ejercicios[1];
      expect(ejSes2.bloque).toBe(BloqueEstructura.E2);
      expect(ejSes2.series).toHaveLength(3);
      expect(ejSes2.prescripcion.cantidadSeries).toBe(3);
      expect(ejSes2.prescripcion.segundosPrescritos).toBe(45);
      expect(ejSes2.micropausaSegundos).toBe(20);
      expect(ejSes2.macropausaSegundos).toBe(60);
    });

    it('soporta planes legados INDIVIDUAL sin exigir semana', () => {
      const ej1 = crearEjercicio('ej-1', 'Sentadilla');
      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-legado',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.INDIVIDUAL,
        nombre: 'Plan Tradicional',
        objetivoEntrenamiento: 'Hipertrofia',
        fechaInicioPropuesta: '2026-11-02',
        semanas: 4,
      });

      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                datosPrescripcion: {
                  cantidadSeries: 3,
                  repeticionesPrescritas: 10,
                  descansoSegundos: 60,
                  cargaKg: 40,
                },
              },
            ],
          },
        ],
      });

      plan.publicar({
        fechaActualArgentina: '2026-11-02',
        instantePublicacion: new Date('2026-11-02T10:00:00Z'),
        ejerciciosPorId: new Map([[ej1.id, ej1]]),
        planesPublicadosExistentes: [],
      });

      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'sesion-legada',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: 'dia-1',
        fechaActualArgentina: '2026-11-02',
        generarIdEjercicioEnSesion: () => `ej-ses-${Math.random()}`,
      });

      expect(sesion.modalidad).toBe(ModalidadPlan.INDIVIDUAL);
      expect(sesion.semanaSeleccionada).toBeNull();
      expect(sesion.ejercicios[0].series).toHaveLength(3);
      expect(sesion.ejercicios[0].bloque).toBeNull();
    });

    it('permite cambiar explícitamente un borrador INDIVIDUAL a CIRCUITO_SEMANAL preservando IDs y cargas', () => {
      const ej1 = crearEjercicio('ej-1', 'Press de banca', ModalidadEjercicio.REPETICIONES, true);
      const ej2 = crearEjercicio('ej-2', 'Remo con barra', ModalidadEjercicio.REPETICIONES, true);

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-conv',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.INDIVIDUAL,
        nombre: 'Plan en transición',
        semanas: 4,
      });

      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                datosPrescripcion: {
                  cantidadSeries: 4,
                  repeticionesPrescritas: 8,
                  descansoSegundos: 90,
                  cargaKg: 75.5,
                },
              },
              {
                id: 'oc-2',
                ejercicio: ej2,
                datosPrescripcion: {
                  cantidadSeries: 3,
                  repeticionesPrescritas: 10,
                  descansoSegundos: 60,
                  cargaKg: 50,
                },
              },
            ],
          },
        ],
      });

      expect(plan.modalidad).toBe(ModalidadPlan.INDIVIDUAL);
      expect(plan.dias[0].ocurrencias[0].datosBorrador.cantidadSeries).toBe(4);
      expect(plan.dias[0].ocurrencias[0].datosBorrador.cargaKg?.valor).toBe(75.5);

      // Ahora el profesor cambia explícitamente a CIRCUITO_SEMANAL, asigna bloques E1 y E2 y configura semanas
      plan.actualizarBorrador({
        revisionEsperada: 2,
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: {
                  cargaKg: 80,
                },
              },
              {
                id: 'oc-2',
                ejercicio: ej2,
                bloque: BloqueEstructura.E2,
                datosPrescripcion: {
                  cargaKg: 55,
                },
              },
            ],
          },
        ],
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 30,
            macropausaSegundos: 120,
            semanas: [{ semana: 1, vueltas: 3, repeticiones: 12, rirObjetivo: 2 }],
          },
          {
            estructura: BloqueEstructura.E2,
            micropausaSegundos: 20,
            macropausaSegundos: 90,
            semanas: [{ semana: 1, vueltas: 4, repeticiones: 10, rirObjetivo: 1 }],
          },
        ],
      });

      expect(plan.modalidad).toBe(ModalidadPlan.CIRCUITO_SEMANAL);
      expect(plan.revision).toBe(3);
      expect(plan.dias[0].ocurrencias[0].id).toBe('oc-1');
      expect(plan.dias[0].ocurrencias[0].bloque).toBe(BloqueEstructura.E1);
      expect(plan.dias[0].ocurrencias[0].datosBorrador.cantidadSeries).toBeNull();
      expect(plan.dias[0].ocurrencias[0].datosBorrador.repeticionesPrescritas).toBeNull();
      expect(plan.dias[0].ocurrencias[0].datosBorrador.descansoSegundos).toBeNull();
      expect(plan.dias[0].ocurrencias[0].datosBorrador.cargaKg?.valor).toBe(80);

      expect(plan.dias[0].ocurrencias[1].id).toBe('oc-2');
      expect(plan.dias[0].ocurrencias[1].bloque).toBe(BloqueEstructura.E2);
      expect(plan.dias[0].ocurrencias[1].datosBorrador.cargaKg?.valor).toBe(55);

      const confE1 = plan.configuracionEstructuras.find(
        (c) => c.estructura === BloqueEstructura.E1,
      );
      expect(confE1).toBeDefined();
      expect(confE1?.micropausaSegundos).toBe(30);
      expect(confE1?.semanas[0].vueltas).toBe(3);
    });

    it('rechaza revertir un plan en CIRCUITO_SEMANAL a INDIVIDUAL con error de dominio', () => {
      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-circ',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        semanas: 4,
      });

      expect(() => {
        plan.actualizarBorrador({
          revisionEsperada: 1,
          modalidad: ModalidadPlan.INDIVIDUAL,
        });
      }).toThrow(/no se permite revertir un plan en circuito a la modalidad individual/i);
    });

    it('permite guardar un borrador incompleto en CIRCUITO_SEMANAL sin perder modalidad y rechaza publicar con PRESCRIPCION_INCOMPLETA', () => {
      const ej1 = crearEjercicio('ej-1', 'Sentadilla', ModalidadEjercicio.REPETICIONES, true);
      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-incompleto',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        nombre: 'Borrador en construcción',
        objetivoEntrenamiento: 'Fuerza funcional',
        semanas: 4,
        fechaInicioPropuesta: '2026-11-02',
      });

      // Guardar borrador con ejercicios pero matriz semanal vacía / incompleta
      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ej1,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 60 },
              },
            ],
          },
        ],
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 30,
            macropausaSegundos: 60,
            semanas: [
              // Solo semana 1 definida parcialmente, semanas 2..4 sin definir
              { semana: 1, vueltas: null, repeticiones: null },
            ],
          },
        ],
      });

      // El borrador se guarda correctamente conservando CIRCUITO_SEMANAL
      expect(plan.modalidad).toBe(ModalidadPlan.CIRCUITO_SEMANAL);
      expect(plan.revision).toBe(2);
      expect(plan.dias[0].ocurrencias[0].bloque).toBe(BloqueEstructura.E1);

      // Al intentar publicar, se rechaza porque la matriz semanal está incompleta
      expect(() => {
        plan.publicar({
          fechaActualArgentina: '2026-11-02',
          instantePublicacion: new Date('2026-11-02T10:00:00Z'),
          ejerciciosPorId: new Map([[ej1.id, ej1]]),
          planesPublicadosExistentes: [],
        });
      }).toThrow(/es obligatorio definir las vueltas de la semana 1/i);
    });

    it('calentamiento por día: no consume bloques E1/E2/E3, no sustituye ejercicios principales, valida prescripción al publicar y se copia como snapshot de consulta en sesión sin participar del semáforo', () => {
      const ejMovilidad = crearEjercicio(
        'ej-mov',
        'Movilidad torácica',
        ModalidadEjercicio.REPETICIONES,
        false,
      );
      const ejPrincipal = crearEjercicio(
        'ej-prin',
        'Sentadilla',
        ModalidadEjercicio.REPETICIONES,
        true,
      );

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-calentamiento',
        alumnoId: 'alumno-1',
        autorId: 'profesor-1',
        modalidad: ModalidadPlan.CIRCUITO_SEMANAL,
        nombre: 'Plan con Calentamiento',
        objetivoEntrenamiento: 'Fuerza con entrada en calor estructurada',
        fechaInicioPropuesta: '2026-11-02',
        semanas: 2,
      });

      // Solo calentamiento sin ejercicios principales: guarda borrador pero rechaza publicar
      plan.actualizarBorrador({
        revisionEsperada: 1,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [],
            calentamiento: [
              {
                id: 'cal-1',
                ejercicio: ejMovilidad,
                notaCalentamiento: 'Respiración controlada',
                datosPrescripcion: {
                  cantidadSeries: 2,
                  repeticionesPrescritas: null,
                  segundosPrescritos: null,
                },
              },
            ],
          },
        ],
      });

      expect(plan.dias[0].calentamiento).toHaveLength(1);
      expect(plan.dias[0].calentamiento[0].bloque).toBeNull();
      expect(plan.dias[0].bloquesUtilizados()).toHaveLength(0);

      expect(() =>
        plan.publicar({
          fechaActualArgentina: '2026-11-02',
          instantePublicacion: new Date('2026-11-02T10:00:00Z'),
          ejerciciosPorId: new Map([[ejMovilidad.id, ejMovilidad]]),
          planesPublicadosExistentes: [],
        }),
      ).toThrow(/al menos un ejercicio/i);

      // Agregamos ejercicio principal pero dejamos calentamiento con repeticiones faltantes -> rechaza al publicar
      plan.actualizarBorrador({
        revisionEsperada: 2,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ejPrincipal,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 60 },
              },
            ],
            calentamiento: [
              {
                id: 'cal-1',
                ejercicio: ejMovilidad,
                notaCalentamiento: 'Respiración controlada',
                datosPrescripcion: {
                  cantidadSeries: 2,
                  repeticionesPrescritas: null,
                  segundosPrescritos: null,
                },
              },
            ],
          },
        ],
        configuracionEstructuras: [
          {
            estructura: BloqueEstructura.E1,
            micropausaSegundos: 30,
            macropausaSegundos: 90,
            semanas: [
              { semana: 1, vueltas: 3, repeticiones: 8, rirObjetivo: 2 },
              { semana: 2, vueltas: 4, repeticiones: 8, rirObjetivo: 1 },
            ],
          },
        ],
      });

      expect(() =>
        plan.publicar({
          fechaActualArgentina: '2026-11-02',
          instantePublicacion: new Date('2026-11-02T10:00:00Z'),
          ejerciciosPorId: new Map([
            [ejMovilidad.id, ejMovilidad],
            [ejPrincipal.id, ejPrincipal],
          ]),
          planesPublicadosExistentes: [],
        }),
      ).toThrow(/repeticiones de calentamiento/i);

      // Completamos calentamiento y publicamos
      plan.actualizarBorrador({
        revisionEsperada: 3,
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ejPrincipal,
                bloque: BloqueEstructura.E1,
                datosPrescripcion: { cargaKg: 60 },
              },
            ],
            calentamiento: [
              {
                id: 'cal-1',
                ejercicio: ejMovilidad,
                notaCalentamiento: 'Respiración controlada',
                datosPrescripcion: {
                  cantidadSeries: 2,
                  repeticionesPrescritas: 10,
                  segundosPrescritos: null,
                },
              },
            ],
          },
        ],
      });

      expect(plan.obtenerIdsEjerciciosImplicados()).toEqual(['ej-mov', 'ej-prin']);

      plan.publicar({
        fechaActualArgentina: '2026-11-02',
        instantePublicacion: new Date('2026-11-02T10:00:00Z'),
        ejerciciosPorId: new Map([
          [ejMovilidad.id, ejMovilidad],
          [ejPrincipal.id, ejPrincipal],
        ]),
        planesPublicadosExistentes: [],
      });

      expect(plan.estado).toBe(EstadoPlan.PUBLICADO);
      expect(plan.dias[0].calentamiento[0].fichaPublicada?.nombre).toBe('Movilidad torácica');

      // Al iniciar sesión en Semana 2 (4 vueltas), el calentamiento aparece UNA SOLA VEZ y no entra en ejercicios registrables
      let seqId = 1;
      const sesion = SesionEntrenamiento.iniciarDesdeDiaPlan({
        id: 'ses-cal-1',
        alumnoId: 'alumno-1',
        plan,
        diaPlanId: 'dia-1',
        semana: 2,
        fechaActualArgentina: '2026-11-02',
        generarIdEjercicioEnSesion: () => `id-${seqId++}`,
      });

      expect(sesion.calentamiento).toHaveLength(1);
      expect(sesion.calentamiento[0].fichaEjercicio.nombre).toBe('Movilidad torácica');
      expect(sesion.calentamiento[0].prescripcion.cantidadSeries).toBe(2);
      expect(sesion.calentamiento[0].prescripcion.repeticionesPrescritas).toBe(10);
      expect(sesion.calentamiento[0].nota).toBe('Respiración controlada');
      expect(sesion.ejercicios).toHaveLength(1);
      expect(sesion.ejercicios[0].series).toHaveLength(4);
    });
  });
});
