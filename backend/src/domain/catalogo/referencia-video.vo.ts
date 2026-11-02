import { ErrorDominioCatalogo } from './errores-catalogo';

const PATRON_ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;
const PATRON_AUTORIDAD_HTTPS = /^https:\/\/([^/?#]+)/;

/**
 * Objeto de valor ReferenciaVideo según MR-06, MCA-03.3 y la aclaración del apartado 12.1 de DOC-03-DOM,
 * ampliado para admitir YouTube Shorts.
 *
 * Reglas:
 * - Formatos de entrada admitidos:
 *   1) https://youtube.com/watch?v=ID
 *   2) https://www.youtube.com/watch?v=ID
 *   3) https://youtube.com/shorts/ID (con barra final opcional y parámetros como ?si=...)
 *   4) https://www.youtube.com/shorts/ID (con barra final opcional y parámetros como ?si=...)
 *   5) https://youtu.be/ID (con barra final opcional y parámetros como ?si=...)
 * - También permite reconstruir desde un ID ya validado en persistencia.
 * - ID de exactamente 11 caracteres ASCII: A-Z, a-z, 0-9, guion (-) y guion bajo (_).
 * - Rechaza HTTP, otros hosts o subdominios, credenciales en URL, puertos explícitos/no estándar,
 *   rutas distintas, parámetro `v` repetido y fragmentos HTML/iframe.
 * - Descarta parámetros auxiliares (como `t`, `si`, `list`, `feature`) conservando únicamente el ID.
 * - Vacío o solo espacios devuelve `null` (permite crear sin video o quitarlo al editar).
 */
export class ReferenciaVideo {
  public readonly videoId: string;

  private constructor(videoId: string) {
    this.videoId = videoId;
  }

  public static desdeEntradaOpcional(entrada: string | null | undefined): ReferenciaVideo | null {
    if (entrada === null || entrada === undefined) {
      return null;
    }

    if (typeof entrada !== 'string') {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'El enlace de video de YouTube no tiene un formato válido.',
      );
    }

    const limpia = entrada.trim();
    if (limpia.length === 0) {
      return null;
    }

    // Rechazar cualquier código HTML, etiquetas iframe o caracteres de marcado
    if (limpia.includes('<') || limpia.includes('>') || /iframe/i.test(limpia)) {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'No se admite código HTML ni etiquetas iframe. Ingrese únicamente un enlace HTTPS válido de YouTube.',
      );
    }

    if (!limpia.startsWith('https://')) {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'El enlace de video debe utilizar HTTPS y corresponder a youtube.com, www.youtube.com o youtu.be (videos estándar o Shorts).',
      );
    }

    // Verificar en la autoridad cruda que no haya credenciales (@) ni puertos explícitos (:443, :8080, etc.)
    const matchAutoridad = PATRON_AUTORIDAD_HTTPS.exec(limpia);
    if (!matchAutoridad) {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'El enlace de video de YouTube no es válido.',
      );
    }
    const autoridadCruda = matchAutoridad[1];
    if (autoridadCruda.includes('@') || autoridadCruda.includes(':')) {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'El enlace de video no puede incluir credenciales ni puertos explícitos.',
      );
    }

    let url: URL;
    try {
      url = new URL(limpia);
    } catch {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'El enlace de video de YouTube no tiene una estructura URL válida.',
      );
    }

    if (
      url.protocol !== 'https:' ||
      url.username !== '' ||
      url.password !== '' ||
      url.port !== ''
    ) {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'El enlace de video debe usar HTTPS estándar sin credenciales ni puertos.',
      );
    }

    const host = url.hostname;
    let idExtraido: string | null = null;

    if (host === 'youtube.com' || host === 'www.youtube.com') {
      if (url.pathname === '/watch') {
        const valoresV = url.searchParams.getAll('v');
        if (valoresV.length !== 1) {
          throw new ErrorDominioCatalogo(
            'VIDEO_URL_INVALIDA',
            'El enlace de YouTube debe contener un único parámetro v con el ID del video.',
          );
        }

        idExtraido = valoresV[0];
      } else if (url.pathname.startsWith('/shorts/') || url.pathname === '/shorts') {
        if (url.pathname === '/shorts' || url.pathname === '/shorts/') {
          throw new ErrorDominioCatalogo(
            'VIDEO_URL_INVALIDA',
            'El enlace de YouTube Shorts debe incluir el ID del video en la ruta.',
          );
        }

        let resto = url.pathname.slice('/shorts/'.length);
        if (resto.endsWith('/')) {
          resto = resto.slice(0, -1);
        }

        if (resto.length === 0) {
          throw new ErrorDominioCatalogo(
            'VIDEO_URL_INVALIDA',
            'El enlace de YouTube Shorts debe incluir el ID del video en la ruta.',
          );
        }

        if (resto.includes('/')) {
          throw new ErrorDominioCatalogo(
            'VIDEO_URL_INVALIDA',
            'La ruta de YouTube Shorts no puede contener subrutas adicionales.',
          );
        }

        idExtraido = resto;
      } else {
        throw new ErrorDominioCatalogo(
          'VIDEO_URL_INVALIDA',
          'En youtube.com solo se admiten las rutas /watch?v=ID o /shorts/ID.',
        );
      }
    } else if (host === 'youtu.be') {
      const valoresV = url.searchParams.getAll('v');
      if (valoresV.length > 0) {
        throw new ErrorDominioCatalogo(
          'VIDEO_URL_INVALIDA',
          'En enlaces cortos youtu.be/ID no debe repetirse el parámetro v.',
        );
      }

      if (!url.pathname.startsWith('/') || url.pathname.length <= 1) {
        throw new ErrorDominioCatalogo(
          'VIDEO_URL_INVALIDA',
          'El enlace corto youtu.be debe incluir el ID del video en la ruta.',
        );
      }

      let segmentoRuta = url.pathname.slice(1);
      if (segmentoRuta.endsWith('/')) {
        segmentoRuta = segmentoRuta.slice(0, -1);
      }

      if (segmentoRuta.length === 0) {
        throw new ErrorDominioCatalogo(
          'VIDEO_URL_INVALIDA',
          'El enlace corto youtu.be debe incluir el ID del video en la ruta.',
        );
      }

      if (segmentoRuta.includes('/')) {
        throw new ErrorDominioCatalogo(
          'VIDEO_URL_INVALIDA',
          'La ruta del enlace corto youtu.be/ID no puede contener subrutas adicionales.',
        );
      }

      idExtraido = segmentoRuta;
    } else {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'Dominio no admitido. Use exclusivamente enlaces HTTPS de youtube.com (videos estándar o Shorts) o youtu.be.',
      );
    }

    if (!idExtraido || !PATRON_ID_YOUTUBE.test(idExtraido)) {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        'El identificador del video de YouTube debe tener exactamente 11 caracteres alfanuméricos, guion (-) o guion bajo (_).',
      );
    }

    return new ReferenciaVideo(idExtraido);
  }

  public static desdeIdPersistido(videoId: string | null | undefined): ReferenciaVideo | null {
    if (videoId === null || videoId === undefined || videoId === '') {
      return null;
    }
    if (!PATRON_ID_YOUTUBE.test(videoId)) {
      throw new ErrorDominioCatalogo(
        'VIDEO_URL_INVALIDA',
        `ID de video persistido inválido: "${videoId}".`,
      );
    }
    return new ReferenciaVideo(videoId);
  }

  public get urlCanonicaWatch(): string {
    return `https://www.youtube.com/watch?v=${this.videoId}`;
  }

  public get urlEmbed(): string {
    return `https://www.youtube.com/embed/${this.videoId}`;
  }

  public esIgualA(otra: ReferenciaVideo | null): boolean {
    if (!otra) {
      return false;
    }
    return this.videoId === otra.videoId;
  }
}
