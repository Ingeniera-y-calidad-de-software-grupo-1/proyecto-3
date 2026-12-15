#!/bin/sh
set -eu

# 1. Ejecutar migraciones compiladas secuencialmente (cierra conexión al finalizar)
if [ "${RUN_MIGRATIONS_ON_START:-true}" = "true" ] && [ "${DB_ENABLED:-true}" != "false" ]; then
  echo "[startup] Ejecutando migraciones compiladas..."
  node /app/dist/infrastructure/database/cli/run-migrations.js
fi

# 2. Inicializar administrador inicial de forma idempotente si se definieron sus 3 variables
if [ -n "${ADMIN_INICIAL_NOMBRE:-}" ] && [ -n "${ADMIN_INICIAL_CORREO:-}" ] && [ -n "${ADMIN_INICIAL_CONTRASENA:-}" ] && [ "${DB_ENABLED:-true}" != "false" ]; then
  echo "[startup] Verificando/inicializando administrador inicial..."
  node /app/dist/infrastructure/identidad/cli/init-admin.js
fi

# 3. Iniciar servidor NestJS (sirve API /api y frontend compilado)
echo "[startup] Iniciando backend NestJS en 0.0.0.0:${PORT:-3000}..."
exec node /app/dist/main.js
