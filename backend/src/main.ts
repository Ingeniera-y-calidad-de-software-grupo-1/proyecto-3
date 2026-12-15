import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';

function resolverOrigenesCors(): string | string[] {
  const valorCrudo = process.env.FRONTEND_URL;
  if (!valorCrudo || valorCrudo.trim() === '') {
    return process.env.NODE_ENV === 'production' ? [] : 'http://localhost:5173';
  }
  const origenes = valorCrudo
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter((o) => o.length > 0);

  return origenes.length === 1 ? origenes[0] : origenes;
}

function resolverDirectorioFrontend(): string | null {
  const candidato =
    process.env.FRONTEND_DIST_DIR?.trim() ||
    (process.env.NODE_ENV === 'production' ? path.resolve(__dirname, '../public') : '');

  if (!candidato) {
    return null;
  }

  const rutaResuelta = path.resolve(candidato);
  const indexHtml = path.join(rutaResuelta, 'index.html');
  return fs.existsSync(indexHtml) ? rutaResuelta : null;
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Detrás del proxy inverso HTTPS de Render (necesario para cookies Secure e IP real)
  if (process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === 'true') {
    app.set('trust proxy', 1);
  }

  // Prefijo global /api según especificación de contratos de integración
  app.setGlobalPrefix('api');

  // Configuración de CORS limitada a orígenes explícitos (con soporte de cookies HttpOnly)
  const origenesCors = resolverOrigenesCors();
  if ((Array.isArray(origenesCors) && origenesCors.length > 0) || typeof origenesCors === 'string') {
    app.enableCors({
      origin: origenesCors,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    });
  }

  // En producción unificada, servir el frontend compilado desde NestJS sin interferir con /api
  const frontendDistDir = resolverDirectorioFrontend();
  if (frontendDistDir) {
    const indexHtmlPath = path.join(frontendDistDir, 'index.html');

    app.useStaticAssets(frontendDistDir, { index: false });
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path === '/api' || req.path.startsWith('/api/')) {
        return next();
      }
      return res.sendFile(indexHtmlPath);
    });

    logger.log(`Sirviendo frontend compilado desde ${frontendDistDir}`);
  }

  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  await app.listen(port, '0.0.0.0');
  logger.log(`Backend de gimnasio escuchando en 0.0.0.0:${port} (prefijo /api)`);
}

bootstrap();
