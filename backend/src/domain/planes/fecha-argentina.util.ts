export const ZONA_HORARIA_ARGENTINA = 'America/Argentina/Buenos_Aires';

const PATRON_FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Obtiene la fecha calendario local (YYYY-MM-DD) en la zona horaria America/Argentina/Buenos_Aires (MR-09, DOC-03-DOM §9).
 */
export function obtenerFechaLocalArgentina(instante: Date): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA_ARGENTINA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instante);

  const anio = partes.find((p) => p.type === 'year')?.value ?? '';
  const mes = partes.find((p) => p.type === 'month')?.value ?? '';
  const dia = partes.find((p) => p.type === 'day')?.value ?? '';

  return `${anio}-${mes}-${dia}`;
}

/**
 * Valida que una cadena tenga formato YYYY-MM-DD y corresponda a una fecha calendario real.
 */
export function esFechaCalendarioValida(fechaIso: unknown): fechaIso is string {
  if (typeof fechaIso !== 'string') {
    return false;
  }
  const match = PATRON_FECHA_ISO.exec(fechaIso.trim());
  if (!match) {
    return false;
  }

  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return false;
  }

  const utc = new Date(Date.UTC(anio, mes - 1, dia));
  return utc.getUTCFullYear() === anio && utc.getUTCMonth() === mes - 1 && utc.getUTCDate() === dia;
}

/**
 * Suma una cantidad entera de días calendario a una fecha YYYY-MM-DD válida y devuelve YYYY-MM-DD.
 */
export function sumarDiasCalendario(fechaIso: string, diasASumar: number): string {
  const match = PATRON_FECHA_ISO.exec(fechaIso.trim());
  if (!match) {
    throw new Error(`Fecha ISO inválida: ${fechaIso}`);
  }
  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  const utc = new Date(Date.UTC(anio, mes - 1, dia + diasASumar));
  const y = String(utc.getUTCFullYear()).padStart(4, '0');
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
