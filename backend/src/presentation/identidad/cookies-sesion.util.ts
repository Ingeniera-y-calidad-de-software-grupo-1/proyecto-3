import { Response } from 'express';

export const NOMBRE_COOKIE_SESION = 'gym_sid';
export const NOMBRE_COOKIE_CSRF = 'gym_csrf';
export const NOMBRE_CABECERA_CSRF = 'x-csrf-token';
export const DURACION_MAXIMA_COOKIE_MS = 8 * 60 * 60 * 1000; // 8 horas

/**
 * Extrae las cookies enviadas en la cabecera HTTP `Cookie` sin requerir dependencias externas.
 */
export function parsearCookies(cabeceraCookie?: string): Record<string, string> {
  if (!cabeceraCookie || typeof cabeceraCookie !== 'string') {
    return {};
  }

  const resultado: Record<string, string> = {};
  const pares = cabeceraCookie.split(';');

  for (const par of pares) {
    const indiceIgual = par.indexOf('=');
    if (indiceIgual <= 0) {
      continue;
    }
    const clave = par.slice(0, indiceIgual).trim();
    const valorCrudo = par.slice(indiceIgual + 1).trim();
    if (!clave) {
      continue;
    }
    try {
      resultado[clave] = decodeURIComponent(valorCrudo);
    } catch {
      resultado[clave] = valorCrudo;
    }
  }

  return resultado;
}

export function usarCookiesSegurasPorEntorno(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true';
}

export function establecerCookieSesion(res: Response, sesionId: string, expiraEn: Date): void {
  const ahoraMs = Date.now();
  const maxAgeMs = Math.max(0, expiraEn.getTime() - ahoraMs);

  res.cookie(NOMBRE_COOKIE_SESION, sesionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: usarCookiesSegurasPorEntorno(),
    path: '/',
    maxAge: maxAgeMs > 0 ? maxAgeMs : DURACION_MAXIMA_COOKIE_MS,
  });
}

export function limpiarCookieSesion(res: Response): void {
  res.clearCookie(NOMBRE_COOKIE_SESION, {
    httpOnly: true,
    sameSite: 'lax',
    secure: usarCookiesSegurasPorEntorno(),
    path: '/',
  });
}

export function establecerCookieCsrf(res: Response, tokenCsrf: string): void {
  res.cookie(NOMBRE_COOKIE_CSRF, tokenCsrf, {
    httpOnly: true,
    sameSite: 'lax',
    secure: usarCookiesSegurasPorEntorno(),
    path: '/',
    maxAge: DURACION_MAXIMA_COOKIE_MS,
  });
}
