import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { CambiarContrasenaPropiaUseCase } from '../../application/identidad/casos-uso/cambiar-contrasena-propia.use-case';
import { CerrarSesionUseCase } from '../../application/identidad/casos-uso/cerrar-sesion.use-case';
import { IniciarSesionUseCase } from '../../application/identidad/casos-uso/iniciar-sesion.use-case';
import {
  GENERADOR_IDENTIDAD,
  GeneradorIdentidad,
} from '../../application/identidad/contratos/generador-identidad.interface';
import {
  establecerCookieCsrf,
  establecerCookieSesion,
  limpiarCookieSesion,
  NOMBRE_CABECERA_CSRF,
  NOMBRE_COOKIE_CSRF,
  NOMBRE_COOKIE_SESION,
  parsearCookies,
} from './cookies-sesion.util';
import { ErrorIdentidadExceptionFilter } from './error-identidad.filter';
import { RequestConSesion, SesionAutenticadaGuard } from './sesion-autenticada.guard';

export interface LoginBodyDto {
  correo?: string;
  contrasena?: string;
}

export interface CambiarContrasenaBodyDto {
  contrasenaActual?: string;
  nuevaContrasena?: string;
}

@Controller('auth')
@UseFilters(ErrorIdentidadExceptionFilter)
export class AutenticacionController {
  constructor(
    private readonly iniciarSesionUseCase: IniciarSesionUseCase,
    private readonly cerrarSesionUseCase: CerrarSesionUseCase,
    private readonly cambiarContrasenaUseCase: CambiarContrasenaPropiaUseCase,
    @Inject(GENERADOR_IDENTIDAD)
    private readonly generadorIdentidad: GeneradorIdentidad,
  ) {}

  /**
   * Emite un token CSRF previo a la autenticación vinculándolo a una cookie HttpOnly.
   */
  @Get('csrf')
  public obtenerTokenCsrf(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const cookies = parsearCookies(req.headers.cookie);
    const tokenExistente = cookies[NOMBRE_COOKIE_CSRF];
    const token =
      tokenExistente && tokenExistente.length >= 32
        ? tokenExistente
        : this.generadorIdentidad.generarTokenSeguro(24);

    establecerCookieCsrf(res, token);
    return { csrfToken: token };
  }

  /**
   * HU-01 (CA-01.1, CA-01.2): Ingreso con correo y contraseña.
   * Exige protección CSRF, regenera la sesión de servidor y emite cookie HttpOnly.
   * Nunca devuelve el identificador de sesión ni el hash de contraseña.
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  public async login(
    @Body() body: LoginBodyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookies = parsearCookies(req.headers.cookie);
    const tokenCookieCsrf = cookies[NOMBRE_COOKIE_CSRF] ?? '';
    const tokenCabeceraCsrf = this.extraerCabeceraCsrf(req);

    if (!this.coincideTokenSeguro(tokenCabeceraCsrf, tokenCookieCsrf)) {
      throw new ForbiddenException({
        codigo: 'CSRF_INVALIDO',
        mensaje: 'Token CSRF inválido o ausente en la solicitud de autenticación.',
      });
    }

    const sesionPreviaId = cookies[NOMBRE_COOKIE_SESION];

    const resultado = await this.iniciarSesionUseCase.ejecutar({
      correo: body?.correo ?? '',
      contrasena: body?.contrasena ?? '',
      sesionPreviaId,
    });

    establecerCookieSesion(res, resultado.sesion.id, resultado.sesion.expiraEn);
    establecerCookieCsrf(res, resultado.sesion.tokenCsrf);

    return {
      cuenta: resultado.cuenta,
      csrfToken: resultado.sesion.tokenCsrf,
    };
  }

  /**
   * HU-01 (CA-01.1, CA-01.3, CA-01.5): Recupera la sesión actual desde el backend al recargar.
   */
  @Get('me')
  @UseGuards(SesionAutenticadaGuard)
  public obtenerSesion(@Req() req: RequestConSesion, @Res({ passthrough: true }) res: Response) {
    const sesionActiva = req.sesionActiva!;
    establecerCookieCsrf(res, sesionActiva.tokenCsrf);

    return {
      cuenta: sesionActiva.cuenta,
      csrfToken: sesionActiva.tokenCsrf,
    };
  }

  /**
   * HU-01 (CA-01.5): Cierra la sesión actual invalidándola en la base de datos y limpiando la cookie.
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SesionAutenticadaGuard)
  public async logout(@Req() req: RequestConSesion, @Res({ passthrough: true }) res: Response) {
    const sesionActiva = req.sesionActiva!;
    await this.cerrarSesionUseCase.ejecutar(sesionActiva.sesionId);
    limpiarCookieSesion(res);

    const nuevoCsrf = this.generadorIdentidad.generarTokenSeguro(24);
    establecerCookieCsrf(res, nuevoCsrf);

    return {
      mensaje: 'Sesión cerrada correctamente.',
      csrfToken: nuevoCsrf,
    };
  }

  /**
   * HU-01 (CA-01.4): Cambia la contraseña del usuario autenticado validando la actual y límites RN-02.
   */
  @Post('cambiar-contrasena')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SesionAutenticadaGuard)
  public async cambiarContrasena(
    @Body() body: CambiarContrasenaBodyDto,
    @Req() req: RequestConSesion,
  ) {
    const sesionActiva = req.sesionActiva!;
    await this.cambiarContrasenaUseCase.ejecutar({
      cuentaAutenticadaId: sesionActiva.cuenta.id,
      contrasenaActual: body?.contrasenaActual ?? '',
      nuevaContrasena: body?.nuevaContrasena ?? '',
    });

    return {
      mensaje: 'Contraseña actualizada correctamente.',
    };
  }

  private extraerCabeceraCsrf(req: Request): string {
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
