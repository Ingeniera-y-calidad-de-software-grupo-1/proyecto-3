import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import { Ejercicio } from '../catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { CargaKg } from './carga-kg.vo';
import { CondicionVigenciaPlan } from './condicion-vigencia.enum';
import { DatosPrescripcionBorrador } from './datos-prescripcion-borrador.vo';
import { EstadoPlan } from './estado-plan.enum';
import { obtenerFechaLocalArgentina } from './fecha-argentina.util';
import { ModalidadPlan } from './modalidad-plan.enum';
import { PlanEntrenamiento } from './plan-entrenamiento.entity';
import { Prescripcion } from './prescripcion.vo';
import { VigenciaPlan } from './vigencia-plan.vo';

describe('Dominio de Planificación: CargaKg, Prescripcion, VigenciaPlan y PlanEntrenamiento (HU-04, HU-05, MR-07 a MR-10)', () => {
  function crearEjercicioRepeticionesConCarga(
    id = 'ej-1',
    nombre = 'Sentadilla con barra',
  ): Ejercicio {
    return Ejercicio.crear({
      id,
      nombre,
      grupoMuscular: 'Cuádriceps',
      modalidad: ModalidadEjercicio.REPETICIONES,
      admiteCarga: true,
      convencionCarga: ConvencionCarga.TOTAL,
      indicaciones: 'Descenso controlado hasta romper el paralelo.',
      enlaceVideo: 'https://www.youtube.com/watch?v=ABCDEFGHIJK',
    });
  }

  function crearEjercicioTiempoSinCarga(id = 'ej-2', nombre = 'Plancha isométrica'): Ejercicio {
    return Ejercicio.crear({
      id,
      nombre,
      grupoMuscular: 'Zona media',
      modalidad: ModalidadEjercicio.TIEMPO,
      admiteCarga: false,
      indicaciones: 'Abdomen activo.',
    });
  }

  describe('CargaKg y Prescripcion (MR-08, MCA-04.3)', () => {
    it('acepta 0 y decimales de hasta 2 dígitos (12.50), distingue ausencia (null) de 0 y rechaza negativos o más de 2 decimales (12.125) sin redondear', () => {
      const cero = CargaKg.crear(0);
      expect(cero.valor).toBe(0);
      expect(cero.esCero()).toBe(true);
      expect(cero.esPositiva()).toBe(false);

      const doceConCincuenta = CargaKg.crear(12.5);
      expect(doceConCincuenta.valor).toBe(12.5);
      expect(doceConCincuenta.centesimas).toBe(1250);
      expect(doceConCincuenta.esPositiva()).toBe(true);

      expect(CargaKg.desdeEntradaOpcional(null)).toBeNull();
      expect(CargaKg.desdeEntradaOpcional(undefined)).toBeNull();

      expect(() => CargaKg.crear(-1)).toThrow(/no puede ser negativa/i);
      expect(() => CargaKg.crear(12.125)).toThrow(/dos decimales/i);
      expect(() => CargaKg.crear(Number.NaN)).toThrow(/número finito/i);
      expect(() => CargaKg.crear(Number.POSITIVE_INFINITY)).toThrow(/número finito/i);
    });

    it('valida Prescripcion según modalidad y rechaza series/objetivos <= 0, descansos negativos, mezcla de modalidades o carga positiva en ejercicios sin carga externa', () => {
      const prescReps = Prescripcion.crear({
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        cantidadSeries: 4,
        repeticionesPrescritas: 10,
        descansoSegundos: 90,
        cargaKg: CargaKg.crear(60),
      });
      expect(prescReps.objetivo).toBe(10);
      expect(prescReps.cargaKg?.valor).toBe(60);

      // Sin carga externa admite ausencia (null) o 0 kg, pero rechaza carga > 0
      const prescTiempoCero = Prescripcion.crear({
        modalidad: ModalidadEjercicio.TIEMPO,
        admiteCarga: false,
        convencionCarga: null,
        cantidadSeries: 3,
        segundosPrescritos: 45,
        descansoSegundos: 0,
        cargaKg: CargaKg.crear(0),
      });
      expect(prescTiempoCero.objetivo).toBe(45);

      expect(() =>
        Prescripcion.crear({
          modalidad: ModalidadEjercicio.TIEMPO,
          admiteCarga: false,
          convencionCarga: null,
          cantidadSeries: 3,
          segundosPrescritos: 45,
          descansoSegundos: 30,
          cargaKg: CargaKg.crear(5),
        }),
      ).toThrow(/no admite carga externa/i);

      expect(() =>
        Prescripcion.crear({
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: true,
          convencionCarga: ConvencionCarga.TOTAL,
          cantidadSeries: 0,
          repeticionesPrescritas: 10,
          descansoSegundos: 60,
        }),
      ).toThrow(/series/i);

      expect(() =>
        Prescripcion.crear({
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: true,
          convencionCarga: ConvencionCarga.TOTAL,
          cantidadSeries: 3,
          repeticionesPrescritas: 10,
          segundosPrescritos: 30,
          descansoSegundos: 60,
        }),
      ).toThrow(/mezclar/i);
    });
  });

  describe('VigenciaPlan y fechas inclusivas en Argentina (MR-09, MCA-05.2, MCA-05.3)', () => {
    it('calcula fin = inicio + 7 * semanas - 1 días (ej. inicio 2026-10-19 con 4 semanas termina el 2026-11-15) y detecta solapamientos incluidos los extremos', () => {
      const vigencia1 = VigenciaPlan.crearParaPublicacion('2026-10-19', 4, '2026-10-19');
      expect(vigencia1.fechaInicio).toBe('2026-10-19');
      expect(vigencia1.fechaFin).toBe('2026-11-15');
      expect(vigencia1.condicionVigencia('2026-10-18')).toBe(CondicionVigenciaPlan.FUTURO);
      expect(vigencia1.condicionVigencia('2026-10-19')).toBe(CondicionVigenciaPlan.VIGENTE);
      expect(vigencia1.condicionVigencia('2026-11-15')).toBe(CondicionVigenciaPlan.VIGENTE);
      expect(vigencia1.condicionVigencia('2026-11-16')).toBe(CondicionVigenciaPlan.VENCIDO);

      // Otro plan desde 2026-11-15 se superpone en el extremo final (rechazado)
      const vigenciaSolapadaExtremo = VigenciaPlan.crearParaPublicacion(
        '2026-11-15',
        2,
        '2026-10-19',
      );
      expect(vigencia1.seSuperponeCon(vigenciaSolapadaExtremo)).toBe(true);

      // Otro plan desde 2026-11-16 (día siguiente al fin anterior) no se superpone (aceptado)
      const vigenciaSiguienteDia = VigenciaPlan.crearParaPublicacion('2026-11-16', 2, '2026-10-19');
      expect(vigencia1.seSuperponeCon(vigenciaSiguienteDia)).toBe(false);

      // Rechaza inicio en el pasado o semanas fuera de 1..4
      expect(() => VigenciaPlan.crearParaPublicacion('2026-10-18', 2, '2026-10-19')).toThrow(
        /anterior a la fecha actual/i,
      );
      expect(() => VigenciaPlan.crearParaPublicacion('2026-10-19', 0, '2026-10-19')).toThrow(
        /1 a 4 semanas/i,
      );
      expect(() => VigenciaPlan.crearParaPublicacion('2026-10-19', 5, '2026-10-19')).toThrow(
        /1 a 4 semanas/i,
      );

      // Zona America/Argentina/Buenos_Aires (UTC-3): 2026-10-20T01:30:00Z sigue siendo 2026-10-19 en Argentina
      const fechaArg = obtenerFechaLocalArgentina(new Date('2026-10-20T01:30:00.000Z'));
      expect(fechaArg).toBe('2026-10-19');
    });
  });

  describe('PlanEntrenamiento: borradores, ocurrencias repetidas, reordenamiento, revisión y publicación (MCA-04.1 a MCA-04.5, MCA-05.1 a MCA-05.5)', () => {
    it('MCA-04.1, MCA-04.2 y MCA-04.4: permite crear un borrador incompleto sin convertir ausencias en cero, repetir un mismo ejercicio con prescripciones distintas y reordenar días y ocurrencias conservando sus IDs', () => {
      const ejSentadilla = crearEjercicioRepeticionesConCarga();
      const ejPlancha = crearEjercicioTiempoSinCarga();

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-1',
        alumnoId: 'alu-1',
        autorId: 'profe-a',
      });

      expect(plan.estado).toBe(EstadoPlan.BORRADOR);
      expect(plan.revision).toBe(1);
      expect(plan.nombre).toBeNull();
      expect(plan.objetivoEntrenamiento).toBeNull();
      expect(plan.dias).toHaveLength(0);

      const dia1 = plan.agregarDia('dia-a');
      const dia2 = plan.agregarDia('dia-b');
      expect(dia1.orden).toBe(1);
      expect(dia2.orden).toBe(2);

      // Repetir el mismo ejercicio en el mismo día crea dos ocurrencias con IDs propios y prescripciones independientes
      const ocPesada = plan.agregarOcurrencia('dia-a', {
        idOcurrencia: 'oc-1',
        ejercicio: ejSentadilla,
        datosPrescripcion: {
          cantidadSeries: 4,
          repeticionesPrescritas: 6,
          descansoSegundos: 120,
          cargaKg: 80,
        },
      });

      const ocBombeoIncompleta = plan.agregarOcurrencia('dia-a', {
        idOcurrencia: 'oc-2',
        ejercicio: ejSentadilla,
        datosPrescripcion: {
          cantidadSeries: 3,
          repeticionesPrescritas: null,
          descansoSegundos: null,
          cargaKg: null,
        },
      });

      const ocPlancha = plan.agregarOcurrencia('dia-b', {
        idOcurrencia: 'oc-3',
        ejercicio: ejPlancha,
        datosPrescripcion: {
          cantidadSeries: 3,
          segundosPrescritos: 45,
          descansoSegundos: 30,
        },
      });

      expect(ocPesada.id).not.toBe(ocBombeoIncompleta.id);
      expect(ocPesada.datosBorrador.cargaKg?.valor).toBe(80);
      // Las ausencias en el borrador se conservan como null, nunca convertidas en 0
      expect(ocBombeoIncompleta.datosBorrador.repeticionesPrescritas).toBeNull();
      expect(ocBombeoIncompleta.datosBorrador.descansoSegundos).toBeNull();
      expect(ocBombeoIncompleta.datosBorrador.cargaKg).toBeNull();
      expect(ocPlancha.datosBorrador.segundosPrescritos).toBe(45);

      // Reordenar ocurrencias dentro de dia-a conserva sus IDs y prescripciones
      plan.ordenarOcurrencias('dia-a', ['oc-2', 'oc-1']);
      expect(plan.dias[0].ocurrencias.map((o) => o.id)).toEqual(['oc-2', 'oc-1']);
      expect(plan.dias[0].ocurrencias[0].orden).toBe(1);
      expect(plan.dias[0].ocurrencias[1].orden).toBe(2);
      expect(plan.dias[0].ocurrencias[1].datosBorrador.cargaKg?.valor).toBe(80);

      // Reordenar días conserva sus IDs y sus ocurrencias
      plan.ordenarDias(['dia-b', 'dia-a']);
      expect(plan.dias.map((d) => d.id)).toEqual(['dia-b', 'dia-a']);
      expect(plan.dias[0].orden).toBe(1);
      expect(plan.dias[1].orden).toBe(2);

      // Quitar una ocurrencia renumera las restantes
      plan.quitarOcurrencia('dia-a', 'oc-2');
      expect(plan.dias[1].ocurrencias).toHaveLength(1);
      expect(plan.dias[1].ocurrencias[0].id).toBe('oc-1');
      expect(plan.dias[1].ocurrencias[0].orden).toBe(1);
    });

    it('MCA-04.5: rechaza actualizar el borrador cuando la revisión esperada está desactualizada sin sobrescribir el primer guardado', () => {
      const ejSentadilla = crearEjercicioRepeticionesConCarga();
      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-rev',
        alumnoId: 'alu-1',
        autorId: 'profe-a',
        nombre: 'Borrador inicial',
      });

      expect(plan.revision).toBe(1);

      // Primera pantalla guarda con revisionEsperada = 1 -> pasa a revision = 2
      plan.actualizarBorrador({
        revisionEsperada: 1,
        nombre: 'Fuerza Base - Guardado Pantalla 1',
        objetivoEntrenamiento: 'Aumentar fuerza en tren inferior',
        dias: [
          {
            id: 'dia-1',
            ocurrencias: [
              {
                id: 'oc-1',
                ejercicio: ejSentadilla,
                datosPrescripcion: {
                  cantidadSeries: 4,
                  repeticionesPrescritas: 8,
                  descansoSegundos: 90,
                  cargaKg: 60,
                },
              },
            ],
          },
        ],
      });

      expect(plan.revision).toBe(2);
      expect(plan.nombre).toBe('Fuerza Base - Guardado Pantalla 1');

      // Segunda pantalla intenta guardar usando todavía revisionEsperada = 1 -> rechazado
      expect(() =>
        plan.actualizarBorrador({
          revisionEsperada: 1,
          nombre: 'Intento Sobrescritura Pantalla 2',
        }),
      ).toThrow(/modificado desde otra pantalla/i);

      expect(plan.nombre).toBe('Fuerza Base - Guardado Pantalla 1');
      expect(plan.revision).toBe(2);
    });

    it('MCA-05.1 a MCA-05.5 y MCA-03.4 / MCA-03.5: rechaza publicar borrador incompleto, ejercicio desactivado o prescripción incompatible tras cambio de catálogo; al publicar copia FichaEjercicio inmutable y bloquea ediciones posteriores', () => {
      const ejSentadilla = crearEjercicioRepeticionesConCarga('ej-1', 'Sentadilla libre');
      const ejPlancha = crearEjercicioTiempoSinCarga('ej-2', 'Plancha abdominal');

      const plan = PlanEntrenamiento.crearBorrador({
        id: 'plan-pub',
        alumnoId: 'alu-1',
        autorId: 'profe-a',
        modalidad: ModalidadPlan.INDIVIDUAL,
        nombre: 'Plan Hipertrofia Octubre',
        objetivoEntrenamiento: 'Hipertrofia y estabilidad de zona media',
        preparacionFisica: '10 minutos de movilidad articular general.',
        fechaInicioPropuesta: '2026-10-19',
        semanas: 4,
      });

      plan.agregarDia('dia-1');
      plan.agregarOcurrencia('dia-1', {
        idOcurrencia: 'oc-1',
        ejercicio: ejSentadilla,
        datosPrescripcion: {
          cantidadSeries: 4,
          repeticionesPrescritas: null, // Incompleto aún
          descansoSegundos: 90,
          cargaKg: 70,
        },
      });

      const mapaCatalogo = new Map<string, Ejercicio>([
        [ejSentadilla.id, ejSentadilla],
        [ejPlancha.id, ejPlancha],
      ]);

      // 1) Falla por prescripción incompleta
      expect(() =>
        plan.publicar({
          fechaActualArgentina: '2026-10-19',
          instantePublicacion: new Date('2026-10-19T12:00:00Z'),
          ejerciciosPorId: mapaCatalogo,
          planesPublicadosExistentes: [],
        }),
      ).toThrow(/Falta indicar las repeticiones prescritas/i);

      expect(plan.estado).toBe(EstadoPlan.BORRADOR);

      // Completamos la prescripción
      plan.definirPrescripcion(
        'dia-1',
        'oc-1',
        DatosPrescripcionBorrador.crear({
          modalidadReferencia: ModalidadEjercicio.REPETICIONES,
          admiteCargaReferencia: true,
          convencionCargaReferencia: ConvencionCarga.TOTAL,
          cantidadSeries: 4,
          repeticionesPrescritas: 10,
          descansoSegundos: 90,
          cargaKg: 70,
        }),
      );

      // 2) MCA-05.1: Si antes de publicar el ejercicio en el catálogo cambió su convención o modalidad, rechaza identificando qué corregir
      const ejSentadillaCambiada = Ejercicio.reconstruir({
        id: ejSentadilla.id,
        nombre: ejSentadilla.nombre,
        grupoMuscular: ejSentadilla.grupoMuscular,
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.POR_MANCUERNA,
        indicaciones: ejSentadilla.indicaciones,
        video: ejSentadilla.video,
        activo: true,
        usadoEnPlanPublicado: false,
      });

      expect(() =>
        plan.publicar({
          fechaActualArgentina: '2026-10-19',
          instantePublicacion: new Date('2026-10-19T12:00:00Z'),
          ejerciciosPorId: new Map([[ejSentadilla.id, ejSentadillaCambiada]]),
          planesPublicadosExistentes: [],
        }),
      ).toThrow(/cambió su modalidad o convención de carga/i);

      // 3) MCA-03.5: Si el ejercicio fue desactivado en el catálogo antes de publicar, rechaza indicando cuál corregir
      const ejSentadillaInactiva = Ejercicio.reconstruir({
        id: ejSentadilla.id,
        nombre: ejSentadilla.nombre,
        grupoMuscular: ejSentadilla.grupoMuscular,
        modalidad: ejSentadilla.modalidad,
        admiteCarga: ejSentadilla.admiteCarga,
        convencionCarga: ejSentadilla.convencionCarga,
        indicaciones: ejSentadilla.indicaciones,
        video: ejSentadilla.video,
        activo: false,
        usadoEnPlanPublicado: false,
      });

      expect(() =>
        plan.publicar({
          fechaActualArgentina: '2026-10-19',
          instantePublicacion: new Date('2026-10-19T12:00:00Z'),
          ejerciciosPorId: new Map([[ejSentadilla.id, ejSentadillaInactiva]]),
          planesPublicadosExistentes: [],
        }),
      ).toThrow(/fue desactivado en el catálogo/i);

      // 4) Publicación exitosa con ejercicio activo y compatible
      plan.publicar({
        fechaActualArgentina: '2026-10-19',
        instantePublicacion: new Date('2026-10-19T12:00:00Z'),
        ejerciciosPorId: mapaCatalogo,
        planesPublicadosExistentes: [],
      });

      expect(plan.estado).toBe(EstadoPlan.PUBLICADO);
      expect(plan.vigenciaPublicada?.fechaInicio).toBe('2026-10-19');
      expect(plan.vigenciaPublicada?.fechaFin).toBe('2026-11-15');

      const ocPublicada = plan.dias[0].ocurrencias[0];
      expect(ocPublicada.fichaPublicada?.nombre).toBe('Sentadilla libre');
      expect(ocPublicada.fichaPublicada?.indicaciones).toBe(
        'Descenso controlado hasta romper el paralelo.',
      );
      expect(ocPublicada.fichaPublicada?.video?.videoId).toBe('ABCDEFGHIJK');
      expect(ocPublicada.prescripcionPublicada?.cantidadSeries).toBe(4);
      expect(ocPublicada.prescripcionPublicada?.repeticionesPrescritas).toBe(10);
      expect(ocPublicada.prescripcionPublicada?.cargaKg?.valor).toBe(70);

      // 5) MCA-03.4 / MCA-05.4: Editar posteriormente indicaciones o video en el catálogo NO altera la FichaEjercicio ya copiada en el plan publicado
      ejSentadilla.marcarUsadoEnPlanPublicado();
      ejSentadilla.editar({
        nombre: ejSentadilla.nombre,
        grupoMuscular: ejSentadilla.grupoMuscular,
        modalidad: ejSentadilla.modalidad,
        admiteCarga: ejSentadilla.admiteCarga,
        convencionCarga: ejSentadilla.convencionCarga,
        indicaciones: 'Indicaciones nuevas en catálogo',
        enlaceVideo: 'https://youtu.be/11111111111',
      });
      ejSentadilla.desactivar();

      expect(ocPublicada.fichaPublicada?.indicaciones).toBe(
        'Descenso controlado hasta romper el paralelo.',
      );
      expect(ocPublicada.fichaPublicada?.video?.videoId).toBe('ABCDEFGHIJK');

      // 6) MCA-05.4: Un plan publicado es inmutable ante cualquier intento de edición
      expect(() =>
        plan.actualizarBorrador({
          revisionEsperada: plan.revision,
          nombre: 'Cambio prohibido',
        }),
      ).toThrow(/inmutable/i);

      expect(() => plan.agregarDia('dia-extra')).toThrow(/inmutable/i);

      // 7) MCA-05.5: Repetir la misma publicación devuelve sin error ni duplicación, pero intentar publicar con otras fechas se rechaza
      expect(() =>
        plan.publicar({
          fechaActualArgentina: '2026-10-19',
          instantePublicacion: new Date('2026-10-19T12:05:00Z'),
          ejerciciosPorId: mapaCatalogo,
          planesPublicadosExistentes: [],
        }),
      ).not.toThrow();

      expect(() =>
        plan.publicar({
          fechaInicio: '2026-10-20',
          semanas: 4,
          fechaActualArgentina: '2026-10-19',
          instantePublicacion: new Date('2026-10-19T12:05:00Z'),
          ejerciciosPorId: mapaCatalogo,
          planesPublicadosExistentes: [],
        }),
      ).toThrow(/inmutable/i);
    });
  });
});
