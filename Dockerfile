# =============================================================================
# Stage 1: Builder (monorepo pnpm -> compila frontend React/Vite y backend NestJS)
# =============================================================================
FROM node:22-alpine AS builder

WORKDIR /workspace

RUN corepack enable && corepack prepare pnpm@12.4.2 --activate

# Copiar únicamente manifiestos para maximizar cache de capas
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json

RUN pnpm install --frozen-lockfile

# Copiar código fuente de backend y frontend
COPY backend ./backend
COPY frontend ./frontend

# Compilar frontend para despliegue unificado (mismo origen -> rutas relativas /api)
ENV VITE_API_URL=""
RUN pnpm --filter frontend run build

# Compilar backend NestJS (incluye data-source.js, migrations/*.js, run-migrations.js e init-admin.js)
RUN pnpm --filter backend run build

# Aislar únicamente dependencias de producción del backend
RUN pnpm --filter backend --prod deploy --legacy /app/backend-prod

# =============================================================================
# Stage 2: Runtime mínimo optimizado para Render Free (512 MB RAM)
# =============================================================================
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV FRONTEND_DIST_DIR=/app/public
ENV DB_POOL_MAX=3
ENV RUN_MIGRATIONS_ON_START=true
ENV NODE_OPTIONS=--max-old-space-size=384

# Copiar solo dependencias de producción, JS compilado y estáticos del frontend
COPY --from=builder /app/backend-prod/package.json ./package.json
COPY --from=builder /app/backend-prod/node_modules ./node_modules
COPY --from=builder /workspace/backend/dist ./dist
COPY --from=builder /workspace/frontend/dist ./public
COPY docker-entrypoint.sh ./docker-entrypoint.sh

# Normalizar fin de línea LF y permisos de ejecución (compatible con builds desde Windows)
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh \
  && chmod +x /app/docker-entrypoint.sh \
  && chown -R node:node /app

USER node

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
