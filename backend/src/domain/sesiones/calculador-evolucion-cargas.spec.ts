import { ConvencionCarga } from '../catalogo/convencion-carga.enum';
import { ModalidadEjercicio } from '../catalogo/modalidad-ejercicio.enum';
import { CargaKg } from '../planes/carga-kg.vo';
import { FichaEjercicio } from '../planes/ficha-ejercicio.vo';
import { Prescripcion } from '../planes/prescripcion.vo';
import { CalculadorEvolucionCargas } from './calculador-evolucion-cargas.service';
import { EjercicioEnSesion } from './ejercicio-en-sesion.entity';
import { EstadoSerie } from './estado-serie.enum';
import { EstadoSesion } from './estado-sesion.enum';
import { Motivo } from './motivo.vo';
import { SerieRegistrada } from './serie-registrada.entity';
import { SesionEntrenamiento } from './sesion-entrenamiento.entity';

describe('Dominio CalculadorEvolucionCargas (HU-09, MR-16, DOC-02-HU §CA-09.3..CA-09.5, DOC-03-DOM §10)', () => {
  const ejercicioConCargaId = 'ej-banca-01';
  const ejercicioSinCargaId = 'ej-flexiones-02';

  const fichaBanca = FichaEjercicio.reconstruir({
    nombre: 'Press de Banca',
    grupoMuscular: 'Pecho',
    modalidad: ModalidadEjercicio.REPETICIONES,
    admiteCarga: true,
    convencionCarga: ConvencionCarga.TOTAL,
    indicaciones: null,
    video: null,
  });

  function fabricarSesion(props: {
    id: string;
    alumnoId?: string;
    estado?: EstadoSesion;
    iniciadaEn: Date;
    nombreDia?: string;
    ejercicios: EjercicioEnSesion[];
  }): SesionEntrenamiento {
    return SesionEntrenamiento.reconstruir({
      id: props.id,
      alumnoId: props.alumnoId ?? 'alumno-01',
      planId: 'plan-01',
      versionPlan: 1,
      nombrePlan: 'Plan Inicial',
      diaPlanId: 'dia-01',
      ordenDia: 1,
      nombreDia: props.nombreDia ?? 'Día 1 - Pecho',
      estado: props.estado ?? EstadoSesion.FINALIZADA,
      revision: 2,
      ejercicios: props.ejercicios,
      motivoCancelacion: null,
      iniciadaEn: props.iniciadaEn,
      actualizadaEn: props.iniciadaEn,
      cerradaEn: props.iniciadaEn,
    });
  }

  function fabricarEjercicioEnSesion(props: {
    id: string;
    ejercicioId: string;
    orden?: number;
    series: SerieRegistrada[];
    ficha?: FichaEjercicio;
    prescripcion?: Prescripcion;
  }): EjercicioEnSesion {
    const presc =
      props.prescripcion ??
      Prescripcion.crear({
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        cantidadSeries: props.series.length,
        repeticionesPrescritas: 10,
        segundosPrescritos: null,
        descansoSegundos: 60,
        cargaKg: CargaKg.crear(20),
      });

    return EjercicioEnSesion.reconstruir({
      id: props.id,
      ocurrenciaPlanId: `oc-${props.id}`,
      ejercicioId: props.ejercicioId,
      orden: props.orden ?? 1,
      fichaEjercicio: props.ficha ?? fichaBanca,
      prescripcion: presc,
      series: props.series,
      percepcion: null,
    });
  }

  function fabricarSerie(props: {
    ordinal: number;
    estado: EstadoSerie;
    carga?: number | null;
    cumplio?: boolean | null;
    motivo?: string | null;
  }): SerieRegistrada {
    return SerieRegistrada.reconstruir(
      {
        ordinal: props.ordinal,
        estado: props.estado,
        cumplioObjetivo: props.estado === EstadoSerie.REALIZADA ? (props.cumplio ?? true) : null,
        cargaUtilizada:
          props.carga !== undefined && props.carga !== null ? CargaKg.crear(props.carga) : null,
        motivoOmision: props.motivo ? Motivo.crear(props.motivo) : null,
      },
      true,
    );
  }

  it('informa No aplica evolución de cargas cuando el ejercicio no admite carga externa (CA-09.5)', () => {
    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioSinCargaId,
      admiteCarga: false,
      nombreEjercicio: 'Flexiones de brazo',
      convencionCarga: null,
      sesiones: [],
    });

    expect(resultado.aplicaEvolucion).toBe(false);
    expect(resultado.estado).toBe('NO_APLICA');
    expect(resultado.mensaje).toBe('No aplica evolución de cargas');
    expect(resultado.puntos).toHaveLength(0);
  });

  it('informa Sin registros cuando no existen sesiones o series realizadas para el ejercicio (CA-09.5)', () => {
    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [],
    });

    expect(resultado.aplicaEvolucion).toBe(true);
    expect(resultado.estado).toBe('SIN_REGISTROS');
    expect(resultado.mensaje).toBe('Sin registros');
    expect(resultado.puntos).toHaveLength(0);
  });

  it('calcula la carga máxima por sesión finalizada con series 20, 22.5 y 25 kg -> 25 kg (CA-09.3, SPMP)', () => {
    const series = [
      fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 20, cumplio: true }),
      fabricarSerie({ ordinal: 2, estado: EstadoSerie.REALIZADA, carga: 22.5, cumplio: true }),
      fabricarSerie({ ordinal: 3, estado: EstadoSerie.REALIZADA, carga: 25, cumplio: true }),
    ];
    const ej = fabricarEjercicioEnSesion({
      id: 'ejs-01',
      ejercicioId: ejercicioConCargaId,
      series,
    });
    const sesion = fabricarSesion({
      id: 'ses-01',
      iniciadaEn: new Date('2026-10-20T10:00:00-03:00'),
      ejercicios: [ej],
    });

    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [sesion],
    });

    expect(resultado.estado).toBe('UN_PUNTO');
    expect(resultado.puntos).toHaveLength(1);
    expect(resultado.puntos[0].cargaMaximaKg).toBe(25);
    expect(resultado.puntos[0].unidad).toBe('kg');
    expect(resultado.puntos[0].convencionCarga).toBe(ConvencionCarga.TOTAL);
    expect(resultado.puntos[0].sesionId).toBe('ses-01');
  });

  it('reúne múltiples ocurrencias del mismo ejercicio en la misma sesión para obtener un único máximo (CA-09.4, DOC-03-DOM §10)', () => {
    const oc1 = fabricarEjercicioEnSesion({
      id: 'ejs-01',
      ejercicioId: ejercicioConCargaId,
      orden: 1,
      series: [
        fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 20, cumplio: true }),
      ],
    });
    const oc2 = fabricarEjercicioEnSesion({
      id: 'ejs-02',
      ejercicioId: ejercicioConCargaId,
      orden: 2,
      series: [
        fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 30, cumplio: true }),
      ],
    });

    const sesion = fabricarSesion({
      id: 'ses-02',
      iniciadaEn: new Date('2026-10-21T10:00:00-03:00'),
      ejercicios: [oc1, oc2],
    });

    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [sesion],
    });

    expect(resultado.puntos).toHaveLength(1);
    expect(resultado.puntos[0].cargaMaximaKg).toBe(30);
  });

  it('incluye series realizadas aunque no hayan cumplido la prescripción (CA-09.3 / MR-16)', () => {
    const series = [
      fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 35, cumplio: false }),
    ];
    const ej = fabricarEjercicioEnSesion({
      id: 'ejs-03',
      ejercicioId: ejercicioConCargaId,
      series,
    });
    const sesion = fabricarSesion({
      id: 'ses-03',
      iniciadaEn: new Date('2026-10-22T10:00:00-03:00'),
      ejercicios: [ej],
    });

    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [sesion],
    });

    expect(resultado.puntos).toHaveLength(1);
    expect(resultado.puntos[0].cargaMaximaKg).toBe(35);
  });

  it('excluye sesiones en curso o canceladas y series omitidas (CA-09.4)', () => {
    const seriesSesionEnCurso = [
      fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 50, cumplio: true }),
    ];
    const ejEnCurso = fabricarEjercicioEnSesion({
      id: 'ejs-04',
      ejercicioId: ejercicioConCargaId,
      series: seriesSesionEnCurso,
    });
    const sesionEnCurso = fabricarSesion({
      id: 'ses-en-curso',
      estado: EstadoSesion.EN_CURSO,
      iniciadaEn: new Date('2026-10-23T10:00:00-03:00'),
      ejercicios: [ejEnCurso],
    });

    const seriesSesionCancelada = [
      fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 45, cumplio: true }),
    ];
    const ejCancelado = fabricarEjercicioEnSesion({
      id: 'ejs-05',
      ejercicioId: ejercicioConCargaId,
      series: seriesSesionCancelada,
    });
    const sesionCancelada = fabricarSesion({
      id: 'ses-cancelada',
      estado: EstadoSesion.CANCELADA,
      iniciadaEn: new Date('2026-10-24T10:00:00-03:00'),
      ejercicios: [ejCancelado],
    });

    const seriesSoloOmitidas = [
      fabricarSerie({
        ordinal: 1,
        estado: EstadoSerie.OMITIDA,
        carga: null,
        motivo: 'Molestia en muñeca',
      }),
    ];
    const ejOmitido = fabricarEjercicioEnSesion({
      id: 'ejs-06',
      ejercicioId: ejercicioConCargaId,
      series: seriesSoloOmitidas,
    });
    const sesionFinalizadaSoloOmitida = fabricarSesion({
      id: 'ses-omitida',
      estado: EstadoSesion.FINALIZADA,
      iniciadaEn: new Date('2026-10-25T10:00:00-03:00'),
      ejercicios: [ejOmitido],
    });

    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [sesionEnCurso, sesionCancelada, sesionFinalizadaSoloOmitida],
    });

    expect(resultado.estado).toBe('SIN_REGISTROS');
    expect(resultado.puntos).toHaveLength(0);
  });

  it('considera 0 kg realizado como una carga válida que sí aporta punto (CA-09.4)', () => {
    const series = [
      fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 0, cumplio: true }),
    ];
    const ej = fabricarEjercicioEnSesion({
      id: 'ejs-07',
      ejercicioId: ejercicioConCargaId,
      series,
    });
    const sesion = fabricarSesion({
      id: 'ses-07',
      iniciadaEn: new Date('2026-10-26T10:00:00-03:00'),
      ejercicios: [ej],
    });

    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [sesion],
    });

    expect(resultado.puntos).toHaveLength(1);
    expect(resultado.puntos[0].cargaMaximaKg).toBe(0);
  });

  it('mantiene separadas dos sesiones realizadas en la misma fecha (CA-09.4, DOC-03-DOM §10)', () => {
    const sesion1 = fabricarSesion({
      id: 'ses-mismo-dia-1',
      iniciadaEn: new Date('2026-10-27T09:00:00-03:00'),
      ejercicios: [
        fabricarEjercicioEnSesion({
          id: 'ejs-m1',
          ejercicioId: ejercicioConCargaId,
          series: [fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 20 })],
        }),
      ],
    });

    const sesion2 = fabricarSesion({
      id: 'ses-mismo-dia-2',
      iniciadaEn: new Date('2026-10-27T18:00:00-03:00'),
      ejercicios: [
        fabricarEjercicioEnSesion({
          id: 'ejs-m2',
          ejercicioId: ejercicioConCargaId,
          series: [fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 25 })],
        }),
      ],
    });

    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [sesion2, sesion1], // Desordenadas intencionalmente
    });

    expect(resultado.puntos).toHaveLength(2);
    expect(resultado.puntos[0].sesionId).toBe('ses-mismo-dia-1');
    expect(resultado.puntos[0].cargaMaximaKg).toBe(20);
    expect(resultado.puntos[1].sesionId).toBe('ses-mismo-dia-2');
    expect(resultado.puntos[1].cargaMaximaKg).toBe(25);
  });

  it('aplica filtro de intervalo de fechas con extremos incluidos', () => {
    const sesion1 = fabricarSesion({
      id: 'ses-f1',
      iniciadaEn: new Date('2026-10-10T10:00:00-03:00'),
      ejercicios: [
        fabricarEjercicioEnSesion({
          id: 'ejs-f1',
          ejercicioId: ejercicioConCargaId,
          series: [fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 15 })],
        }),
      ],
    });
    const sesion2 = fabricarSesion({
      id: 'ses-f2',
      iniciadaEn: new Date('2026-10-15T10:00:00-03:00'),
      ejercicios: [
        fabricarEjercicioEnSesion({
          id: 'ejs-f2',
          ejercicioId: ejercicioConCargaId,
          series: [fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 20 })],
        }),
      ],
    });
    const sesion3 = fabricarSesion({
      id: 'ses-f3',
      iniciadaEn: new Date('2026-10-20T10:00:00-03:00'),
      ejercicios: [
        fabricarEjercicioEnSesion({
          id: 'ejs-f3',
          ejercicioId: ejercicioConCargaId,
          series: [fabricarSerie({ ordinal: 1, estado: EstadoSerie.REALIZADA, carga: 25 })],
        }),
      ],
    });

    const resultado = CalculadorEvolucionCargas.calcular({
      ejercicioId: ejercicioConCargaId,
      admiteCarga: true,
      nombreEjercicio: 'Press de Banca',
      convencionCarga: ConvencionCarga.TOTAL,
      sesiones: [sesion1, sesion2, sesion3],
      filtroInicio: '2026-10-15',
      filtroFin: '2026-10-20',
    });

    expect(resultado.puntos).toHaveLength(2);
    expect(resultado.puntos[0].sesionId).toBe('ses-f2');
    expect(resultado.puntos[1].sesionId).toBe('ses-f3');
  });
});
