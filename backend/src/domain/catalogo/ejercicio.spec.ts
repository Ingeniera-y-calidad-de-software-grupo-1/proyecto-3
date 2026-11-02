import { ConvencionCarga } from './convencion-carga.enum';
import { Ejercicio } from './ejercicio.entity';
import { ErrorDominioCatalogo } from './errores-catalogo';
import { ModalidadEjercicio } from './modalidad-ejercicio.enum';
import { normalizarTextoParaBusqueda } from './normalizador-texto.util';
import { ReferenciaVideo } from './referencia-video.vo';

describe('Dominio de Catálogo de Ejercicios y Videos (MR-04, MR-05, MR-06, MQ-05)', () => {
  describe('ReferenciaVideo (MR-06, MCA-03.3 y aclaración 12.1)', () => {
    it.each([
      ['youtube.com/watch', 'https://youtube.com/watch?v=ABCDEFGHIJK', 'ABCDEFGHIJK'],
      ['www.youtube.com/watch', 'https://www.youtube.com/watch?v=A1b2_C3-d4E', 'A1b2_C3-d4E'],
      ['youtu.be corto', 'https://youtu.be/ABCDEFGHIJK', 'ABCDEFGHIJK'],
      ['youtu.be corto con barra final', 'https://youtu.be/ABCDEFGHIJK/', 'ABCDEFGHIJK'],
      ['youtube.com/shorts', 'https://youtube.com/shorts/ABCDEFGHIJK', 'ABCDEFGHIJK'],
      ['www.youtube.com/shorts', 'https://www.youtube.com/shorts/A1b2_C3-d4E', 'A1b2_C3-d4E'],
      [
        'youtube.com/shorts con barra final',
        'https://youtube.com/shorts/ABCDEFGHIJK/',
        'ABCDEFGHIJK',
      ],
      [
        'www.youtube.com/shorts con barra final',
        'https://www.youtube.com/shorts/ABCDEFGHIJK/',
        'ABCDEFGHIJK',
      ],
      [
        'shorts con parámetro de compartir si',
        'https://www.youtube.com/shorts/ABCDEFGHIJK?si=abc123xyz',
        'ABCDEFGHIJK',
      ],
      [
        'shorts con barra final y parámetros de compartir auxiliares',
        'https://youtube.com/shorts/ABCDEFGHIJK/?si=xyz456&feature=share',
        'ABCDEFGHIJK',
      ],
      [
        'con parámetros auxiliares que se descartan (t, list, si)',
        '  https://www.youtube.com/watch?v=ABCDEFGHIJK&t=45s&list=PL123&si=xyz  ',
        'ABCDEFGHIJK',
      ],
      [
        'youtu.be con parámetros auxiliares',
        'https://youtu.be/ABCDEFGHIJK?si=abc123&t=12',
        'ABCDEFGHIJK',
      ],
    ])(
      'acepta formato válido (%s) y conserva únicamente el ID de 11 caracteres',
      (_caso, url, idEsperado) => {
        const ref = ReferenciaVideo.desdeEntradaOpcional(url);
        expect(ref).not.toBeNull();
        expect(ref!.videoId).toBe(idEsperado);
        expect(ref!.urlCanonicaWatch).toBe(`https://www.youtube.com/watch?v=${idEsperado}`);
        expect(ref!.urlEmbed).toBe(`https://www.youtube.com/embed/${idEsperado}`);
      },
    );

    it.each([
      ['null', null],
      ['undefined', undefined],
      ['cadena vacía', ''],
      ['solo espacios', '     '],
    ])('admite ausencia de video (%s) devolviendo null', (_caso, entrada) => {
      expect(ReferenciaVideo.desdeEntradaOpcional(entrada)).toBeNull();
    });

    it.each([
      ['protocolo HTTP no seguro', 'http://www.youtube.com/watch?v=ABCDEFGHIJK'],
      ['protocolo HTTP en shorts', 'http://www.youtube.com/shorts/ABCDEFGHIJK'],
      ['host parecido falso', 'https://notyoutube.com/watch?v=ABCDEFGHIJK'],
      ['host parecido falso en shorts', 'https://notyoutube.com/shorts/ABCDEFGHIJK'],
      ['subdominio no admitido m.youtube.com', 'https://m.youtube.com/watch?v=ABCDEFGHIJK'],
      [
        'subdominio no admitido m.youtube.com en shorts',
        'https://m.youtube.com/shorts/ABCDEFGHIJK',
      ],
      ['subdominio music.youtube.com', 'https://music.youtube.com/watch?v=ABCDEFGHIJK'],
      ['host youtube.com.evil.com', 'https://youtube.com.evil.com/watch?v=ABCDEFGHIJK'],
      ['host youtube.com.evil.com en shorts', 'https://youtube.com.evil.com/shorts/ABCDEFGHIJK'],
      ['credenciales en la URL', 'https://user:pass@www.youtube.com/watch?v=ABCDEFGHIJK'],
      ['credenciales en shorts', 'https://user:pass@www.youtube.com/shorts/ABCDEFGHIJK'],
      ['puerto explícito 8080', 'https://www.youtube.com:8080/watch?v=ABCDEFGHIJK'],
      ['puerto explícito 443', 'https://www.youtube.com:443/watch?v=ABCDEFGHIJK'],
      ['ruta /embed/ no admitida como entrada', 'https://www.youtube.com/embed/ABCDEFGHIJK'],
      ['shorts con subruta extra', 'https://www.youtube.com/shorts/ABCDEFGHIJK/extra'],
      ['shorts sin ID (solo /shorts/)', 'https://www.youtube.com/shorts/'],
      ['shorts sin ID (solo /shorts)', 'https://www.youtube.com/shorts'],
      ['ruta /watch/ con barra extra', 'https://www.youtube.com/watch/?v=ABCDEFGHIJK'],
      ['youtu.be con subruta extra', 'https://youtu.be/ABCDEFGHIJK/extra'],
      ['parámetro v duplicado', 'https://www.youtube.com/watch?v=ABCDEFGHIJK&v=12345678901'],
      ['youtu.be con parámetro v adicional', 'https://youtu.be/ABCDEFGHIJK?v=ABCDEFGHIJK'],
      ['sin parámetro v en watch', 'https://www.youtube.com/watch?list=PL123'],
      ['ID de 10 caracteres (corto)', 'https://www.youtube.com/watch?v=ABCDEFGHIJ'],
      ['ID de 10 caracteres en shorts', 'https://www.youtube.com/shorts/ABCDEFGHIJ'],
      ['ID de 12 caracteres (largo)', 'https://www.youtube.com/watch?v=ABCDEFGHIJKL'],
      ['ID de 12 caracteres en shorts', 'https://www.youtube.com/shorts/ABCDEFGHIJKL'],
      ['ID con caracteres no ASCII o inválidos', 'https://www.youtube.com/watch?v=ABCDEFGHIJ!'],
      ['ID con caracteres inválidos en shorts', 'https://www.youtube.com/shorts/ABCDEFGHIJ!'],
      [
        'código HTML iframe pegado',
        '<iframe src="https://www.youtube.com/embed/ABCDEFGHIJK"></iframe>',
      ],
      ['solo el ID suelto sin URL HTTPS', 'ABCDEFGHIJK'],
    ])('rechaza formato inválido (%s)', (_caso, entradaInvalida) => {
      expect(() => ReferenciaVideo.desdeEntradaOpcional(entradaInvalida)).toThrow(
        ErrorDominioCatalogo,
      );
      try {
        ReferenciaVideo.desdeEntradaOpcional(entradaInvalida);
      } catch (err) {
        expect((err as ErrorDominioCatalogo).codigo).toBe('VIDEO_URL_INVALIDA');
      }
    });
  });

  describe('Agregado Ejercicio: creación y combinaciones de modalidad y carga (MR-04, MCA-03.1)', () => {
    it.each([
      [
        'REPETICIONES con carga POR_MANCUERNA y video',
        ModalidadEjercicio.REPETICIONES,
        true,
        ConvencionCarga.POR_MANCUERNA,
        'https://youtu.be/ABCDEFGHIJK',
      ],
      [
        'REPETICIONES con carga TOTAL sin video',
        ModalidadEjercicio.REPETICIONES,
        true,
        ConvencionCarga.TOTAL,
        null,
      ],
      [
        'REPETICIONES con carga MAQUINA',
        ModalidadEjercicio.REPETICIONES,
        true,
        ConvencionCarga.MAQUINA,
        '',
      ],
      ['REPETICIONES sin carga externa', ModalidadEjercicio.REPETICIONES, false, null, null],
      ['TIEMPO sin carga externa (ej. Plancha)', ModalidadEjercicio.TIEMPO, false, null, null],
      [
        'TIEMPO con carga externa TOTAL (ej. Paseo del granjero por tiempo)',
        ModalidadEjercicio.TIEMPO,
        true,
        ConvencionCarga.TOTAL,
        'https://youtube.com/watch?v=ABCDEFGHIJK',
      ],
    ])(
      'crea un ejercicio activo válido (%s)',
      (_desc, modalidad, admiteCarga, convencionCarga, enlaceVideo) => {
        const ejercicio = Ejercicio.crear({
          id: 'ej-1',
          nombre: '  Press de banca con mancuernas  ',
          grupoMuscular: '  Pectoral   Superior ',
          modalidad,
          admiteCarga,
          convencionCarga,
          indicaciones: '  Controlar el descenso en 2 segundos. ',
          enlaceVideo,
        });

        expect(ejercicio.id).toBe('ej-1');
        expect(ejercicio.nombre).toBe('Press de banca con mancuernas');
        expect(ejercicio.grupoMuscular).toBe('Pectoral Superior');
        expect(ejercicio.modalidad).toBe(modalidad);
        expect(ejercicio.admiteCarga).toBe(admiteCarga);
        expect(ejercicio.convencionCarga).toBe(convencionCarga);
        expect(ejercicio.indicaciones).toBe('Controlar el descenso en 2 segundos.');
        expect(ejercicio.activo).toBe(true);
        expect(ejercicio.usadoEnPlanPublicado).toBe(false);
        if (enlaceVideo) {
          expect(ejercicio.video?.videoId).toBe('ABCDEFGHIJK');
        } else {
          expect(ejercicio.video).toBeNull();
        }
      },
    );

    it('acepta bordes exactos de nombre (1 y 100), grupo muscular (1 y 100) e indicaciones (1000)', () => {
      const ejMin = Ejercicio.crear({
        id: 'ej-min',
        nombre: 'A',
        grupoMuscular: 'B',
        modalidad: ModalidadEjercicio.TIEMPO,
        admiteCarga: false,
        indicaciones: null,
      });
      expect(ejMin.nombre).toBe('A');
      expect(ejMin.grupoMuscular).toBe('B');
      expect(ejMin.indicaciones).toBeNull();

      const ejMax = Ejercicio.crear({
        id: 'ej-max',
        nombre: 'N'.repeat(100),
        grupoMuscular: 'G'.repeat(100),
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.MAQUINA,
        indicaciones: 'I'.repeat(1000),
      });
      expect(ejMax.nombre).toHaveLength(100);
      expect(ejMax.grupoMuscular).toHaveLength(100);
      expect(ejMax.indicaciones).toHaveLength(1000);
    });

    it.each([
      [
        'nombre vacío',
        {
          nombre: '   ',
          grupoMuscular: 'Piernas',
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: false,
          convencionCarga: null,
        },
        'DATOS_EJERCICIO_INVALIDOS',
      ],
      [
        'nombre de 101 caracteres',
        {
          nombre: 'X'.repeat(101),
          grupoMuscular: 'Piernas',
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: false,
          convencionCarga: null,
        },
        'DATOS_EJERCICIO_INVALIDOS',
      ],
      [
        'grupo muscular vacío',
        {
          nombre: 'Sentadilla',
          grupoMuscular: '  ',
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: false,
          convencionCarga: null,
        },
        'DATOS_EJERCICIO_INVALIDOS',
      ],
      [
        'grupo muscular de 101 caracteres',
        {
          nombre: 'Sentadilla',
          grupoMuscular: 'G'.repeat(101),
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: false,
          convencionCarga: null,
        },
        'DATOS_EJERCICIO_INVALIDOS',
      ],
      [
        'indicaciones de 1001 caracteres',
        {
          nombre: 'Sentadilla',
          grupoMuscular: 'Piernas',
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: false,
          convencionCarga: null,
          indicaciones: 'Z'.repeat(1001),
        },
        'DATOS_EJERCICIO_INVALIDOS',
      ],
      [
        'admiteCarga=true sin convencionCarga',
        {
          nombre: 'Sentadilla con barra',
          grupoMuscular: 'Piernas',
          modalidad: ModalidadEjercicio.REPETICIONES,
          admiteCarga: true,
          convencionCarga: null,
        },
        'COMBINACION_CARGA_INVALIDA',
      ],
      [
        'admiteCarga=false pero envía convencionCarga',
        {
          nombre: 'Plancha abdominal',
          grupoMuscular: 'Core',
          modalidad: ModalidadEjercicio.TIEMPO,
          admiteCarga: false,
          convencionCarga: ConvencionCarga.TOTAL,
        },
        'COMBINACION_CARGA_INVALIDA',
      ],
    ])('rechaza datos o combinaciones inválidas (%s)', (_caso, entrada, codigoEsperado) => {
      try {
        Ejercicio.crear({
          id: 'ej-invalido',
          ...entrada,
        });
        fail('Debió lanzar ErrorDominioCatalogo');
      } catch (err) {
        expect(err).toBeInstanceOf(ErrorDominioCatalogo);
        expect((err as ErrorDominioCatalogo).codigo).toBe(codigoEsperado);
      }
    });
  });

  describe('Edición antes y después del primer uso en un plan publicado (MR-05, MCA-03.3, MCA-03.4)', () => {
    it('MCA-03.4: antes de usarse en un plan publicado permite editar todas las características y conserva lo previo si un enlace de video es inválido', () => {
      const ejercicio = Ejercicio.crear({
        id: 'ej-10',
        nombre: 'Remo con barra',
        grupoMuscular: 'Espalda',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: 'Espalda neutra',
        enlaceVideo: 'https://youtu.be/ABCDEFGHIJK',
      });

      // Intento fallido con video inválido no modifica lo guardado (MCA-03.3)
      expect(() =>
        ejercicio.editar({
          nombre: 'Nombre que no debe aplicarse',
          grupoMuscular: 'Pecho',
          modalidad: ModalidadEjercicio.TIEMPO,
          admiteCarga: false,
          convencionCarga: null,
          indicaciones: 'Otra indicación',
          enlaceVideo: 'https://sitio-falso.com/watch?v=ABCDEFGHIJK',
        }),
      ).toThrow(ErrorDominioCatalogo);

      expect(ejercicio.nombre).toBe('Remo con barra');
      expect(ejercicio.grupoMuscular).toBe('Espalda');
      expect(ejercicio.modalidad).toBe(ModalidadEjercicio.REPETICIONES);
      expect(ejercicio.admiteCarga).toBe(true);
      expect(ejercicio.convencionCarga).toBe(ConvencionCarga.TOTAL);
      expect(ejercicio.video?.videoId).toBe('ABCDEFGHIJK');

      // Edición válida antes de publicarse en un plan, quitando el video con campo vacío
      ejercicio.editar({
        nombre: 'Remo unilateral con mancuerna',
        grupoMuscular: 'Dorsales',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.POR_MANCUERNA,
        indicaciones: 'Apoyar rodilla en banco',
        enlaceVideo: '   ',
      });

      expect(ejercicio.nombre).toBe('Remo unilateral con mancuerna');
      expect(ejercicio.grupoMuscular).toBe('Dorsales');
      expect(ejercicio.convencionCarga).toBe(ConvencionCarga.POR_MANCUERNA);
      expect(ejercicio.indicaciones).toBe('Apoyar rodilla en banco');
      expect(ejercicio.video).toBeNull();
    });

    it('MCA-03.4 y MR-05: después de su primera publicación congela nombre, grupo, modalidad, admisión y convención de carga, permitiendo cambiar solo indicaciones y video', () => {
      const ejercicio = Ejercicio.crear({
        id: 'ej-20',
        nombre: 'Sentadilla trasera',
        grupoMuscular: 'Cuádriceps',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: 'Bajar hasta paralelo',
        enlaceVideo: null,
      });

      ejercicio.marcarUsadoEnPlanPublicado();
      expect(ejercicio.usadoEnPlanPublicado).toBe(true);

      // Permite modificar indicaciones y agregar/cambiar/quitar video manteniendo iguales las características
      ejercicio.editar({
        nombre: 'Sentadilla trasera',
        grupoMuscular: 'Cuádriceps',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.TOTAL,
        indicaciones: 'Romper el paralelo manteniendo control lumbar',
        enlaceVideo: 'https://www.youtube.com/watch?v=1234567890_',
      });

      expect(ejercicio.indicaciones).toBe('Romper el paralelo manteniendo control lumbar');
      expect(ejercicio.video?.videoId).toBe('1234567890_');

      // Cualquier intento de cambiar nombre, grupo, modalidad, admiteCarga o convencionCarga se rechaza
      const intentosCongelados = [
        {
          campo: 'nombre',
          datos: {
            nombre: 'Sentadilla frontal',
            grupoMuscular: 'Cuádriceps',
            modalidad: ModalidadEjercicio.REPETICIONES,
            admiteCarga: true,
            convencionCarga: ConvencionCarga.TOTAL,
          },
        },
        {
          campo: 'grupoMuscular',
          datos: {
            nombre: 'Sentadilla trasera',
            grupoMuscular: 'Glúteos',
            modalidad: ModalidadEjercicio.REPETICIONES,
            admiteCarga: true,
            convencionCarga: ConvencionCarga.TOTAL,
          },
        },
        {
          campo: 'modalidad',
          datos: {
            nombre: 'Sentadilla trasera',
            grupoMuscular: 'Cuádriceps',
            modalidad: ModalidadEjercicio.TIEMPO,
            admiteCarga: true,
            convencionCarga: ConvencionCarga.TOTAL,
          },
        },
        {
          campo: 'admiteCarga',
          datos: {
            nombre: 'Sentadilla trasera',
            grupoMuscular: 'Cuádriceps',
            modalidad: ModalidadEjercicio.REPETICIONES,
            admiteCarga: false,
            convencionCarga: null,
          },
        },
        {
          campo: 'convencionCarga',
          datos: {
            nombre: 'Sentadilla trasera',
            grupoMuscular: 'Cuádriceps',
            modalidad: ModalidadEjercicio.REPETICIONES,
            admiteCarga: true,
            convencionCarga: ConvencionCarga.MAQUINA,
          },
        },
      ];

      for (const intento of intentosCongelados) {
        try {
          ejercicio.editar({
            ...intento.datos,
            indicaciones: 'Intento inválido',
            enlaceVideo: null,
          });
          fail(`Debió bloquear el cambio del campo congelado: ${intento.campo}`);
        } catch (err) {
          expect(err).toBeInstanceOf(ErrorDominioCatalogo);
          expect((err as ErrorDominioCatalogo).codigo).toBe('EJERCICIO_CARACTERISTICAS_CONGELADAS');
        }
      }

      // Verifica que los valores previos permanecieron intactos
      expect(ejercicio.nombre).toBe('Sentadilla trasera');
      expect(ejercicio.grupoMuscular).toBe('Cuádriceps');
      expect(ejercicio.modalidad).toBe(ModalidadEjercicio.REPETICIONES);
      expect(ejercicio.admiteCarga).toBe(true);
      expect(ejercicio.convencionCarga).toBe(ConvencionCarga.TOTAL);
      expect(ejercicio.indicaciones).toBe('Romper el paralelo manteniendo control lumbar');
      expect(ejercicio.video?.videoId).toBe('1234567890_');
    });
  });

  describe('Desactivación y normalización de búsqueda (MR-05, MCA-03.2, MCA-03.5)', () => {
    it('MCA-03.5: desactiva un ejercicio activo conservando sus datos y rechaza desactivarlo dos veces', () => {
      const ejercicio = Ejercicio.crear({
        id: 'ej-30',
        nombre: 'Extensión de tríceps en polea',
        grupoMuscular: 'Tríceps',
        modalidad: ModalidadEjercicio.REPETICIONES,
        admiteCarga: true,
        convencionCarga: ConvencionCarga.MAQUINA,
      });

      ejercicio.desactivar();
      expect(ejercicio.activo).toBe(false);
      expect(ejercicio.nombre).toBe('Extensión de tríceps en polea');

      expect(() => ejercicio.desactivar()).toThrow(ErrorDominioCatalogo);
    });

    it('MCA-03.2: normaliza texto quitando tildes, pasando a minúsculas y colapsando espacios', () => {
      expect(normalizarTextoParaBusqueda('  Extensión   de   Cuádriceps  ')).toBe(
        'extension de cuadriceps',
      );
      expect(normalizarTextoParaBusqueda('ISQUIOTIBIALES / GLÚTEOS')).toBe(
        'isquiotibiales / gluteos',
      );
    });
  });
});
