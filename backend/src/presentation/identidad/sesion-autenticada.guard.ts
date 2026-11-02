import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import {
  ObtenerSesionActualUseCase,
  SesionAutenticadaActiva,
} from '../../application/identidad/casos-uso/obtener-sesion-actual.use-case';
import { ErrorDominioIdentidad } from '../../domain/identidad/errores-identidad';
import { RolCuenta } from '../../domain/identidad/rol-cuenta.enum';
import {
  limpiarCookieSesion,
  NOMBRE_CABECERA_CSRF,
  NOMBRE_COOKIE_SESION,
  parsearCookies,
} from './cookies-sesion.util';
import { ROLES_PERMITIDOS_KEY } from './roles-permitidos.decorator';

export interface RequestConSesion extends Request {
  sesionActiva?: SesionAutenticadaActiva;
}

const METODOS_QUE_MODIFICAN_DATOS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Guard de autenticación, verificación de cuenta activa, autorización por rol y protección CSRF.
 * Cumple RN-01, CA-01.3, CA-01.5, CA-12.3, CA-12.5 y MQ-01.
 */
@Injectable()
export class SesionAutenticadaGuard implements CanActivate {
  constructor(
    private readonly obtenerSesionActual: ObtenerSesionActualUseCase,
    private readonly reflector: Reflector,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const req = http.getRequest<RequestConSesion>();
    const res = http.getResponse<Response>();

    const cookies = parsearCookies(req.headers.cookie);
    const sesionId = cookies[NOMBRE_COOKIE_SESION];

    let sesionActiva: SesionAutenticadaActiva;
    try {
      sesionActiva = await this.obtenerSesionActual.ejecutar(sesionId);
    } catch (error) {
      if (sesionId) {
        limpiarCookieSesion(res);
      }
      throw error;
    }

    // Comprobar CSRF en todas las operaciones autenticadas que modifican datos
    const metodo = (req.method || 'GET').toUpperCase();
    if (METODOS_QUE_MODIFICAN_DATOS.has(metodo)) {
      const tokenCabecera = this.obtenerCabeceraCsrf(req);
      if (!this.coincideTokenSeguro(tokenCabecera, sesionActiva.tokenCsrf)) {
        throw new ForbiddenException({
          codigo: 'CSRF_INVALIDO',
          mensaje: 'Token CSRF inválido o ausente en la solicitud.',
        });
      }
    }

    // Comprobar roles permitidos si el endpoint o controlador los especifica
    const rolesRequeridos = this.reflector.getAllAndOverride<RolCuenta[]>(ROLES_PERMITIDOS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (rolesRequeridos && rolesRequeridos.length > 0) {
      if (!rolesRequeridos.includes(sesionActiva.cuenta.rol)) {
        throw new ErrorDominioIdentidad(
          'ACCESO_PROHIBIDO',
          'No posee permisos para realizar esta operación con su rol actual.',
        );
      }
    }

    req.sesionActiva = sesionActiva;
    return true;
  }

  private obtenerCabeceraCsrf(req: Request): string {
    const valor = req.headers[NOMBRE_CABECERA_CSRF];
    if (Array.isArray(valor)) {
      return valor[0] ?? '';
    }
    return typeof valor === 'string' ? valor : '';
  }

  private coincideTokenSeguro(recibido: string, esperado: string): boolean {
    if (!recibido || !esperado) {
      return false;
    }
    const bufA = Buffer.from(recibido, 'utf8');
    const bufB = Buffer.from(esperado, 'utf8');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }
}
