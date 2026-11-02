# Proyecto 3: Sistema de Gestión y Seguimiento de Entrenamiento de Gimnasio

Sistema desarrollado con enfoque **Domain-Driven Design (DDD)** para la gestión y seguimiento del entrenamiento físico (planes de entrenamiento, ejercicios, cargas, repeticiones y evolución), correspondiente a la cátedra de **Ingeniería y Calidad de Software**.

---

## 1. Arquitectura y Principios de Diseño

El sistema está concebido como un **monolito modular** con separación estricta de responsabilidades en cuatro capas:

1. **Dominio (`backend/src/domain`)**:
   - Contiene la lógica del negocio de los contextos de **Identidad y Acceso** (`Cuenta`, `CorreoElectronico`), **Gestión de Alumnos y Asignaciones** (`Alumno`, `RegistroReasignacion`), **Catálogo de Ejercicios** (`Ejercicio`, `ReferenciaVideo`, `ModalidadEjercicio`, `ConvencionCarga`), **Planes de Entrenamiento** (`PlanEntrenamiento`, `DiaPlan`, `OcurrenciaPlan`, `Prescripcion`, `DatosPrescripcionBorrador`, `VigenciaPlan`, `FichaEjercicio`, `CargaKg`) y **Sesiones de Entrenamiento y Semáforo** (`SesionEntrenamiento`, `EjercicioEnSesion`, `SerieRegistrada`, `EstadoSesion`, `EstadoSerie`, `PercepcionEsfuerzo`, `ClasificadorEjecucion`, `ResultadoSemaforo`, `ColorSemaforo`, `Motivo`), manteniendo invariantes para la futura historia de peso corporal (`MedicionCorporal`).
   - **Invariante (MQ-05)**: El dominio es independiente y no importa paquetes de NestJS, TypeORM, React ni detalles de transporte HTTP.
   - `Cuenta` se mantiene como agregado de identidad sin duplicar allí la responsabilidad del alumno (`Alumno` referencia `cuentaId` y `profesorResponsableId`, y el historial de `RegistroReasignacion` se consulta por separado sin cargar una colección creciente con cada `Alumno`).
   - `Ejercicio` modela su identidad propia (permitiendo nombres duplicados diferenciados por ID), valida combinaciones de modalidad y convención de carga (`MR-04`), aplica el congelamiento de características tras su primera publicación en un plan (`MR-05`) y normaliza enlaces de YouTube mediante `ReferenciaVideo` (`MR-06`, apartado 12.1 y ampliación para YouTube Shorts).
   - `PlanEntrenamiento` modela borradores incompletos (`DatosPrescripcionBorrador` conserva ausencias como `null` sin convertirlas en cero), control de revisión (`revisionEsperada`), identidad propia por `OcurrenciaPlan` (permitiendo repetir un mismo ejercicio en el día o entre días con prescripciones independientes), autoría histórica (`autorId`) separada del profesor responsable actual (`MR-18`), y publicación atómica con copia inmutable de `FichaEjercicio` y `Prescripcion` (`MR-07` a `MR-11`).
   - `SesionEntrenamiento` copia exclusivamente la ficha y prescripciones del día seleccionado de un plan vigente, garantiza una única sesión abierta en curso por alumno mediante `SELECT ... FOR UPDATE` (`MCA-06.4`, `MR-11`), permite registrar series realizadas (cumplimiento y carga) u omitidas con motivo obligatorio limpiando carga previa (`MR-12`), exige percepción al finalizar cuando hay series realizadas (`MR-13`) y evalúa el semáforo exclusivamente en backend mediante `ClasificadorEjecucion` (`MR-14`).
2. **Aplicación (`backend/src/application`)**:
   - Orquesta los casos de uso de identidad y profesores (`InicializarAdministradorInicialUseCase`, `IniciarSesionUseCase`, `ObtenerSesionActualUseCase`, `CerrarSesionUseCase`, `CambiarContrasenaPropiaUseCase`, `CrearProfesorUseCase`, `ListarProfesoresUseCase`, `EditarProfesorUseCase`, `CambiarEstadoProfesorUseCase`), de gestión y reasignación de alumnos (`CrearAlumnoUseCase`, `ListarAlumnosPropiosUseCase`, `ObtenerAlumnoPropioUseCase`, `EditarAlumnoPropioUseCase`, `CambiarEstadoAlumnoPropioUseCase`, `ListarAlumnosAdministracionUseCase`, `ReasignarAlumnoUseCase`, `ListarHistorialReasignacionesUseCase`), del catálogo compartido de ejercicios (`CrearEjercicioUseCase`, `ListarCatalogoEjerciciosUseCase`, `ObtenerEjercicioUseCase`, `EditarEjercicioUseCase`, `DesactivarEjercicioUseCase`), de planes de entrenamiento (`CrearBorradorPlanUseCase`, `GuardarBorradorPlanUseCase`, `PublicarPlanUseCase`, `ListarPlanesAlumnoProfesorUseCase`, `ObtenerPlanProfesorUseCase`, `ListarMisPlanesAlumnoUseCase`, `ObtenerMiPlanPublicadoUseCase`) y de sesiones de entrenamiento (`IniciarEntrenamientoUseCase`, `ObtenerMiSesionEnCursoUseCase`, `GuardarAvanceSesionUseCase`, `FinalizarSesionUseCase`, `CancelarSesionUseCase`, `ListarMisSesionesAlumnoUseCase`, `ObtenerMiSesionAlumnoUseCase`, `ListarSesionesAlumnoProfesorUseCase`, `ObtenerSesionProfesorUseCase`).
   - Coordina autorizaciones en servidor (`MR-01` a `MR-14`, `MR-17`, `MR-18`), transacciones atómicas y bloqueos pesimistas mediante `UnidadDeTrabajo` para serializar sesiones concurrentes, publicaciones de planes y reasignaciones/desactivaciones.
3. **Infraestructura (`backend/src/infrastructure`)**:
   - Persistencia en MySQL con TypeORM, migraciones reales versionadas con `synchronize: false` (`1730380000000-CrearIdentidadYSesiones`, `1730390000000-CrearAlumnosYReasignaciones`, `1730400000000-CrearCatalogoEjercicios`, `1730410000000-CrearPlanesEntrenamiento` y `1730420000000-CrearSesionesEntrenamiento`), unidad de trabajo transaccional con `SELECT ... FOR UPDATE` en orden determinístico de IDs, búsqueda en catálogo insensible a mayúsculas y acentos con escape explícito de comodines SQL (`LIKE ... ESCAPE '\\'`), persistencia de sesiones en `sesiones_autenticacion`, cookies `HttpOnly` (`SameSite=Lax`, `Secure` según el entorno), protección CSRF double-submit y hashing seguro mediante `node:crypto.scrypt`.
4. **Presentación (`backend/src/presentation` y `frontend/src`)**:
   - Backend: Controladores REST delgados bajo prefijo `/api` (`/api/health`, `/api/auth/*`, `/api/profesores/*`, `/api/alumnos/*`, `/api/administracion/alumnos/*`, `/api/ejercicios/*`, `/api/alumnos/:alumnoId/planes`, `/api/planes/*`, `/api/mis-planes/*`, `/api/mis-sesiones/*`, `/api/alumnos/:alumnoId/sesiones`, `/api/sesiones/:sesionId`).
   - Frontend: Aplicación React con TypeScript y Vite separada en componentes por responsabilidad (`AdminProfesoresSection`, `AdminAlumnosReasignacionSection`, `ProfesorMisAlumnosSection`, `ProfesorCatalogoEjerciciosSection`, `ProfesorPlanesAlumnoSection`, `ProfesorSesionesAlumnoSection`, `AlumnoInicioSection`, `AlumnoMisPlanesSection`, `AlumnoEntrenamientoSection`, `CambiarContrasenaSection`), accesible y adaptable desde 360 px hasta escritorio (`MQ-03`).

---

## 2. Matriz de Versiones: Declaradas vs. Instaladas

- **Entorno de ejecución**: `Node.js v24.21.0`
- **Gestor de paquetes**: `pnpm v12.4.2` (con `pnpm-lock.yaml` preservado)
- **Motor de Base de Datos**: `MySQL v8.4` (imagen `mysql:8.4` LTS en Docker expuesta en el puerto host **3307**)

### Comparativa de Dependencias

| Componente / Paquete          | Rango Declarado (`package.json`) | Versión Real Instalada (`lockfile`) | Justificación de Uso                         |
| :---------------------------- | :------------------------------- | :---------------------------------- | :------------------------------------------- |
| **@nestjs/core / common**     | `^11.0.11`                       | `11.0.11`                           | Framework principal de backend modular.      |
| **@nestjs/typeorm**           | `^11.0.0`                        | `11.0.0`                            | Integración TypeORM con NestJS.              |
| **typeorm**                   | `^0.3.20`                        | `0.3.20`                            | ORM con soporte de migraciones y DataSource. |
| **mysql2**                    | `^3.12.0`                        | `3.24.6`                            | Driver cliente nativo para MySQL 8.4.        |
| **typescript (backend)**      | `^5.7.3`                         | `5.9.3`                             | Compilador TypeScript estricto.              |
| **jest**                      | `^29.7.0`                        | `29.7.0`                            | Framework de pruebas unitarias de backend.   |
| **supertest**                 | `^7.0.0`                         | `7.0.0`                             | Pruebas de integración HTTP contra API.      |
| **react / react-dom**         | `^19.0.0`                        | `19.2.5`                            | Biblioteca de interfaz de usuario.           |
| **vite**                      | `^6.2.0`                         | `6.4.5`                             | Servidor de desarrollo y empaquetador web.   |
| **vitest**                    | `^3.0.7`                         | `3.2.7`                             | Suite de pruebas de componentes frontend.    |
| **@testing-library/react**    | `^16.2.0`                        | `16.3.2`                            | Pruebas de comportamiento sobre el DOM.      |
| **@testing-library/jest-dom** | `^6.6.3`                         | `6.10.0`                            | Matchers semánticos para Testing Library.    |
| **concurrently**              | `^9.1.2`                         | `9.2.5`                             | Ejecución concurrente de dev servers.        |
| **prettier**                  | `^3.5.3`                         | `3.9.10`                            | Formateador de código uniforme.              |
| **eslint**                    | `^9.21.0`                        | `9.39.5`                            | Linter estático (Flat Config).               |

---

## 3. Guía de Puesta en Marcha y Demostración (HU-01 a HU-06 [consulta], HU-12 y HU-13)

### Paso 1: Configurar variables de entorno

Copiar las plantillas `.env.example` si aún no existen:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

En `backend/.env`, definir los datos locales para inicializar el administrador único del gimnasio (sin incluir contraseñas predeterminadas en el código fuente ni subir credenciales reales a Git):

```env
PORT=3000
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3307
DB_USER=gym_user
DB_PASSWORD=gym_password
DB_NAME=gym_db
DB_TEST_NAME=gym_test_db

ADMIN_INICIAL_NOMBRE=Administrador Principal
ADMIN_INICIAL_CORREO=admin@gimnasio.local
ADMIN_INICIAL_CONTRASENA=AdminDemo2026!
```

> **Nota sobre puertos de MySQL**: El contenedor Docker mapea el puerto **3307** del host hacia el puerto 3306 interno del contenedor para convivir sin conflictos con el servicio local `MySQL80` de Windows (que utiliza el puerto 3306).

### Paso 2: Levantar MySQL 8.4 en Docker Compose

Asegurarse de que **Docker Desktop** esté en ejecución y levantar el contenedor:

```bash
pnpm db:up
```

### Paso 3: Ejecutar las migraciones reales (`synchronize: false`)

```bash
pnpm migration:run
pnpm migration:show
```

Esto ejecuta las migraciones `1730380000000-CrearIdentidadYSesiones`, `1730390000000-CrearAlumnosYReasignaciones`, `1730400000000-CrearCatalogoEjercicios`, `1730410000000-CrearPlanesEntrenamiento` y `1730420000000-CrearSesionesEntrenamiento`, creando o manteniendo las tablas `cuentas` (`UQ_cuentas_correo_normalizado`), `sesiones_autenticacion`, `alumnos`, `registros_reasignacion`, `ejercicios`, `planes_entrenamiento`, `dias_plan`, `ocurrencias_plan`, `sesiones_entrenamiento`, `ejercicios_en_sesion` y `series_registradas` en `gym_db`.

### Paso 4: Inicializar el Administrador Inicial (comando explícito e idempotente)

```bash
pnpm admin:init
```

- Si la cuenta administradora inicial no existe, la crea con rol `ADMINISTRADOR` y estado `ACTIVA`.
- Si se vuelve a ejecutar `pnpm admin:init`, informa que ya existe sin modificar su contraseña, sin elevar cuentas comunes ni crear administradores adicionales.

### Paso 5: Iniciar Backend y Frontend

```bash
pnpm dev
```

- **Backend API**: `http://localhost:3000/api`
- **Frontend Web**: `http://localhost:5173`

### Paso 6: Recorrido demostrable completo en el navegador

1. **Ingresar como Administrador y registrar profesores**:
   - Abrir `http://localhost:5173` e ingresar con `ADMIN_INICIAL_CORREO` y `ADMIN_INICIAL_CONTRASENA`.
   - En **Profesores**, crear dos profesores activos (Profesor A y Profesor B) y verificar la edición de datos.
2. **Ingresar como Profesor A, gestionar alumnos (`HU-02`), catálogo (`HU-03`) y planes de entrenamiento (`HU-04` y `HU-05`)**:
   - Cerrar sesión e ingresar con la cuenta del Profesor A.
   - En **Mis alumnos**, dar de alta un alumno con nombre, correo y contraseña inicial (`MCA-02.1`).
   - En **Ejercicios** (`HU-03`), crear ejercicios con modalidad (`Repeticiones` o `Tiempo`), convención de carga y enlace opcional de YouTube (videos estándar `watch?v=`, Shorts `shorts/` o enlaces cortos `youtu.be/`, con soporte de barra final y parámetros de compartir).
   - Volver a **Mis alumnos**, pulsar **Planes** sobre el alumno y pulsar **+ Nuevo plan en borrador** (`HU-04`):
     - Definir nombre, objetivo, preparación opcional, fecha de inicio y duración en semanas (1 a 4).
     - Agregar días, incorporar ejercicios activos del catálogo (incluso repitiendo un ejercicio con prescripciones distintas), reordenar días u ocurrencias, guardar el borrador y verificar la confirmación.
     - Pulsar **Revisar y publicar plan** (`HU-05`), verificar la vista previa (con fecha de fin inclusiva calculada) y confirmar la publicación.
3. **Ingresar como Alumno e iniciar entrenamiento (`HU-06`), registrar series y evaluar semáforo (`HU-07`)**:
   - Cerrar sesión e ingresar con la cuenta del alumno activo.
   - Ir a **Mis planes**, visualizar el plan publicado con su condición (`Vigente`).
   - Sobre el día deseado, pulsar **Iniciar entrenamiento** (`MCA-06.4`):
     - Se crea una copia exacta del día y sus prescripciones fijas en una única sesión abierta en curso (`MR-11`). Si ya existía una sesión en curso, el sistema la retoma automáticamente sin duplicarla.
     - Registrar series: marcar series como **Realizada** (indicando si cumplió el objetivo y la carga utilizada) u **Omitida** con motivo obligatorio (`MR-12`).
     - Al cambiar de omitida a realizada, el motivo se limpia automáticamente.
     - Si intenta salir habiendo realizado cambios, el sistema advierte sobre modificaciones sin guardar (`MCA-07.2`).
     - Guardar avance explícitamente (`Guardar avance`), manteniendo el estado recuperable ante recarga de pantalla.
     - Seleccionar la percepción de esfuerzo (`Fácil`, `Adecuada`, `Difícil`) requerida para finalizar cuando hay series realizadas (`MR-13`).
     - Pulsar **Finalizar entrenamiento y ver semáforo** (`MCA-07.3`, `MCA-07.5`):
       - El backend calcula el semáforo de cada ejercicio mediante `ClasificadorEjecucion` (`MR-14`).
       - Se presenta el resultado mediante un indicador con color, etiqueta textual legible (`Verde`, `Amarillo`, `Rojo`) y explicación detallada del resultado (sin depender exclusivamente del color).
4. **Ingresar como Profesor responsable y consultar el resultado (`MCA-09.1` y `HU-07`)**:
   - Ingresar con la cuenta del Profesor responsable.
   - En **Mis alumnos**, pulsar **Sesiones** sobre el alumno:
     - Consultar el historial paginado (20 por página, de más reciente a más antigua).
     - Pulsar **Consultar resultado** sobre la sesión finalizada para auditar las series registradas, carga, motivo de omisiones, percepción de esfuerzo y el semáforo obtenido por cada ejercicio.
5. **Verificar restricción de desactivación y reasignar desde el Administrador (`HU-12` y `HU-13`)**:
   - Ingresar nuevamente como Administrador, transferir el alumno al Profesor B en **Alumnos y Reasignación** y comprobar que el Profesor B obtiene acceso a los planes y sesiones del alumno conservando la autoría original (`MCA-13.3`).

---

## 4. Estado de Criterios de Aceptación y Reglas del Dominio (`MCA` / `MR`)

| Identificador               | Estado                    | Evidencia / Detalle                                                                                                                                                                                                                                                                                                            |
| :-------------------------- | :------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MCA-01.1..01.5**          | Cubierto (alcance actual) | Ingreso por rol (`ADMINISTRADOR`, `PROFESOR`, `ALUMNO`), error genérico, control de permisos/estado/CSRF en servidor, cambio de contraseña con hash `scrypt` y cierre real de sesión. _Los permisos sobre pesajes aguardan ese módulo._                                                                                        |
| **MCA-02.1..02.5**          | Cubierto (alcance actual) | Alta transaccional de `Cuenta` y `Alumno`, listado/edición propios, desactivación y reactivación de alumnos conservando identidad, responsable, planes y sesiones de entrenamiento (`MCA-02.3`). _La conservación de pesos se comprobará cuando exista ese módulo._                                                            |
| **MCA-03.1..03.5**          | Cubierto                  | Catálogo compartido entre profesores activos, búsqueda acento-insensible con escape SQL, congelamiento automático transaccional (`usadoEnPlanPublicado = true`) al publicar un plan (`MCA-03.4`), y desactivación excluyendo de selectores sin afectar fichas publicadas (`MCA-03.5`).                                         |
| **MCA-04.1..04.5**          | Cubierto                  | Creación y edición de borradores por el profesor responsable actual; ocultamiento al alumno; agregar/quitar/reordenar días y ocurrencias con identidad propia; borradores incompletos sin convertir ausencias en cero; control de revisión (`409 CONFLICTO_REVISION_PLAN`).                                                    |
| **MCA-05.1..05.5**          | Cubierto                  | Publicación atómica validando estructura completa, vigencia en Argentina (`inicio + 7 * semanas - 1`), no superposición inclusiva serializada en MySQL (`FOR UPDATE`), inmutabilidad de planes publicados (`409 PLAN_PUBLICADO_INMUTABLE`), idempotencia ante reintentos y rollback verificado ante fallos post SQL.           |
| **MCA-06.1..06.3**          | Cubierto                  | Consulta de planes publicados por alumno y profesor responsable con condición (`VIGENTE`, `FUTURO`, `VENCIDO`), navegación entre vista completa del plan y vista ampliada de un día, y consulta de ocurrencia con indicaciones y video de la `FichaEjercicio` publicada.                                                       |
| **MCA-06.4 / MCA-06.5**     | Cubierto                  | Inicio explícito de entrenamiento exigiendo plan vigente en Argentina; copia inmutable de ocurrencias y prescripciones del día; concurrencia serializada de sesión única abierta en curso por alumno; persistencia de avance recuperable y finalización permitida aun si el plan vence durante el entrenamiento (`MR-11`).     |
| **MCA-07.1..07.5**          | Cubierto                  | Registro de series realizadas (cumplimiento + carga) u omitidas (motivo obligatorio 1..500 caracteres, sin carga); percepción obligatoria al finalizar si hay series realizadas; cancelación con motivo obligatorio; evaluación de semáforo por backend en Verde, Amarillo o Rojo con explicación legible (`MR-12` a `MR-14`). |
| **MCA-09.1**                | Cubierto (alcance actual) | Consulta mínima paginada del historial de sesiones (orden descendente, 20 por página) para el alumno y su profesor responsable actual. _Gráficos de evolución y métricas acumuladas (`MCA-09.2..09.5`) corresponden a la siguiente etapa._                                                                                     |
| **MCA-12.1..12.5**          | Cubierto                  | Alta, listado, edición y desactivación de profesores permitida solo con `0` alumnos asignados bajo bloqueo `FOR UPDATE`, protegiendo al administrador inicial.                                                                                                                                                                 |
| **MCA-13.1..13.5**          | Cubierto (alcance actual) | Listado administrativo sin datos deportivos, transferencia transaccional con `RegistroReasignacion`, conservación de planes, autoría original (`autorId`) y sesiones con cambio inmediato de acceso entre profesores (`MCA-13.3`).                                                                                             |
| **MR-01..MR-14, MR-17..18** | Cubierto (alcance actual) | Reglas de acceso, cuentas, responsabilidad, catálogo, videos, planes, prescripción (`MR-08`), publicación/vigencia (`MR-09`), inmutabilidad (`MR-10`), sesión única (`MR-11`), series y cargas (`MR-12`), percepción (`MR-13`), semáforo (`MR-14`), integridad transaccional (`MR-17`) y reasignación (`MR-18`).               |
| **Ampliación Circuitos**    | Cubierto                  | Estructuras en circuito ($E1, E2, E3$), matriz de prescripción semanal (1 a 4 semanas), RIR objetivo, micropausa y macropausa informativas, selector de semana en alumno, visualización agrupada y ejecución de sesión en circuito. Ver [Addendum: Circuitos y Semanas](docs/addendum-circuitos-y-semanas.md).                 |
| **Ampliación Circuitos**    | Cubierto                  | Estructuras en circuito ($E1, E2, E3$), matriz de prescripción semanal (1 a 4 semanas), RIR objetivo, micropausa y macropausa informativas, selector de semana en alumno, visualización agrupada y ejecución de sesión en circuito. Ver [Addendum: Circuitos y Semanas](docs/addendum-circuitos-y-semanas.md).                 |

---

## 5. Scripts de Verificación y Pruebas

| Comando               | Acción                                                                                               |
| :-------------------- | :--------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`      | Verificación estricta de tipos de TypeScript en backend y frontend (`tsc --noEmit`).                 |
| `pnpm lint`           | Análisis estático de código con ESLint en todo el workspace.                                         |
| `pnpm format:check`   | Comprobación de cumplimiento de formato con Prettier.                                                |
| `pnpm test`           | Pruebas unitarias de dominio, casos de uso y hashing en backend (Jest) y de UI en frontend (Vitest). |
| `pnpm test:e2e`       | Pruebas de integración HTTP + MySQL en la base exclusiva `gym_test_db` (`DB_TEST_NAME`).             |
| `pnpm build`          | Compilación de producción de backend (`nest build`) y frontend (`vite build`).                       |
| `pnpm migration:run`  | Ejecuta las migraciones pendientes en `gym_db`.                                                      |
| `pnpm migration:show` | Muestra el estado de las migraciones en el `DataSource`.                                             |
| `pnpm admin:init`     | Inicializa de forma explícita e idempotente la cuenta administradora inicial.                        |

> **Aislamiento de la base de pruebas**: Las pruebas de integración (`backend/test/identidad-profesores.e2e-spec.ts`) se conectan exclusivamente a `DB_TEST_NAME` (`gym_test_db`), ejecutan las migraciones reales allí y verifican por código que nunca coincida con `DB_NAME` (`gym_db`), preservando intactos los datos y volúmenes de desarrollo.
