# Guía de Despliegue Gratuito — Render Free (Docker) + Filess.io (MySQL 8.0.29)

Esta guía documenta el procedimiento completo para desplegar el **Proyecto 3** utilizando exclusivamente servicios gratuitos:
- **Código fuente:** GitHub.
- **Aplicación unificada (Frontend React/Vite + Backend NestJS):** **Render Free Web Service** mediante `Dockerfile` multi-stage en la raíz del repositorio.
- **Base de datos externa:** **Filess.io Free** (MySQL `8.0.29`, 10 MB de almacenamiento, máximo 5 conexiones simultáneas).

Al servirse frontend y backend desde el **mismo dominio** (`https://<tu-servicio>.onrender.com`), las cookies de sesión `HttpOnly + Secure + SameSite=Lax` y el token `X-CSRF-Token` funcionan nativamente sin requerir cookies cross-site.

---

## 1. Compatibilidad Verificada con Filess.io (MySQL 8.0.29)

- **Motor:** las 12 migraciones del repositorio utilizan `ENGINE=InnoDB`, `utf8mb4_0900_ai_ci`, `CHECK` constraints, `ALTER TABLE ... DROP CHECK`, columna generada `STORED` y `datetime(6)`, todos **100% compatibles con MySQL 8.0.29**. No existen triggers, vistas, procedimientos almacenados, eventos, `DEFINER` ni columnas `JSON`.
- **Almacenamiento (10 MB):** la base actual con 17 tablas, 33 ejercicios, 2 planes y 7 sesiones ocupa **`0.8438 MB`** (`0.2656 MB` datos + `0.5781 MB` índices), dejando > 90% libre para la demostración.
- **Conexiones (máx. 5):** `DB_POOL_MAX=3` limita el pool de TypeORM a 3 conexiones simultáneas, y `docker-entrypoint.sh` ejecuta migraciones e `init-admin` **secuencialmente** cerrando sus conexiones antes de iniciar NestJS.

---

## 2. Variables de Entorno Necesarias en Render

Usar `.env.production.example` como referencia. **Nunca subir credenciales reales al repositorio**; configurarlas exclusivamente en **Render -> Service -> Environment**:

| Variable | Valor recomendado en Render | Obligatoria | Descripción |
| :--- | :--- | :---: | :--- |
| `NODE_ENV` | `production` | Sí | Activa modo producción, cookies `Secure` y `trust proxy`. |
| `TRUST_PROXY` | `true` | Sí | Permite que Express confíe en el proxy HTTPS de Render. |
| `COOKIE_SECURE` | `true` | Sí | Fuerza cookies de sesión y CSRF solo sobre HTTPS. |
| `FRONTEND_URL` | `https://<tu-servicio>.onrender.com` | Sí | Origen público exacto sin barra final (CORS). |
| `FRONTEND_DIST_DIR` | `/app/public` | Sí (default en Docker) | Ruta del frontend compilado servido por NestJS. |
| `NODE_OPTIONS` | `--max-old-space-size=384` | Recomendada | Limita heap de Node dentro de los 512 MB RAM de Render Free. |
| `DB_HOST` | `<host-asignado-por-filess>` | Sí | Host MySQL de Filess.io (ej. `*.filess.io`). |
| `DB_PORT` | `3307` | Sí | Puerto MySQL de Filess.io. |
| `DB_USER` | `<usuario-filess>` | Sí | Usuario de la base en Filess.io. |
| `DB_PASSWORD` | `<password-filess>` | Sí | Contraseña de la base en Filess.io. |
| `DB_NAME` | `<nombre-base-filess>` | Sí | Nombre exacto de la base en Filess.io. |
| `DB_POOL_MAX` | `3` | Sí | Máximo de conexiones simultáneas del pool TypeORM (<= 5 de Filess). |
| `DB_SSL` | `true` o `false` según Filess.io | Sí | Si es `true`, exige TLS con **`rejectUnauthorized: true`** (nunca desactiva validación de certificado). |
| `DB_SSL_CA` *(opcional)* | `-----BEGIN CERTIFICATE-----\n...` | Solo si CA propia | Certificado CA en formato PEM (admite `\n` escapados). Alternativa: `DB_SSL_CA_PATH` con Secret File de Render. |
| `RUN_MIGRATIONS_ON_START` | `true` | Sí | Ejecuta migraciones compiladas al iniciar antes de levantar NestJS. |
| `ADMIN_INICIAL_NOMBRE` | `Administrador General` | 1er despliegue | Nombre del admin inicial (idempotente; puede borrarse tras el 1er arranque). |
| `ADMIN_INICIAL_CORREO` | `<correo-admin>` | 1er despliegue | Correo del admin inicial. |
| `ADMIN_INICIAL_CONTRASENA` | `<password-fuerte-8-a-128>` | 1er despliegue | Contraseña del admin inicial (nunca se imprime en logs). |

> **Nota sobre `PORT`:** Render inyecta `PORT` automáticamente y el backend escucha en `0.0.0.0:${PORT}`. No hace falta fijar `PORT` manualmente en Render.

---

## 3. Configuración Exacta en Render (Free Web Service)

1. Ingresar a **Render Dashboard -> New + -> Web Service**.
2. Conectar el repositorio de GitHub y seleccionar la rama a desplegar (`dev` o `main`, una vez integrada `feature/preparacion-despliegue`).
3. Configurar el servicio:
   - **Language / Runtime:** `Docker`
   - **Region:** seleccionar región cercana a Düsseldorf (`Frankfurt (EU Central)`) para minimizar latencia con Filess.io `dus-2`.
   - **Root Directory:** *(dejar vacío — la raíz del monorepo contiene `Dockerfile`)*.
   - **Dockerfile Path:** `./Dockerfile`
   - **Instance Type:** `Free` (512 MB RAM, 0.1 CPU).
   - **Health Check Path:** `/api/health` (responde `200 OK` sin consumir conexiones MySQL).
4. Cargar todas las variables de entorno de la Sección 2 en **Environment Variables**.
5. Guardar y lanzar **Create Web Service**.

---

## 4. Procedimiento de Migraciones e Inicialización del Administrador

El contenedor utiliza `docker-entrypoint.sh` para garantizar ejecución **estrictamente secuencial** (respetando el límite de 5 conexiones de Filess.io):

1. **Paso 1 — Migraciones compiladas:** ejecuta `node /app/dist/infrastructure/database/cli/run-migrations.js`.
   - Aplica únicamente migraciones pendientes (`synchronize: false`).
   - Cierra su conexión (`AppDataSource.destroy()`) antes de terminar.
2. **Paso 2 — Administrador inicial (idempotente):** si las 3 variables `ADMIN_INICIAL_*` están definidas, ejecuta `node /app/dist/infrastructure/identidad/cli/init-admin.js`.
   - Si no existe administrador, lo crea; si ya existe, informa `ya se encontraba inicializado sin cambios` sin sobrescribir contraseñas ni duplicar filas.
   - Cierra su conexión antes de terminar.
   - *Recomendación de seguridad:* una vez confirmado el ingreso del administrador en producción, eliminar `ADMIN_INICIAL_CONTRASENA` del panel de Render.
3. **Paso 3 — Arranque de NestJS:** `exec node /app/dist/main.js` levanta la API bajo `/api` y sirve el frontend compilado desde `/app/public` con fallback SPA para cualquier `GET` fuera de `/api/*`.

---

## 5. Procedimiento de Despliegue, Verificación y Actualizaciones

### Verificación posterior al primer despliegue
1. Revisar logs de Render: confirmar `[OK] Se aplicaron 12 migración(es)`, `[OK] Administrador inicial creado exitosamente` y `Backend de gimnasio escuchando en 0.0.0.0:...`.
2. Abrir `https://<tu-servicio>.onrender.com/api/health` -> debe responder `200 OK` con `{"status":"ok","service":"gym-backend",...}`.
3. Abrir `https://<tu-servicio>.onrender.com/` -> debe cargar la interfaz React.
4. Iniciar sesión como administrador, crear los profesores, alumnos, catálogo y planes de demostración.

### Actualización posterior del servicio
1. Hacer push de los cambios (y nuevas migraciones si las hubiera) a la rama configurada en Render.
2. Render reconstruirá el `Dockerfile` multi-stage, ejecutará únicamente las migraciones nuevas (si hay) y reiniciará NestJS sin duplicar el administrador ni perder datos.
3. **Importante para la defensa oral:** Render Free suspende el servicio tras **15 minutos de inactividad** (el primer request puede demorar 30–60 s en despertar). Abrir `/api/health` 2 minutos antes de comenzar la presentación.

### Desarrollo local (sin cambios)
El flujo local con `docker compose up -d` + `pnpm dev` (Vite en `5173` + NestJS en `3000`) permanece **100% intacto**, ya que `FRONTEND_DIST_DIR` no se define en desarrollo y `DB_SSL` queda desactivado por defecto.
