# Guía de Defensa Oral — Proyecto 3 (UTN)

> **Materias:** Ingeniería y Calidad de Software · Programación Avanzada (UTN)  
> **Estado del repositorio auditado:** rama `dev` · commit `HEAD` `c1b88ed981ca8330325763cccf4c106e09b4a77a` (`feat: implement frontend application shell and role-based views for gym management system`) + 22 archivos modificados y 3 archivos nuevos sin commit correspondientes a las correcciones técnicas acotadas de DDD, concurrencia y E2E (ver `docs/auditoria-consistencia-ddd.md`).  
> **Nota sobre criterios de aceptación (limitación explícita):** En el repositorio actual **no existe** todavía un documento revisado de 11 HU y 60 criterios de aceptación. La documentación presente en `docs/auditoria-entrada/` corresponde a `DOC-02-HU Ed. 2.0` (**11 HU y 55 CA**, `CA-01.1` a `CA-13.5`). En esta guía se utilizan los **55 CA reales** de `DOC-02-HU` y las **7 extensiones implementadas y verificadas** (`EXT-01` a `EXT-07`) registradas en `docs/auditoria-consistencia-ddd.md`, **sin inventar criterios**.

---

## 1. Arquitectura General Real del Proyecto

El sistema es un **monolito modular** en monorepo (`pnpm` workspaces) con:
- **Backend:** NestJS 11 + TypeScript 5.7 + TypeORM 0.3 + MySQL 8.4 (`synchronize: false`, migraciones numeradas).
- **Frontend:** React 19 + TypeScript 5.7 + Vite 6 + Vitest + React Testing Library.

### 1.1. Capas y responsabilidades

| Capa | Ruta real | Responsabilidad real | Ejemplo concreto (archivo, clase, método, líneas) |
| :--- | :--- | :--- | :--- |
| **Dominio** | `backend/src/domain/` | Núcleo puro de negocio: raíces de agregado, entidades internas, Value Objects, enums, errores tipados de dominio, servicios de dominio e interfaces de repositorio. **Cero dependencias de NestJS, TypeORM, Express o React.** | `backend/src/domain/planes/plan-entrenamiento.entity.ts` (`PlanEntrenamiento.publicar`, L973; `crearBorradorActualizacion`, L269); `backend/src/domain/sesiones/clasificador-ejecucion.service.ts` (`ClasificadorEjecucion.clasificar`, L27–120). |
| **Aplicación** | `backend/src/application/` | Casos de uso que orquestan transacciones (`UnidadDeTrabajo`), bloqueos pesimistas (`FOR UPDATE`), autorización por rol/pertenencia, reloj del sistema (`RelojSistema`), generador de IDs (`GeneradorIdentidad`) y repositorios. Sin decoradores `@Injectable()`. | `backend/src/application/planes/casos-uso/publicar-plan.use-case.ts` (`PublicarPlanUseCase.ejecutar`, L40–196); `backend/src/application/sesiones/casos-uso/registrar-encuesta-wellness.use-case.ts` (`RegistrarEncuestaWellnessUseCase.ejecutar`, L28–91). |
| **Infraestructura** | `backend/src/infrastructure/` | Implementaciones concretas sobre MySQL/TypeORM (`*.orm-entity.ts`, `repositorio-*-mysql.ts`), `UnidadDeTrabajoMysql`, migraciones SQL, seguridad (`ServicioHashScrypt`), reloj y generador UUID. | `backend/src/infrastructure/alumnos/persistencia/unidad-de-trabajo-mysql.ts` (`UnidadDeTrabajoMysql.ejecutarEnTransaccion`, L38–128); `backend/src/infrastructure/planes/persistencia/repositorio-plan-mysql.ts` (`RepositorioPlanMysql.guardar`, L91–175). |
| **Presentación (Backend)** | `backend/src/presentation/` | Controladores HTTP REST (`/api/...`), guard de sesión + CSRF + roles (`SesionAutenticadaGuard`), filtro global de excepciones de dominio (`ErrorIdentidadExceptionFilter`) y composición de dependencias (`IdentidadModule`). | `backend/src/presentation/identidad/sesion-autenticada.guard.ts` (`canActivate`, L36–83); `backend/src/presentation/identidad/error-identidad.filter.ts` (`catch`, L25–57). |
| **Frontend** | `frontend/src/` | SPA React organizada por rol (`ADMINISTRADOR`, `PROFESOR`, `ALUMNO`), cliente HTTP tipado (`api.ts`) con manejo de cookies `HttpOnly` + cabecera `X-CSRF-Token`. | `frontend/src/App.tsx`, `frontend/src/services/api.ts`, `frontend/src/components/AlumnoEntrenamientoSection.tsx`, `frontend/src/components/ProfesorPlanesAlumnoSection.tsx`. |

### 1.2. Organización de módulos y regla de dependencias
- **Subdominios funcionales (6 contextos en `domain/`, `application/`, `infrastructure/`, `presentation/`):** `identidad`, `alumnos`, `catalogo`, `planes`, `sesiones`, `mediciones` (más `evolucion` en `application/` y `presentation/`, que consulta `CalculadorEvolucionCargas` de `domain/sesiones`).
- **Dirección de dependencias (Dependency Rule):**
  - `presentation` -> `application` y `domain` (y `infrastructure` solo en el composition root `IdentidadModule`).
  - `infrastructure` -> `domain` y `application/identidad/contratos` (implementa interfaces definidas en capas internas).
  - `application` -> `domain` y contratos propios (`UnidadDeTrabajo`, `RelojSistema`, `GeneradorIdentidad`, `ServicioHashContrasena`).
  - `domain` -> **solo `domain`** (verificado con búsqueda estática: **0 imports** de `@nestjs`, `typeorm`, `express`, `mysql2` o `react`).

### 1.3. Inyección de dependencias (DI)
- En `backend/src/presentation/identidad/identidad.module.ts`, todos los repositorios, servicios de infraestructura y casos de uso se registran explícitamente usando **tokens `Symbol`** (ej. `UNIDAD_DE_TRABAJO`, `RELOJ_SISTEMA`, `GENERADOR_IDENTIDAD`, `REPOSITORIO_PLAN`) y **`useFactory`** (L302–640).
- **Ventaja defendible:** los casos de uso son clases TypeScript puras sin `@Injectable()` ni `@Inject()`, 100% instanciables en tests unitarios con `new CasoDeUso(mock1, mock2)` sin levantar NestJS.
- **Debilidad honesta a reconocer si preguntan:** `IdentidadModule` actúa actualmente como contenedor único de DI para los 6 subdominios en lugar de módulos NestJS separados por contexto. No contamina el dominio, pero es una mejora de modularidad pendiente en `presentation/`.

### 1.4. Entidades, Raíces de Agregado, Value Objects y Servicios de Dominio

| Categoría DDD | Clases reales en el repositorio | Archivo y líneas |
| :--- | :--- | :--- |
| **Raíces de Agregado** | `Cuenta`, `Alumno`, `Ejercicio`, `PlanEntrenamiento`, `SesionEntrenamiento`, `MedicionCorporal` | `cuenta.entity.ts:25`, `alumno.entity.ts:19`, `ejercicio.entity.ts:57`, `plan-entrenamiento.entity.ts:131`, `sesion-entrenamiento.entity.ts:56`, `medicion-corporal.entity.ts:40` |
| **Entidades internas (hijas de agregado)** | `DiaPlan`, `OcurrenciaPlan` (en `PlanEntrenamiento`); `EjercicioEnSesion`, `CalentamientoEnSesion`, `SerieRegistrada` (en `SesionEntrenamiento`); `RegistroReasignacion` (auditoría de `Alumno`) | `dia-plan.entity.ts`, `ocurrencia-plan.entity.ts:29`, `ejercicio-en-sesion.entity.ts:37`, `calentamiento-en-sesion.entity.ts:23`, `serie-registrada.entity.ts`, `registro-reasignacion.entity.ts:18` |
| **Value Objects** | `CorreoElectronico`, `ReferenciaVideo`, `CargaKg`, `VigenciaPlan`, `FichaEjercicio`, `Prescripcion`, `DatosPrescripcionBorrador`, `ConfiguracionEstructura`, `PrescripcionSemanaEstructura`, `EncuestaWellness`, `PuntajeWellnessItem`, `ResultadoSemaforo`, `Motivo`, `PesoCorporalKg` | `correo-electronico.vo.ts:8`, `referencia-video.vo.ts:24`, `carga-kg.vo.ts:11`, `vigencia-plan.vo.ts:15`, `ficha-ejercicio.vo.ts:25`, `prescripcion.vo.ts:31`, `configuracion-estructura.vo.ts:26`, `prescripcion-semana-estructura.vo.ts:22`, `encuesta-wellness.vo.ts:86`, `puntaje-wellness-item.vo.ts:3`, `resultado-semaforo.vo.ts:18`, `motivo.vo.ts:8`, `peso-corporal-kg.vo.ts:15` |
| **Servicios de Dominio puros** | `ClasificadorEjecucion`, `CalculadorEvolucionCargas`, `DerivadorEstadoDiasPlan` | `clasificador-ejecucion.service.ts:19`, `calculador-evolucion-cargas.service.ts:69`, `derivador-estado-dias-plan.service.ts:34` |

### 1.5. Repositorios, DTOs/Mapeadores, Unidad de Trabajo, Errores y Concurrencia
- **Repositorios (interfaces en `domain/` + implementaciones MySQL en `infrastructure/`):**
  - `RepositorioCuenta` / `RepositorioCuentaMysql`
  - `RepositorioAlumno` / `RepositorioAlumnoMysql`
  - `RepositorioEjercicio` / `RepositorioEjercicioMysql`
  - `RepositorioPlan` / `RepositorioPlanMysql`
  - `RepositorioSesionEntrenamiento` / `RepositorioSesionEntrenamientoMysql`
  - `RepositorioMedicion` / `RepositorioMedicionMysql`
- **DTOs y mapeadores:**
  - En `presentation/*/*.controller.ts` se definen DTOs de entrada HTTP (ej. `RegistrarWellnessBodyDto` en `mis-sesiones-alumno.controller.ts:45–52`).
  - Las vistas de salida (`VistaDetallePlan`, `VistaDetalleSesion`, `VistaResumenSesion`) se construyen desde funciones puras de mapeo (ej. `construirVistaDetalleSesion` en `repositorio-sesion-entrenamiento.interface.ts`) y los repositorios traducen entre `*.orm-entity.ts` y agregados de dominio mediante `*.reconstruir(...)`.
- **Unidad de Trabajo y transacciones:** `UnidadDeTrabajoMysql.ejecutarEnTransaccion()` (`backend/src/infrastructure/alumnos/persistencia/unidad-de-trabajo-mysql.ts:38–128`) abre una transacción explícita `READ COMMITTED` en TypeORM y expone un `ContextoTransaccional` con todos los repositorios ligados al mismo `EntityManager` + métodos de bloqueo pesimista `SELECT id FROM ... WHERE id = ? FOR UPDATE` (`bloquearAlumno`, `bloquearCuentasEnOrden`, `bloquearPlan`, `bloquearSesionEntrenamiento`, `bloquearEjerciciosEnOrden`).
- **Manejo centralizado de errores:** cada subdominio lanza su clase tipada (`ErrorDominioIdentidad`, `ErrorDominioAlumno`, `ErrorDominioCatalogo`, `ErrorDominioPlan`, `ErrorDominioSesion`, `ErrorDominioMedicion`) con un `codigo` semántico. El filtro global `ErrorIdentidadExceptionFilter` (`backend/src/presentation/identidad/error-identidad.filter.ts:16–172`) captura las 6 clases y traduce cada código a su HTTP status exacto (`400`, `401`, `403`, `404`, `409`) devolviendo `{ codigo, mensaje }` sin acoplar el dominio a HTTP.
- **Control de concurrencia (doble barrera):**
  1. **Pesimista (`FOR UPDATE`):** jerarquía consistente de bloqueos en los 10 casos de uso transaccionales (`1. alumno -> 2. cuentas ordenadas -> 3. planes ordenados -> 4. sesiones -> 5. ejercicios ordenados`) para serializar escrituras concurrentes y prevenir inversiones de locks.
  2. **Optimista (`revision` / `revisionEsperada`):** en `PlanEntrenamiento.actualizarBorrador` (L647–656), `PlanEntrenamiento.publicar` (L999–1006), `SesionEntrenamiento.guardarAvance` (L371), `finalizar` (L401), `cancelar` (L447) y `registrarWellness` (L691–693), rechazando sobrescrituras silenciosas con `409 Conflict`.
  3. **Restricciones SQL:** índices únicos en BD (`correo` en `cuentas`, `(alumno_id, fecha)` en `mediciones_corporales`, `(plan_id, estructura)` y `(plan_id, estructura, semana)` en circuitos).

### 1.6. Principios SOLID efectivamente aplicados
- **S (Single Responsibility):** `ClasificadorEjecucion` solo clasifica el semáforo; `ReferenciaVideo` solo valida/normaliza enlaces YouTube; `ErrorIdentidadExceptionFilter` solo traduce errores de dominio a HTTP; cada caso de uso representa una única operación de negocio.
- **O (Open/Closed):** `ClasificadorEjecucion` soporta el modo histórico por serie y el modo autovaloración vigente sin romper sesiones previas; `PlanEntrenamiento` convive con `INDIVIDUAL` y `CIRCUITO_SEMANAL`.
- **L (Liskov Substitution):** los repositorios en memoria usados en `*.spec.ts` sustituyen a los repositorios MySQL respetando los mismos contratos sin alterar el comportamiento de los casos de uso.
- **I (Interface Segregation):** contratos pequeños y específicos (`RelojSistema`, `GeneradorIdentidad`, `ServicioHashContrasena`, `VerificadorAsignacionesProfesor`) en lugar de una mega-interfaz de servicios. *(Matiz honesto: `ContextoTransaccional` de `UnidadDeTrabajo` sí agrupa los 7 repositorios en un solo contexto compartido).*
- **D (Dependency Inversion):** todos los casos de uso dependen de interfaces y símbolos (`RepositorioPlan`, `UnidadDeTrabajo`, `RelojSistema`), nunca de `Repository<PlanEntrenamientoOrmEntity>` ni de `DataSource` de TypeORM.

---

## 2. Trazabilidad Completa de las 11 Historias de Usuario

> **Referencia de criterios:** `DOC-02-HU Ed. 2.0` (55 CA) + extensiones verificadas (`EXT-01..EXT-07`) de `docs/auditoria-consistencia-ddd.md`.

### HU-01 — Autenticación, sesión y control de acceso
- **Necesidad:** permitir ingreso seguro para `ADMINISTRADOR`, `PROFESOR` y `ALUMNO`, cambio de contraseña, cierre de sesión y bloqueo de accesos no autorizados.
- **Criterios:** `CA-01.1` (3 roles), `CA-01.2` (mensaje genérico ante error/inactiva), `CA-01.3` (rechazo API por rol/sesión expirada), `CA-01.4` (cambio de contraseña + hash sin exponer), `CA-01.5` (cierre de sesión irreversible).
- **Demo frontend paso a paso:** 1) Intentar login con contraseña errónea -> ver mensaje genérico. 2) Ingresar como Admin, Profesor y Alumno -> ver vistas diferenciadas por rol. 3) Abrir "Cambiar contraseña", probar actual incorrecta (error) y luego válida (éxito). 4) Cerrar sesión y recargar F5 -> permanece en login.
- **Frontend:** `frontend/src/App.tsx`, `frontend/src/components/CambiarContrasenaSection.tsx`.
- **Endpoints y Controller:** `GET /api/auth/csrf`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/auth/cambiar-contrasena` en `backend/src/presentation/identidad/autenticacion.controller.ts` (L46–170) + `SesionAutenticadaGuard` (`sesion-autenticada.guard.ts:30–83`).
- **Casos de uso:** `IniciarSesionUseCase`, `ObtenerSesionActualUseCase`, `CerrarSesionUseCase`, `CambiarContrasenaPropiaUseCase`, `InicializarAdministradorInicialUseCase`.
- **Dominio:** Agregado `Cuenta` (`cuenta.entity.ts:25`), VO `CorreoElectronico` (`correo-electronico.vo.ts:8`), `validador-contrasena.ts`.
- **Repositorios y tablas:** `RepositorioCuentaMysql` (`cuentas`), `RepositorioSesionAutenticacionMysql` (`sesiones_autenticacion`), `ServicioHashScrypt` (`scrypt` + salt).
- **Reglas clave:** correo normalizado a minúsculas (`correo-electronico.vo.ts:20`), contraseña 8–128 chars (`validador-contrasena.ts`), CSRF `timingSafeEqual` en `POST/PUT/PATCH/DELETE` (`sesion-autenticada.guard.ts:56–64, 93–103`).
- **Pruebas:** `cuenta.spec.ts`, `servicio-hash-scrypt.spec.ts`, `identidad-casos-uso.spec.ts`, `identidad-profesores.e2e-spec.ts` (L547–650), `App.test.tsx`.
- **Orden de archivos en defensa:** `autenticacion.controller.ts` -> `sesion-autenticada.guard.ts` -> `iniciar-sesion.use-case.ts` -> `cuenta.entity.ts`.
- **Guión oral:** *"Usamos cookies HttpOnly + token CSRF validado con `timingSafeEqual` en `SesionAutenticadaGuard`. El dominio valida correo y estado activo de `Cuenta`, y `ServicioHashScrypt` abstrae el hash tras una interfaz."*
- **Preguntas probables:** *¿Por qué cookies HttpOnly en vez de JWT en `localStorage`?* Para mitigar XSS; además permite revocación inmediata en MySQL al cerrar sesión o desactivar la cuenta (`CA-01.5`, `CA-02.5`).

---

### HU-02 — Gestión de alumnos propios del profesor
- **Necesidad:** que cada profesor activo cree, edite, consulte y desactive/reactive solo a sus alumnos asignados, conservando el historial.
- **Criterios:** `CA-02.1` (alta asignada al profesor creador), `CA-02.2` (validaciones y atomicidad), `CA-02.3` (aislamiento por profesor incluso por ID), `CA-02.4` (edición), `CA-02.5` (desactivar/reactivar conservando datos).
- **Demo frontend:** Ingresar como Profesor -> "Mis alumnos" -> crear alumno -> editar nombre/correo -> desactivar alumno (comprobar que el alumno no puede ingresar) -> reactivar (conserva planes y sesiones).
- **Frontend:** `frontend/src/components/ProfesorMisAlumnosSection.tsx`.
- **Endpoints y Controller:** `GET/POST /api/alumnos`, `GET/PUT /api/alumnos/:id`, `PATCH /api/alumnos/:id/estado` en `backend/src/presentation/alumnos/alumnos-profesor.controller.ts` (L46–120).
- **Casos de uso:** `CrearAlumnoUseCase`, `ListarAlumnosPropiosUseCase`, `ObtenerAlumnoPropioUseCase`, `EditarAlumnoPropioUseCase`, `CambiarEstadoAlumnoPropioUseCase`.
- **Dominio:** Agregados `Alumno` (`alumno.entity.ts:19`, `esResponsableActual` L81) y `Cuenta` (`cuenta.entity.ts:124`); VO `CorreoElectronico`.
- **Repositorios y tablas:** `RepositorioAlumnoMysql` (`alumnos`), `RepositorioCuentaMysql` (`cuentas`), `UnidadDeTrabajoMysql`.
- **Reglas clave:** alta atómica de `Cuenta` + `Alumno` en una sola transacción (si falla `alumnos`, rollback de `cuentas`); `profesorResponsableId` siempre tomado de `req.sesionActiva.cuenta.id`, nunca del body; desactivar elimina sesiones activas en `sesiones_autenticacion`.
- **Pruebas:** `alumno.spec.ts`, `identidad-casos-uso.spec.ts`, `identidad-profesores.e2e-spec.ts` (L680–790, incluye rollback SQL simulado), `App.test.tsx`.
- **Archivos a abrir:** `alumnos-profesor.controller.ts` -> `crear-alumno.use-case.ts` -> `cambiar-estado-alumno-propio.use-case.ts` -> `alumno.entity.ts`.
- **Guión oral:** *"Crear un alumno involucra dos agregados (`Cuenta` y `Alumno`), por eso `CrearAlumnoUseCase` coordina ambos dentro de `UnidadDeTrabajoMysql`. Si falla la inserción en `alumnos`, MySQL revierte `cuentas`."*
- **Preguntas probables:** *¿Qué pasa si un profesor conoce el UUID de un alumno de otro profesor?* `ObtenerAlumnoPropioUseCase` y `EditarAlumnoPropioUseCase` verifican `alumno.esResponsableActual(actor.id)` y devuelven `403 ACCESO_PROHIBIDO`.

---

### HU-03 — Catálogo compartido de ejercicios y validación de videos
- **Necesidad:** mantener un catálogo compartido entre profesores con ejercicios por repeticiones o tiempo, carga opcional, video YouTube validado y protección estructural tras publicación.
- **Criterios:** `CA-03.1` (alta y reglas de modalidad/carga), `CA-03.2` (búsqueda acento-insensible + filtro grupo + `Sin resultados`), `CA-03.3` (video YouTube opcional), `CA-03.4` (congelamiento estructural tras primer uso publicado), `CA-03.5` (desactivación y permisos solo profesor).
- **Demo frontend:** Profesor -> "Catálogo de ejercicios" -> crear ejercicio con URL YouTube -> probar URL inválida (rechazo) -> buscar con/sin tildes -> previsualizar video bajo demanda y cerrar -> editar un ejercicio ya usado en un plan publicado (solo indicaciones y video editables) -> desactivar ejercicio.
- **Frontend:** `frontend/src/components/ProfesorCatalogoEjerciciosSection.tsx`.
- **Endpoints y Controller:** `GET/POST /api/ejercicios`, `GET/PUT /api/ejercicios/:id`, `PATCH /api/ejercicios/:id/desactivar` en `backend/src/presentation/catalogo/ejercicios.controller.ts` (L44–130).
- **Casos de uso:** `CrearEjercicioUseCase`, `ListarCatalogoEjerciciosUseCase`, `ObtenerEjercicioUseCase`, `EditarEjercicioUseCase`, `DesactivarEjercicioUseCase`.
- **Dominio:** Agregado `Ejercicio` (`ejercicio.entity.ts:57`, `editar` L146, `marcarUsadoEnPlanPublicado` L181, `desactivar` L189); VO `ReferenciaVideo` (`referencia-video.vo.ts:24`, `desdeEntradaOpcional` L31); `normalizador-texto.util.ts`.
- **Repositorios y tablas:** `RepositorioEjercicioMysql` (`ejercicios`).
- **Reglas clave:** si `admiteCarga === true` exige `convencionCarga` válida (`TOTAL`, `POR_MANO`, `SELECTOR_MAQUINA`); si `usadoEnPlanPublicado === true`, `Ejercicio.editar()` rechaza cambios en nombre, grupo, modalidad o carga (`CARACTERISTICAS_CONGELADAS`); `ReferenciaVideo` solo admite HTTPS en `youtube.com/watch?v=ID`, `www.youtube.com/watch?v=ID` y `youtu.be/ID` con ID exacto de 11 chars.
- **Pruebas:** `ejercicio.spec.ts` (L9–490), `catalogo-casos-uso.spec.ts`, `identidad-profesores.e2e-spec.ts` (`HU-03`), `App.test.tsx`.
- **Archivos a abrir:** `referencia-video.vo.ts` -> `ejercicio.entity.ts` -> `editar-ejercicio.use-case.ts`.
- **Guión oral:** *"La validación de YouTube no está en el controller ni en React: vive en el Value Object `ReferenciaVideo`, que extrae únicamente el ID de 11 caracteres y descarta parámetros peligrosos."*

---

### HU-04 — Creación y edición de borradores de planes (+ `EXT-01` circuitos/semanas y `EXT-02` calentamiento)
- **Necesidad:** permitir al profesor armar planes en borrador (incompletos o completos) con días, estructuras `E1/E2/E3`, matriz semanal (1–4 semanas), RIR, pausas y calentamiento opcional por día, sin exponerlos aún al alumno.
- **Criterios:** `CA-04.1` (borrador oculto al alumno), `CA-04.2` (días y ocurrencias repetibles con ID propio), `CA-04.3` (prescripciones válidas y rechazos), `CA-04.4` (borrador incompleto sin convertir ausencias a 0), `CA-04.5` (control de `revisionEsperada`), más `EXT-01` y `EXT-02`.
- **Demo frontend:** Profesor -> alumno -> "Planes" -> "+ Nuevo plan en borrador" -> agregar 2 días, bloques `E1`/`E2`, repetir un ejercicio con carga distinta, configurar matriz semanal (vueltas, reps/segundos, RIR, micropausa/macropausa), agregar calentamiento opcional -> guardar incompleto -> recargar -> ver que se conserva todo.
- **Frontend:** `frontend/src/components/ProfesorPlanesAlumnoSection.tsx`.
- **Endpoints y Controller:** `GET/POST /api/alumnos/:alumnoId/planes`, `GET/PUT /api/planes/:planId` en `backend/src/presentation/planes/planes-profesor.controller.ts` (L58–137).
- **Casos de uso:** `CrearBorradorPlanUseCase`, `GuardarBorradorPlanUseCase`, `ListarPlanesAlumnoProfesorUseCase`, `ObtenerPlanProfesorUseCase`.
- **Dominio:** Raíz `PlanEntrenamiento` (`plan-entrenamiento.entity.ts:131`, `crearBorrador` L188, `actualizarBorrador` L644); hijas `DiaPlan`, `OcurrenciaPlan` (`ocurrencia-plan.entity.ts:29`); VOs `ConfiguracionEstructura` (`configuracion-estructura.vo.ts:26`), `PrescripcionSemanaEstructura` (`prescripcion-semana-estructura.vo.ts:22`), `DatosPrescripcionBorrador`, `CargaKg` (`carga-kg.vo.ts:11`).
- **Repositorios y tablas:** `RepositorioPlanMysql` (`planes_entrenamiento`, `dias_plan`, `ocurrencias_plan`, `calentamiento_dia_plan`, `plan_estructuras_config`, `plan_semanas_prescripcion`).
- **Pruebas:** `plan-entrenamiento.spec.ts`, `plan-circuitos.spec.ts`, `planes-casos-uso.spec.ts`, `planes-circuitos.e2e-spec.ts` (L524, L1044, L1322), `App.circuitos-semanas.test.tsx`.
- **Archivos a abrir:** `plan-entrenamiento.entity.ts` -> `configuracion-estructura.vo.ts` -> `guardar-borrador-plan.use-case.ts`.

---

### HU-05 — Publicación atómica y versionado de planes publicados (+ `EXT-05`)
- **Necesidad:** publicar un plan completo y sin solapamientos con snapshots inmutables del catálogo, y permitir adaptaciones posteriores mediante nuevas versiones (`v2+`) conservando historial y fechas.
- **Criterios:** `CA-05.1` (validación completa + snapshot `FichaEjercicio`), `CA-05.2` (vigencia hoy/futuro en Argentina, `fin = inicio + 7*semanas - 1`), `CA-05.3` (no solapamiento + concurrencia), `CA-05.4` (inmutabilidad de cada versión publicada; ampliado por `EXT-05` versionado `v1 -> v2`), `CA-05.5` (atomicidad e idempotencia).
- **Demo frontend:** Publicar plan `v1` (mostrar error primero si falta algún campo o fecha pasada) -> entrar al plan publicado -> pulsar **"Modificar plan"** -> reemplazar un ejercicio -> guardar borrador (mostrar que el alumno sigue viendo `v1`) -> publicar `v2` ingresando motivo breve -> comprobar que `v1` queda como versión anterior y `v2` pasa a vigente (y probar descarte de borrador).
- **Frontend:** `frontend/src/components/ProfesorPlanesAlumnoSection.tsx`.
- **Endpoints y Controller:** `POST /api/planes/:planId/publicar`, `POST /api/planes/:planId/modificar`, `DELETE /api/planes/:planId` en `planes-profesor.controller.ts` (L138–180).
- **Casos de uso:** `PublicarPlanUseCase`, `CrearBorradorActualizacionPlanUseCase`, `DescartarBorradorActualizacionUseCase`.
- **Dominio:** `PlanEntrenamiento.publicar` (L973), `crearBorradorActualizacion` (L269), `marcarReemplazado` (L1344); VOs `VigenciaPlan` (`vigencia-plan.vo.ts:15`, `seSuperponeCon` L84), `FichaEjercicio` (`ficha-ejercicio.vo.ts:25`), `Prescripcion` (`prescripcion.vo.ts:31`).
- **Repositorios y tablas:** `RepositorioPlanMysql` (nota clave: en `guardar()` L120–124, si `plan.estaReemplazado` es `true`, solo actualiza cabecera en `planes_entrenamiento` para no violar `FK RESTRICT` con `ejercicios_en_sesion`), `RepositorioEjercicioMysql` (`usado_en_plan_publicado = 1`).
- **Pruebas:** `plan-entrenamiento.spec.ts`, `planes-casos-uso.spec.ts`, `versionado-planes.spec.ts` (L523, L720), `identidad-profesores.e2e-spec.ts` (`MCA-05.3`/`MCA-05.5`), `planes-circuitos.e2e-spec.ts` (L1547 concurrencia `v2` + `modificar` + `reasignar`), `App.circuitos-semanas.test.tsx`.
- **Archivos a abrir:** `publicar-plan.use-case.ts` -> `plan-entrenamiento.entity.ts` (L269, L973) -> `vigencia-plan.vo.ts` -> `repositorio-plan-mysql.ts` (L117–126).

---

### HU-06 — Consulta del plan e inicio de sesión de entrenamiento (+ `EXT-06` selector y estado de días)
- **Necesidad:** que el alumno consulte su plan publicado por semana, vea qué días realizó/tiene en curso/le faltan, consulte ejercicios y videos bajo demanda, e inicie explícitamente una única sesión a la vez.
- **Criterios:** `CA-06.1` (plan publicado visible para alumno y profesor), `CA-06.2` (consulta día/ejercicio sin crear sesión), `CA-06.3` (video bajo demanda sin autoplay y parada al cerrar), `CA-06.4` (inicio explícito con snapshot y vigencia; rechaza versión reemplazada), `CA-06.5` (única sesión `EN_CURSO` incluso bajo concurrencia, cierre post-vencimiento), más `EXT-06`.
- **Demo frontend:** Ingresar como Alumno -> "Mis planes" -> cambiar Semana 1/2 -> ver tabla "Elegí qué día vas a entrenar" con columna `Estado` (`Sin realizar`, `En curso`, `✓ Realizado`) -> abrir "Ver ejercicios" y video bajo demanda -> iniciar Día 2 -> intentar iniciar Día 1 (bloqueado porque hay sesión abierta) -> retomar Día 2.
- **Frontend:** `frontend/src/components/AlumnoMisPlanesSection.tsx`.
- **Endpoints y Controller:** `GET /api/mis-planes`, `GET /api/mis-planes/:planId` (`mis-planes-alumno.controller.ts`); `POST /api/mis-sesiones/iniciar`, `GET /api/mis-sesiones/en-curso`, `GET /api/mis-sesiones/estado-plan/:planId` (`mis-sesiones-alumno.controller.ts:75–165`).
- **Casos de uso:** `ListarMisPlanesAlumnoUseCase`, `ObtenerMiPlanPublicadoUseCase`, `IniciarEntrenamientoUseCase`, `ObtenerMiSesionEnCursoUseCase`, `ObtenerEstadoDiasPlanAlumnoUseCase`.
- **Dominio:** `SesionEntrenamiento.iniciarDesdeDiaPlan` (`sesion-entrenamiento.entity.ts:99–270`), `EjercicioEnSesion.crearDesdeOcurrenciaPublicada`, `CalentamientoEnSesion.crearDesdeOcurrenciaPublicada`, servicio de dominio `DerivadorEstadoDiasPlan` (`derivador-estado-dias-plan.service.ts:34`).
- **Repositorios y tablas:** `RepositorioPlanMysql`, `RepositorioSesionEntrenamientoMysql` (`sesiones_entrenamiento`, `ejercicios_en_sesion`, `calentamiento_en_sesion`, `series_registradas`).
- **Pruebas:** `sesion-entrenamiento.spec.ts`, `derivador-estado-dias-plan.spec.ts`, `obtener-estado-dias-plan-alumno.spec.ts`, `identidad-profesores.e2e-spec.ts` (`HU-06`), `AlumnoMisPlanesSection.selector-dias.test.tsx`.

---

### HU-07 — Ejecución de sesión, Wellness, valoración final y semáforo (+ `EXT-03`, `EXT-04`)
- **Necesidad:** registrar bienestar previo (Wellness), visualizar los ejercicios una sola vez por ocurrencia agrupados por estructura (con calentamiento separado), valorar cada ocurrencia al finalizar y obtener el semáforo calculado por el backend, o cancelar con motivo.
- **Criterios:** `CA-07.2` (guardar avance, revisión obsoleta, aviso al salir con cambios sin guardar), `CA-07.4` (cancelación con motivo obligatorio, sin semáforo), y adaptación funcional vigente de `CA-07.1`/`CA-07.3`/`CA-07.5` (`EXT-03` Wellness obligatoria + `EXT-04` flujo simplificado sin series/cargas, con `FACIL`/`ADECUADA`/`DIFICIL`/`NO_COMPLETADO` y semáforo calculado en backend).
- **Demo frontend:** Con sesión `EN_CURSO` -> completar las 5 dimensiones de Wellness (ver promedio y alerta) -> intentar finalizar faltando una valoración (ver error útil junto al botón sin perder respuestas) -> valorar 3 ejercicios (`FACIL`, `DIFICIL`, `NO_COMPLETADO`) -> finalizar -> ver semáforo Verde/Amarillo/Rojo con texto explicativo -> volver a elegir día (estado cambia a `✓ Realizado`). En otra sesión, cancelar con motivo válido.
- **Frontend:** `frontend/src/components/AlumnoEntrenamientoSection.tsx`, `frontend/src/components/EncuestaWellnessCard.tsx`.
- **Endpoints y Controller:** `POST /api/mis-sesiones/:sesionId/wellness`, `PUT /api/mis-sesiones/:sesionId`, `POST /api/mis-sesiones/:sesionId/finalizar`, `POST /api/mis-sesiones/:sesionId/cancelar` en `mis-sesiones-alumno.controller.ts` (L121–269).
- **Casos de uso:** `RegistrarEncuestaWellnessUseCase`, `GuardarAvanceSesionUseCase`, `FinalizarSesionUseCase`, `CancelarSesionUseCase`.
- **Dominio:** `SesionEntrenamiento` (`registrarWellness` L684, `finalizar` L385, `cancelar` L431, `obtenerFaltantesParaFinalizar` L464), VOs `EncuestaWellness` (`encuesta-wellness.vo.ts:86`), `PuntajeWellnessItem`, `ResultadoSemaforo` (`resultado-semaforo.vo.ts:18`), `Motivo` (`motivo.vo.ts:8`), servicio de dominio `ClasificadorEjecucion` (`clasificador-ejecucion.service.ts:19–120`).
- **Pruebas:** `encuesta-wellness.spec.ts`, `sesion-entrenamiento.spec.ts` (L303, L330, L504, L796), `registrar-encuesta-wellness.spec.ts`, `sesiones-casos-uso.spec.ts`, `identidad-profesores.e2e-spec.ts`, `planes-circuitos.e2e-spec.ts` (L1547 concurrencia Wellness vs cancelar), `AlumnoEntrenamientoSection.flujo.test.tsx`, `App.wellness.test.tsx`.

---

### HU-08 — Registro y gestión del peso corporal del alumno
- **Necesidad:** permitir al alumno llevar su propio registro de peso corporal (máximo uno por fecha calendario, sin fechas futuras) y al profesor consultarlo en modo solo lectura.
- **Criterios:** `CA-08.1` (alta positiva <=2 decimales, fecha <= hoy, sin exigir plan), `CA-08.2` (rechazos sin redondear), `CA-08.3` (unicidad por alumno+fecha incluso concurrente), `CA-08.4` (edición y eliminación con confirmación), `CA-08.5` (profesor solo lectura; admin y otros bloqueados).
- **Demo frontend:** Alumno -> "Peso corporal" -> intentar peso `0` o fecha futura (rechazo) -> registrar `74.50 kg` hoy -> intentar otro hoy (rechazo/ofrece editar) -> editar -> eliminar con confirmación. Luego profesor consulta el mismo registro sin botones de edición.
- **Frontend:** `frontend/src/components/AlumnoPesoCorporalSection.tsx`, `frontend/src/components/ProfesorSeguimientoAlumnoSection.tsx`.
- **Endpoints y Controller:** `POST/GET /api/mis-mediciones`, `PUT/DELETE /api/mis-mediciones/:id` (`mis-mediciones-alumno.controller.ts:34–95`); `GET /api/profesores/mis-alumnos/:alumnoId/mediciones` (`mediciones-alumno-profesor.controller.ts:13–30`).
- **Casos de uso:** `RegistrarMedicionCorporalUseCase`, `EditarMedicionCorporalUseCase`, `EliminarMedicionCorporalUseCase`, `ListarMisMedicionesAlumnoUseCase`, `ListarMedicionesAlumnoProfesorUseCase`.
- **Dominio:** Agregado `MedicionCorporal` (`medicion-corporal.entity.ts:40`), VO `PesoCorporalKg` (`peso-corporal-kg.vo.ts:15`).
- **Repositorios y tablas:** `RepositorioMedicionMysql` (`mediciones_corporales`, índice único `(alumno_id, fecha)`).
- **Pruebas:** `medicion-corporal.spec.ts`, `mediciones-y-evolucion-casos-uso.spec.ts`, `identidad-profesores.e2e-spec.ts` (`HU-08`), `App.mediciones-evolucion.test.tsx`.

---

### HU-09 — Historial, seguimiento del profesor y evolución (+ `EXT-07`)
- **Necesidad:** consultar historial paginado de sesiones, detalle completo (Wellness + semáforos + calentamiento), tablero de seguimiento del profesor por plan/versión/semana, evolución de peso corporal y evolución descriptiva de cargas.
- **Criterios:** `CA-09.1` (historial reciente primero, 20 por página, permisos), `CA-09.2` (peso ascendente por período), `CA-09.3..09.5` (evolución de cargas con `NO_APLICA`, `SIN_REGISTROS`, `UN_PUNTO`, `HISTORIAL`), más `EXT-07` seguimiento del profesor.
- **Aclaración honesta obligatoria en defensa:** `CalculadorEvolucionCargas` funciona y está probado contra MySQL, pero lee `serie.estado === REALIZADA && serie.cargaUtilizada !== null`; por lo tanto **solo muestra puntos de sesiones históricas con series registradas**, mientras que las sesiones nuevas del flujo simplificado (sin carga por serie) devuelven `SIN_REGISTROS`.
- **Demo frontend:** Profesor -> "Mis alumnos" -> **"Ver seguimiento"** -> ver progreso `X de Y días realizados` por plan/versión/semana -> filtrar por día -> abrir "Ver encuestas y resultados" -> ver Wellness + ocurrencias `DIFICIL`/`NO_COMPLETADO` destacadas + calentamiento separado -> volver conservando filtros. Mostrar también evolución de peso y evolución de cargas explicando la distinción histórico vs flujo simplificado.
- **Frontend:** `frontend/src/components/ProfesorSesionesAlumnoSection.tsx`, `frontend/src/components/ProfesorSeguimientoAlumnoSection.tsx`, `frontend/src/components/AlumnoEvolucionCargasSection.tsx`.
- **Endpoints y Controllers:** `GET /api/alumnos/:alumnoId/sesiones`, `GET /api/alumnos/:alumnoId/seguimiento`, `GET /api/sesiones/:sesionId` (`sesiones-profesor.controller.ts`); `GET /api/mi-evolucion/cargas`, `GET /api/mi-evolucion/ejercicios` (`mi-evolucion-alumno.controller.ts`); `GET /api/profesores/mis-alumnos/:alumnoId/evolucion/*` (`evolucion-alumno-profesor.controller.ts`).
- **Casos de uso:** `ListarMisSesionesAlumnoUseCase`, `ListarSesionesAlumnoProfesorUseCase`, `ObtenerMiSesionAlumnoUseCase`, `ObtenerSesionProfesorUseCase`, `ObtenerSeguimientoPlanProfesorUseCase`, `ConsultarEvolucionCargasAlumnoUseCase`, `ConsultarEvolucionCargasAlumnoProfesorUseCase`, `ListarEjerciciosEvolucionUseCase`.
- **Dominio:** Servicios de dominio `DerivadorEstadoDiasPlan` (`derivador-estado-dias-plan.service.ts:34`) y `CalculadorEvolucionCargas` (`calculador-evolucion-cargas.service.ts:69`).
- **Pruebas:** `calculador-evolucion-cargas.spec.ts`, `obtener-seguimiento-plan-profesor.spec.ts`, `identidad-profesores.e2e-spec.ts` (`HU-09`), `ProfesorSesionesAlumnoSection.seguimiento.test.tsx`, `App.mediciones-evolucion.test.tsx`.

---

### HU-12 — Administración de profesores (exclusivo Administrador)
- **Necesidad:** que el administrador cree, edite, liste y desactive/reactive cuentas de profesores, impidiendo dejar alumnos huérfanos con un responsable inactivo.
- **Criterios:** `CA-12.1` (alta profesor), `CA-12.2` (listado/edición sin hashes), `CA-12.3` (desactivar sin alumnos bloquea credenciales previas y conserva autorías), `CA-12.4` (rechaza desactivar si tiene alumnos activos o inactivos), `CA-12.5` (solo admin; admin inicial protegido y sin acceso deportivo).
- **Demo frontend:** Admin -> "Profesores" -> crear profesor -> intentar desactivar un profesor que tiene alumnos (rechazo `409 DESACTIVACION_PROFESOR_CON_ALUMNOS`) -> tras reasignar sus alumnos en HU-13, desactivarlo y comprobar que no puede ingresar.
- **Frontend:** `frontend/src/components/AdminProfesoresSection.tsx`.
- **Endpoints y Controller:** `GET/POST /api/profesores`, `PUT /api/profesores/:id`, `PATCH /api/profesores/:id/estado` en `backend/src/presentation/identidad/profesores.controller.ts` (L44–105).
- **Casos de uso:** `CrearProfesorUseCase`, `ListarProfesoresUseCase`, `EditarProfesorUseCase`, `CambiarEstadoProfesorUseCase`.
- **Dominio:** `Cuenta` (`cuenta.entity.ts:104, 187, 200`), puerto `VerificadorAsignacionesProfesor`.
- **Pruebas:** `cuenta.spec.ts`, `identidad-casos-uso.spec.ts`, `identidad-profesores.e2e-spec.ts` (`MCA-12.3`/`MCA-12.4`), `App.test.tsx`.

---

### HU-13 — Reasignación de alumnos entre profesores (exclusivo Administrador)
- **Necesidad:** transferir un alumno de un profesor a otro profesor activo de manera atómica, registrando auditoría y traspasando permisos inmediatamente sin alterar autorías ni historial.
- **Criterios:** `CA-13.1` (listado administrativo sin datos deportivos), `CA-13.2` (confirmación y validaciones de destino), `CA-13.3` (conserva historial/autores, traspasa permisos, alumno continúa sesión abierta), `CA-13.4` (transacción atómica + concurrencia), `CA-13.5` (solo administrador).
- **Demo frontend:** Admin -> "Reasignación de alumnos" -> elegir alumno -> transferir de Profesor A a Profesor B -> confirmar -> ver registro en historial de reasignaciones -> comprobar que Profesor A recibe `403`/deja de verlo y Profesor B accede a sus planes y sesiones (conservando autoría original de Profesor A).
- **Frontend:** `frontend/src/components/AdminAlumnosReasignacionSection.tsx`.
- **Endpoints y Controller:** `GET /api/administracion/alumnos`, `GET /api/administracion/alumnos/reasignaciones`, `POST /api/administracion/alumnos/:id/reasignaciones` en `backend/src/presentation/alumnos/alumnos-administracion.controller.ts` (L31–76).
- **Casos de uso:** `ListarAlumnosAdministracionUseCase`, `ListarHistorialReasignacionesUseCase`, `ReasignarAlumnoUseCase`.
- **Dominio:** `Alumno.reasignar` (`alumno.entity.ts:90`), `RegistroReasignacion` (`registro-reasignacion.entity.ts:18`).
- **Repositorios y tablas:** `RepositorioAlumnoMysql` (`alumnos`, `registros_reasignacion`), `UnidadDeTrabajoMysql` (jerarquía `alumno -> cuentas`).
- **Pruebas:** `alumno.spec.ts`, `identidad-casos-uso.spec.ts`, `identidad-profesores.e2e-spec.ts` (`MCA-13.1..13.5`, rollback SQL simulado), `planes-circuitos.e2e-spec.ts` (concurrencia publicación vs reasignación), `App.test.tsx`.

---

## 3. Profundización en Funcionalidades Clave

### 3.1. Diferencia exacta: `Ejercicio` vs `OcurrenciaPlan` vs `FichaEjercicio` vs `EjercicioEnSesion` (y `CalentamientoEnSesion`)
Esta es una de las preguntas estrella en una defensa DDD:
1. **`Ejercicio`** (`backend/src/domain/catalogo/ejercicio.entity.ts:57`): **raíz de agregado del catálogo compartido**. Tiene identidad propia, puede editarse (con características congeladas tras `usadoEnPlanPublicado = true`) y desactivarse.
2. **`OcurrenciaPlan`** (`backend/src/domain/planes/ocurrencia-plan.entity.ts:29`): **entidad hija dentro de `DiaPlan` / `PlanEntrenamiento`**. Representa una aparición concreta de un `ejercicioId` en un día, sección (`PRINCIPAL` o `CALENTAMIENTO`) y bloque (`E1`/`E2`/`E3`). Permite repetir el mismo `Ejercicio` dos veces en el mismo día con IDs, órdenes y cargas objetivo independientes.
3. **`FichaEjercicio`** (`backend/src/domain/planes/ficha-ejercicio.vo.ts:25`): **Value Object inmutable (snapshot)** que se copia desde `Ejercicio` al momento de **publicar** el plan (`FichaEjercicio.desdeEjercicio(ejercicio)` L44). Congela nombre, grupo muscular, modalidad, admisión/convención de carga, indicaciones y `ReferenciaVideo` para que ediciones futuras del catálogo nunca alteren un plan ya publicado.
4. **`EjercicioEnSesion`** (`backend/src/domain/sesiones/ejercicio-en-sesion.entity.ts:37`): **entidad hija dentro de `SesionEntrenamiento`**. Se crea al **iniciar** un entrenamiento (`crearDesdeOcurrenciaPublicada` L66) copiando el snapshot de `FichaEjercicio`, la prescripción efectiva de esa semana/bloque (vueltas, reps/segundos, RIR, micropausa/macropausa, carga objetivo) y guardando la valoración final (`percepcion`) y las `SerieRegistrada` (compatibilidad histórica).
5. **`CalentamientoEnSesion`** (`backend/src/domain/sesiones/calentamiento-en-sesion.entity.ts:23`): entidad hermana de solo consulta para ejercicios de calentamiento copiados al iniciar la sesión, separada de `EjercicioEnSesion` para no exigir valoración ni calcular semáforo.

### 3.2. Validación de videos (`ReferenciaVideo`)
En `backend/src/domain/catalogo/referencia-video.vo.ts` (`desdeEntradaOpcional` L31–200):
- Si la entrada es `null`, `undefined` o vacía -> devuelve `null` (video opcional).
- Exige `https:`, rechaza credenciales (`user:pass@`), puertos no estándar, HTML/scripts y hosts ajenos.
- Admite exactamente `https://youtube.com/watch?v=ID`, `https://www.youtube.com/watch?v=ID` (sin parámetro `v` repetido) y `https://youtu.be/ID`.
- Valida que `ID` tenga exactamente 11 caracteres `[A-Za-z0-9_-]{11}`, descarta parámetros auxiliares y persiste **únicamente el `videoId` de 11 caracteres**. El reproductor embebido se monta bajo demanda en frontend sin autoplay (`CA-06.3`).

### 3.3. `PlanEntrenamiento` como raíz de agregado, circuitos, RIR, publicación y versionado
- **Raíz de agregado:** `PlanEntrenamiento` (`plan-entrenamiento.entity.ts:131`) protege todas las invariantes de sus hijos (`DiaPlan`, `OcurrenciaPlan`, `ConfiguracionEstructura`): nadie modifica un día u ocurrencia sin pasar por `PlanEntrenamiento` y su guarda `asegurarEnBorrador()`.
- **Configuración compartida por estructura (`E1`/`E2`/`E3`):** `ConfiguracionEstructura` (`configuracion-estructura.vo.ts:26`) define micropausa, macropausa y `PrescripcionSemanaEstructura` (vueltas, reps, segundos, RIR) por semana (1–4) a nivel de plan; cada `OcurrenciaPlan` guarda el ejercicio específico del día y su carga objetivo. En bloques mixtos (repeticiones + tiempo), `PrescripcionSemanaEstructura.validarParaPublicar()` (L121) permite RIR solo si el bloque tiene al menos un ejercicio por repeticiones y aplica visualmente solo a ellos.
- **Publicación (`PublicarPlanUseCase` L40–196):** dentro de una transacción `READ COMMITTED`, adquiere bloqueos en jerarquía global (`alumno -> cuentas -> planes ordenados -> ejercicios ordenados`), ejecuta `plan.publicar(...)`, marca `usadoEnPlanPublicado = true` en los ejercicios y persiste todo atómicamente.
- **Versionado (`v1 -> v2`):** `PlanEntrenamiento.crearBorradorActualizacion()` (L269–434) copia íntegramente días, ocurrencias, calentamiento y matriz semanal desde una versión publicada vigente o futura (nunca vencida ni reemplazada), incrementando `versionNumero` y conservando `seriePlanId`, `alumnoId`, `fechaInicio` y `semanas`. Al publicar `v2`, `planBase.marcarReemplazado()` (L1344) marca `v1` como reemplazada, `RepositorioPlanMysql.guardar()` (L120–124) solo actualiza la cabecera de `v1` preservando sus filas hijas referenciadas por sesiones históricas, y `PublicarPlanUseCase` (L163–177) devuelve un `avisoSesionEnCurso` si el alumno tenía una sesión abierta en `v1`.

### 3.4. Encuesta Wellness y sus fórmulas exactas
En `backend/src/domain/sesiones/encuesta-wellness.vo.ts` (L13–205) y `puntaje-wellness-item.vo.ts` (L3–30):
- **Escala (McLean et al., 2010):** 5 dimensiones (`fatiga`, `calidadSueno`, `dolorMuscular`, `nivelEstres`, `estadoAnimico`), cada una validada como entero `1..5` por el VO `PuntajeWellnessItem`.
- **Fórmulas exactas:**
  - `puntajeTotal` (`calcularPuntajeTotal()`, L156–164): suma de los 5 ítems (rango `5` a `25`).
  - `promedio` (`calcularPromedio()`, L166–169): `Number((puntajeTotal / 5).toFixed(2))` (rango `1.00` a `5.00`).
  - `nivelAlerta` (`determinarNivelAlerta()`, L171–180):
    - `promedio >= 4.0` -> **`VERDE`**
    - `promedio >= 2.6` (y `< 4.0`) -> **`AMARILLO`**
    - `promedio < 2.6` -> **`ROJO`**
- **Concurrencia:** `RegistrarEncuestaWellnessUseCase` adquiere locks `alumno -> cuentas -> sesión`, inyecta `relojSistema.ahora()` y `SesionEntrenamiento.registrarWellness()` verifica `revisionEsperada` e incrementa `_revision`.

### 3.5. Clasificación del semáforo (`ClasificadorEjecucion`)
En `backend/src/domain/sesiones/clasificador-ejecucion.service.ts` (L19–120):
- Si sesión `EN_CURSO` -> `Pendiente` (`color: null`); si `CANCELADA` -> `Cancelada` (`color: null`).
- **Modo 1 — Autovaloración vigente (flujo simplificado actual):** el alumno responde la valoración final y el backend determina el color:
  - `FACIL` o `ADECUADA` -> **`VERDE`**
  - `DIFICIL` -> **`AMARILLO`**
  - `NO_COMPLETADO` -> **`ROJO`**
- **Modo 2 — Histórico detallado por serie** (`!ejercicio.tieneSeriesPendientes() && percepcion !== NO_COMPLETADO`): preserva sesiones previas aplicando prioridad del rojo (serie omitida, `!cumplioObjetivo` o `cargaUtilizada < cargaPrescrita`), luego `DIFICIL` -> Amarillo, resto -> Verde.

### 3.6. Estado derivado de días, seguimiento del profesor, peso y cargas
- **Estado derivado (`DerivadorEstadoDiasPlan`, `backend/src/domain/sesiones/derivador-estado-dias-plan.service.ts:34–74`):** no existe ningún booleano manual en el plan. Se calcula en vivo a partir de las sesiones persistidas filtradas por la tupla exacta `(alumnoId, planId [versión exacta], diaPlanId, semana)`:
  - Si hay sesión `EN_CURSO` -> `EN_CURSO` (prioritario aunque haya finalizadas previas, conservando `cantidadFinalizadas`).
  - Si no hay `EN_CURSO` y `cantidadFinalizadas > 0` -> `REALIZADO` (independientemente del color del semáforo).
  - En otro caso (incluyendo días con solo sesiones `CANCELADA`) -> `SIN_REALIZAR`.
  - `diasRealizados` cuenta **días distintos** con `cantidadFinalizadas > 0` (repetir Día 1 nunca produce `5 de 4`).
- **Peso corporal (`MedicionCorporal` / `PesoCorporalKg`):** 1 registro por `(alumnoId, fecha)`, peso `> 0`, finito, <= 2 decimales sin redondeo implícito, fecha `<= hoy` en Argentina.
- **Evolución de cargas (`CalculadorEvolucionCargas`, `calculador-evolucion-cargas.service.ts:69–185`):** calcula el máximo de `cargaUtilizada` en series `REALIZADA` de sesiones `FINALIZADA` por ejercicio. **Limitación real:** al eliminarse el ingreso de series/cargas en la UI simplificada, solo grafica sesiones históricas con series registradas; sesiones nuevas devuelven `SIN_REGISTROS`.

### 3.7. Permisos, autorización y reasignación
- **Capa 1 (Guard HTTP):** `SesionAutenticadaGuard` (`sesion-autenticada.guard.ts:36–83`) valida cookie `HttpOnly` contra `sesiones_autenticacion`, comprueba que la cuenta siga `ACTIVA`, valida `X-CSRF-Token` con `timingSafeEqual` en métodos mutantes y valida `@RolesPermitidos(...)`.
- **Capa 2 (Casos de uso en transacción):** revalidan pertenencia real (`alumno.profesorResponsableId === cuentaProfesor.id` o `sesion.alumnoId === alumno.id`) **después de adquirir los bloqueos `FOR UPDATE`**, evitando ventanas de carrera durante una reasignación concurrente (`ReasignarAlumnoUseCase`).


---

## 4. Defensa de DDD (Análisis Honesto y Crítico)

### 4.1. Mapa de ubicación de reglas de negocio críticas

| Regla de negocio | Ubicación exacta (archivo, clase, método, líneas) |
| :--- | :--- |
| Normalización y validación de correo | `backend/src/domain/identidad/correo-electronico.vo.ts` (`CorreoElectronico.crear`, L20) |
| Protección de administrador inicial | `backend/src/domain/identidad/cuenta.entity.ts` (`Cuenta.desactivar`, L187) |
| Responsable actual y reasignación de alumno | `backend/src/domain/alumnos/alumno.entity.ts` (`esResponsableActual` L81, `reasignar` L90) |
| Validación estricta de YouTube (11 chars, HTTPS) | `backend/src/domain/catalogo/referencia-video.vo.ts` (`desdeEntradaOpcional`, L31–200) |
| Congelamiento estructural de ejercicio publicado | `backend/src/domain/catalogo/ejercicio.entity.ts` (`Ejercicio.editar`, L146–179) |
| Vigencia, fecha fin y no solapamiento de planes | `backend/src/domain/planes/vigencia-plan.vo.ts` (`crearParaPublicacion` L26, `seSuperponeCon` L84) |
| Inmutabilidad, publicación y clonado de versión `v2+` | `backend/src/domain/planes/plan-entrenamiento.entity.ts` (`crearBorradorActualizacion` L269, `publicar` L973, `marcarReemplazado` L1344) |
| RIR permitido en bloques mixtos, prohibido en solo-tiempo | `backend/src/domain/planes/prescripcion-semana-estructura.vo.ts` (`validarParaPublicar`, L121) |
| Snapshot de sesión, rechazo de versión reemplazada y Wellness/valoración obligatorias | `backend/src/domain/sesiones/sesion-entrenamiento.entity.ts` (`iniciarDesdeDiaPlan` L99, `obtenerFaltantesParaFinalizar` L464, `registrarWellness` L684) |
| Fórmulas de Wellness (total, promedio, nivel de alerta) | `backend/src/domain/sesiones/encuesta-wellness.vo.ts` (`calcularPuntajeTotal` L156, `calcularPromedio` L166, `determinarNivelAlerta` L171) |
| Semáforo dual (histórico por serie + autovaloración vigente) | `backend/src/domain/sesiones/clasificador-ejecucion.service.ts` (`ClasificadorEjecucion.clasificar`, L27–120) |
| Estado derivado de días (`SIN_REALIZAR`/`EN_CURSO`/`REALIZADO`) y conteo de días distintos | `backend/src/domain/sesiones/derivador-estado-dias-plan.service.ts` (`DerivadorEstadoDiasPlan.derivar`, L34–74) |
| Máximo histórico de cargas por sesión | `backend/src/domain/sesiones/calculador-evolucion-cargas.service.ts` (`CalculadorEvolucionCargas.calcular`, L70–184) |
| Peso corporal positivo, <=2 decimales, fecha no futura | `backend/src/domain/mediciones/peso-corporal-kg.vo.ts` (`crear`, L24) y `medicion-corporal.entity.ts` (`crear`, L64) |

### 4.2. ¿Por qué cada concepto se modeló como Entidad, Agregado, VO o Servicio de Dominio?
- **Raíz de Agregado (`PlanEntrenamiento`, `SesionEntrenamiento`, `Ejercicio`, `Alumno`, `Cuenta`, `MedicionCorporal`):** son fronteras de consistencia transaccional con ciclo de vida e identidad propios. `DiaPlan` y `OcurrenciaPlan` **no** tienen repositorio propio porque sus invariantes (máximo 5 días, orden contiguo, inmutabilidad tras publicar) dependen de `PlanEntrenamiento`.
- **Value Objects (`VigenciaPlan`, `ReferenciaVideo`, `CargaKg`, `PesoCorporalKg`, `FichaEjercicio`, `EncuestaWellness`, `ResultadoSemaforo`, `Motivo`):** no tienen identidad propia, son inmutables, se comparan por valor y encapsulan su propia validación para impedir estados inválidos en memoria ("make illegal states unrepresentable").
- **Servicios de Dominio (`ClasificadorEjecucion`, `CalculadorEvolucionCargas`, `DerivadorEstadoDiasPlan`):** encapsulan reglas puras de negocio que operan sobre estructuras o colecciones sin pertenecer naturalmente a una única entidad (por ejemplo, cruzar `PlanEntrenamiento.dias` con una colección de `VistaResumenSesion` en `DerivadorEstadoDiasPlan`, o agregar múltiples sesiones en `CalculadorEvolucionCargas`).

### 4.3. Comandos vs. Consultas — ¿Implementamos CQRS?
- **Respuesta honesta y precisa: NO implementamos CQRS.**
- **Qué sí implementamos:** una separación pragmática entre **casos de uso de escritura (comandos)** que abren `UnidadDeTrabajoMysql`, adquieren bloqueos `FOR UPDATE`, mutan agregados y persisten cambios, y **casos de uso de lectura (consultas)** que inyectan repositorios directamente y devuelven proyecciones tipadas (`VistaDetallePlan`, `VistaDetalleSesion`, `VistaResumenSesion`, `ResultadoSeguimientoPlanProfesor`).
- **Por qué NO es CQRS:** no hay modelos de almacenamiento separados (read-store vs write-store), no hay bus de comandos/consultas, no hay eventos de sincronización eventual ni Query Services desacoplados con base propia. Esta decisión es deliberada para un monolito modular de 5 personas (documentada en `DOC-03-DOM §12`, Tabla 14: *"Modelos de lectura simples: sin bases separadas ni sincronización eventual"*).

### 4.4. Debilidades reales y deuda técnica a reconocer con honestidad
Si el profesor pide autocrítica técnica, mencionar estos **6 puntos reales** demuestra dominio total del código:
1. **Preview de umbral Wellness duplicado en frontend:** `frontend/src/components/EncuestaWellnessCard.tsx:61` calcula `promedio >= 4.0 -> VERDE` para la vista previa antes de enviar (aunque el backend `EncuestaWellness.determinarNivelAlerta()` sigue siendo la única fuente autoritativa al persistir).
2. **Módulo DI centralizado (`IdentidadModule`):** `backend/src/presentation/identidad/identidad.module.ts` registra los 6 subdominios en un único módulo NestJS; conviene dividirlo por contexto en el futuro.
3. **Ubicación de `UnidadDeTrabajoMysql`:** vive en `backend/src/infrastructure/alumnos/persistencia/unidad-de-trabajo-mysql.ts` (y su interfaz en `application/identidad/contratos/`) pese a coordinar los 7 repositorios de todo el sistema; debería residir en un módulo `shared/` o `database/`.
4. **Tamaño de `PlanEntrenamiento`:** 1586 líneas en un solo archivo (concentra borrador, `INDIVIDUAL`, `CIRCUITO_SEMANAL`, calentamiento y versionado); se podrían extraer colaboradores internos dentro de `domain/planes/`.
5. **Timestamp compartido en 2 migraciones (`1730470000000`):** `AgregarCalentamientoPorDia` y `AgregarPercepcionNoCompletado` comparten timestamp (ya aplicadas en `gym_db` y `gym_test_db` en orden inverso, sin fallo funcional porque tocan objetos disjuntos; no se renombran para no romper bases persistentes).
6. **Desconexión de `HU-09` evolución de cargas con el flujo simplificado:** `CalculadorEvolucionCargas` solo recibe puntos de sesiones históricas con carga por serie; sesiones nuevas no registran carga por decisión del flujo simplificado.

---

## 5. Guía de Pruebas Automatizadas y Ejemplos para Mostrar en Vivo

### 5.1. Panorama real: pruebas existentes vs. realmente ejecutadas y aprobadas

| Nivel | Cantidad de archivos en el repo | Última ejecución real registrada | Estado y advertencia honesta |
| :--- | :--- | :--- | :--- |
| **Backend — Unitarios + Aplicación + Infra + Health** | **21 archivos `*.spec.ts`** (9 dominio, 8 aplicación, 1 infra `scrypt`, 1 presentación `health`, etc.) | **2026-12-02** (`d0b3830` + correcciones sin commit): **21/21 suites, 212/212 tests aprobados** (`tsc`, `eslint`, `nest build` = salida `0`). | Sin cambios posteriores en `backend/`. |
| **Backend — E2E HTTP + MySQL real (`gym_test_db`)** | **3 archivos `*.e2e-spec.ts`** (`health`, `identidad-profesores`, `planes-circuitos`) | **2026-12-02** contra `gym_test_db` (puerto `3307`): **3/3 suites, 15/15 tests aprobados** (`identidad-profesores` 10/10, `planes-circuitos` 4/4, `health` 1/1). | Exclusivamente sobre `gym_test_db` (con guarda de seguridad en `test-db.helper.ts:53` que impide tocar `gym_db`). |
| **Frontend — Vitest + React Testing Library** | **7 archivos `*.test.tsx`** | **2026-12-02** (previo al commit `c1b88ed`): **7/7 archivos, 30/30 tests aprobados** (`tsc`, `eslint`, `vite build` = salida `0`). | **ADVERTENCIA IMPORTANTE:** `HEAD` actual es `c1b88ed` (que actualizó 16 archivos de frontend). **Re-ejecutar `frontend` tests + `typecheck` + `lint` + `build` antes de la defensa** para confirmar los 30/30 sobre el estado actual. |
| **Pruebas manuales / externas** | 0 automatizadas (sin Playwright ni script de carga) | Pendientes: 360 px visual real, reproducción YouTube real, instalación limpia, respaldo/restauración y benchmark `p95`. | No presentar como automatizadas ni ejecutadas. |

### 5.2. 7 Ejemplos Concretos Recomendados para Ejecutar en Vivo

> **Nota Windows PowerShell:** ejecutar desde la raíz del repositorio (`proyecto-3`) usando los binarios locales de `node_modules/.bin` o `pnpm --filter`.

#### Ejemplo 1 — Dominio puro: congelamiento de `Ejercicio` y validación `ReferenciaVideo` (`HU-03`)
- **Archivo y líneas:** `backend/src/domain/catalogo/ejercicio.spec.ts` (L9–115 `ReferenciaVideo`; L350–456 congelamiento post-publicación).
- **Regla verificada:** `CA-03.3` / `CA-03.4` (`MR-05`, `MR-06`): solo URLs YouTube válidas de 11 chars; tras `marcarUsadoEnPlanPublicado()`, cambiar modalidad/carga/nombre lanza `CARACTERISTICAS_CONGELADAS`.
- **AAA:** crea `Ejercicio`, llama `marcarUsadoEnPlanPublicado()`, intenta `editar({ modalidad: TIEMPO })` -> espera `ErrorDominioCatalogo` y estado intacto; luego edita solo `indicaciones` y `videoUrl` -> éxito.
- **Mocks:** **ninguno** (prueba 100% pura de dominio, sin NestJS ni MySQL).
- **Comando exacto:**
  ```powershell
  pnpm --filter backend exec jest src/domain/catalogo/ejercicio.spec.ts
  ```
- **Qué explicar al profesor:** *"Esta prueba corre en milisegundos sin base de datos ni HTTP porque las reglas viven dentro del agregado `Ejercicio` y del VO `ReferenciaVideo`."*

#### Ejemplo 2 — Dominio puro: `DerivadorEstadoDiasPlan` (`EXT-06` / `EXT-07`, `DDD-01`)
- **Archivo y líneas:** `backend/src/domain/sesiones/derivador-estado-dias-plan.spec.ts` (L37–95).
- **Regla verificada:** deriva `SIN_REALIZAR`, `REALIZADO`, prioridad de `EN_CURSO` conservando `cantidadFinalizadas`, ignora `CANCELADA`, y cuenta días distintos en `diasRealizados`.
- **AAA:** 3 `DiaPlan` + 5 `VistaResumenSesion` (Día 1 con 2 finalizadas + 1 en curso; Día 2 solo cancelada; Día 3 finalizada con rojos) -> `diasRealizados: 2`, Día 1 `EN_CURSO` con `cantidadFinalizadas: 2`, Día 2 `SIN_REALIZAR`, Día 3 `REALIZADO`.
- **Mocks:** **ninguno** (función pura sobre objetos de dominio).
- **Comando exacto:**
  ```powershell
  pnpm --filter backend exec jest src/domain/sesiones/derivador-estado-dias-plan.spec.ts
  ```
- **Qué explicar:** *"Alumno y profesor consumen exactamente este mismo servicio de dominio, garantizando que ambos vean el mismo progreso sin duplicar lógica ni agregar columnas booleanas al plan."*

#### Ejemplo 3 — Dominio puro: tabla de `ClasificadorEjecucion` y `EncuestaWellness` (`HU-07`)
- **Archivo y líneas:** `backend/src/domain/sesiones/sesion-entrenamiento.spec.ts` (L303–383 flujo simplificado + L504–795 tabla parametrizada del semáforo) y `backend/src/domain/sesiones/encuesta-wellness.spec.ts`.
- **Regla verificada:** Wellness obligatoria + valoración final (`FACIL`/`ADECUADA` -> Verde, `DIFICIL` -> Amarillo, `NO_COMPLETADO` -> Rojo) + preservación del modo histórico por serie.
- **Mocks:** **ninguno**.
- **Comando exacto:**
  ```powershell
  pnpm --filter backend exec jest src/domain/sesiones/encuesta-wellness.spec.ts src/domain/sesiones/sesion-entrenamiento.spec.ts
  ```
- **Qué explicar:** *"Mostramos que el semáforo es determinista en el dominio y que soporta tanto sesiones históricas con series como sesiones nuevas simplificadas sin romper datos viejos."*

#### Ejemplo 4 — Aplicación con mocks: `RegistrarEncuestaWellnessUseCase` (`DDD-02`)
- **Archivo y líneas:** `backend/src/application/sesiones/casos-uso/registrar-encuesta-wellness.spec.ts` (L124–192).
- **Regla verificada:** orden global de bloqueos (`alumno -> cuentas -> sesión`), reloj inyectado (sin `new Date()`), incremento de `revision` (`1 -> 2`), rechazo `CONFLICTO_REVISION_SESION` ante revisión obsoleta y `SESION_CERRADA_INMUTABLE` en sesión cerrada.
- **Mocks utilizados y su finalidad:** `uow` mock que registra en un array `bloqueos[]` el orden exacto de llamadas a `bloquearAlumno`/`bloquearCuentasEnOrden`/`bloquearSesionEntrenamiento`, más un reloj fijo `{ ahora: () => instanteFijo }` para probar determinismo temporal.
- **Comando exacto:**
  ```powershell
  pnpm --filter backend exec jest src/application/sesiones/casos-uso/registrar-encuesta-wellness.spec.ts
  ```
- **Qué explicar:** *"Acá probamos la orquestación del caso de uso y la secuencia de bloqueos usando dobles de prueba; luego la atomicidad real la probamos en E2E con MySQL."*

#### Ejemplo 5 — Aplicación con repositorios en memoria: Versionado de planes (`HU-05` / `EXT-05`)
- **Archivo y líneas:** `backend/src/application/planes/casos-uso/versionado-planes.spec.ts` (L523–780).
- **Regla verificada:** crear borrador de actualización no altera lo que ve el alumno; publicar `v2` con motivo conserva `v1`, fechas y sesiones históricas; bloquea iniciar sesiones sobre `v1` reemplazada; rechaza profesor ajeno, versión base obsoleta y planes vencidos.
- **Mocks utilizados:** repositorios en memoria (`RepositorioPlanEnMemoria`, etc.) que implementan las interfaces de dominio (LSP).
- **Comando exacto:**
  ```powershell
  pnpm --filter backend exec jest src/application/planes/casos-uso/versionado-planes.spec.ts
  ```

#### Ejemplo 6 — Frontend (Vitest + RTL): flujo simplificado de entrenamiento (`HU-07` / `EXT-04`)
- **Archivo y líneas:** `frontend/src/AlumnoEntrenamientoSection.flujo.test.tsx` (L147–360).
- **Regla verificada:** un día con 6 ocurrencias (2 del mismo `ejercicioId`) y 3 vueltas renderiza exactamente 6 tarjetas (no 18), sin controles de series ni carga; ante error al finalizar muestra el mensaje junto al botón y conserva las respuestas locales.
- **Mocks utilizados:** `vi.spyOn(apiIdentidad, ...)` para aislar la UI de la red HTTP y simular respuestas/errores del backend.
- **Comando exacto:**
  ```powershell
  pnpm --filter frontend exec vitest run src/AlumnoEntrenamientoSection.flujo.test.tsx
  ```

#### Ejemplo 7 — E2E HTTP + MySQL real (`gym_test_db`): concurrencia `DDD-02` y `DDD-03`
- **Archivo y líneas:** `backend/test/planes-circuitos.e2e-spec.ts` (L1547–1790).
- **Regla verificada:** sobre MySQL real (`gym_test_db`), compiten en paralelo (`Promise.all`) Wellness vs Cancelar (1 gana `200`, 1 recibe `409`) y `publicar v2` + `modificar v1` + `reasignar alumno` (sin `500`, sin deadlocks en ese escenario y preservando hijos inmutables de `v1` referenciados por FK).
- **Mocks:** **ninguno en persistencia ni HTTP** (Supertest + NestJS real + TypeORM + MySQL `gym_test_db`).
- **Comando exacto:**
  ```powershell
  $env:DB_TEST_NAME='gym_test_db'; pnpm --filter backend exec jest --config ./test/jest-e2e.json test/planes-circuitos.e2e-spec.ts --runInBand --forceExit
  ```
- **Qué explicar:** *"Los mocks no prueban `FOR UPDATE`, índices únicos ni `FK RESTRICT`. Por eso ejecutamos esta prueba contra MySQL real en `gym_test_db` (nunca `gym_db`, protegido por guarda en `test-db.helper.ts:53`)."*

---

## 6. 32 Preguntas Difíciles de Defensa (con Respuestas Basadas en Nuestro Código)

### Bloque A — Arquitectura y DDD
1. **¿Por qué su dominio es realmente independiente de NestJS y TypeORM?**  
   Porque ningún archivo en `backend/src/domain/**` importa `@nestjs/*`, `typeorm` ni `express`. Los agregados usan constructores privados + `crear`/`reconstruir`, y las entidades ORM (`*.orm-entity.ts`) están separadas en `infrastructure/*/persistencia/`.
2. **¿Por qué no pusieron `@Entity()` de TypeORM directamente sobre `PlanEntrenamiento`?**  
   Para no contaminar el dominio con decoradores de infraestructura, constructores públicos vacíos ni proxies lazy de ORM. El mapeo explícito en `RepositorioPlanMysql` nos permite reconstruir VOs (`VigenciaPlan`, `FichaEjercicio`, `CargaKg`) garantizando invariantes.
3. **¿Cómo inyectan dependencias en los casos de uso si no tienen `@Injectable()`?**  
   Mediante `useFactory` y tokens `Symbol` en `backend/src/presentation/identidad/identidad.module.ts` (L302–640). Así `application/` también queda desacoplada de NestJS.
4. **¿No es un problema que `IdentidadModule` registre los 6 subdominios?**  
   Sí, es una deuda de modularización en `presentation/` que reconocemos: hoy funciona como *composition root* único. En una iteración siguiente se separaría en `AlumnosModule`, `CatalogoModule`, `PlanesModule`, `SesionesModule` y `MedicionesModule` sin tocar `domain/` ni `application/`.
5. **¿Por qué `OcurrenciaPlan` es una Entidad y `FichaEjercicio` un Value Object?**  
   `OcurrenciaPlan` tiene identidad propia (`id`) para distinguir dos apariciones del mismo ejercicio en el mismo día con órdenes y cargas distintas. `FichaEjercicio` no tiene identidad propia: es un snapshot inmutable por valor copiado al publicar.
6. **¿Por qué `DiaPlan` no tiene repositorio propio?**  
   En DDD solo las raíces de agregado tienen repositorio. Acceder a `DiaPlan` directamente rompería invariantes de `PlanEntrenamiento` (máximo 5 días, orden consecutivo, prohibición de editar si el plan está `PUBLICADO`).
7. **¿Por qué `ClasificadorEjecucion` y `DerivadorEstadoDiasPlan` son Servicios de Dominio y no métodos del caso de uso?**  
   Porque encapsulan reglas de negocio puras y reutilizables (ej. `DerivadorEstadoDiasPlan` es consumido tanto por `ObtenerEstadoDiasPlanAlumnoUseCase` como por `ObtenerSeguimientoPlanProfesorUseCase`). Los casos de uso solo orquestan.
8. **¿Implementaron CQRS?**  
   No. Separamos casos de uso de escritura (con `UnidadDeTrabajo`) de casos de uso de lectura (que devuelven proyecciones `Vista*`), pero sobre la misma base MySQL y el mismo modelo, sin event bus ni read-store separado. Para este alcance, CQRS completo habría sido sobreingeniería.
9. **¿Por qué `PlanEntrenamiento` tiene 1586 líneas? ¿No viola SRP?**  
   Es una deuda técnica real reconocida en nuestra auditoría (`DDD-07`): concentra borrador, modalidad `INDIVIDUAL`, `CIRCUITO_SEMANAL`, calentamiento y versionado. Como raíz de agregado mantiene la frontera transaccional, pero convendría extraer colaboradores internos puros dentro de `domain/planes/` para clonado y validación de publicación.
10. **¿Por qué `UnidadDeTrabajoMysql` está dentro de `infrastructure/alumnos/`?**  
    Creció orgánicamente cuando se incorporó la primera transacción multi-agregado (`CrearAlumnoUseCase` / `ReasignarAlumnoUseCase`). Arquitectónicamente corresponde moverla a `infrastructure/database/` (`DDD-05`), manteniendo intacta su interfaz.

### Bloque B — Concurrencia, Persistencia y Seguridad (Programación Avanzada)
11. **¿Cómo evitan sobrescrituras silenciosas si un profesor abre el mismo borrador en dos pestañas?**  
    Con control optimista `revisionEsperada`: `PlanEntrenamiento.actualizarBorrador()` (L647–656) compara `revisionEsperada !== this._revision`, lanza `CONFLICTO_REVISION_PLAN` (`409`) y pide recargar. Lo mismo aplica en sesiones (`guardarAvance`, `finalizar`, `cancelar` y `registrarWellness`).
12. **¿Cómo evitan que dos publicaciones concurrentes del mismo alumno se solapen en fechas?**  
    `PublicarPlanUseCase` ejecuta dentro de `UnidadDeTrabajoMysql` (`READ COMMITTED`) y bloquea la fila del alumno (`SELECT id FROM alumnos WHERE id = ? FOR UPDATE`), serializando las publicaciones de ese alumno antes de leer los planes publicados existentes y validar `VigenciaPlan.seSuperponeCon`.
13. **¿Cómo previenen deadlocks entre operaciones concurrentes?**  
    Unificamos una jerarquía global de bloqueos en los 10 casos de uso transaccionales: `1. alumno -> 2. cuentas (ordenadas por ID) -> 3. planes (ordenados por ID) -> 4. sesiones -> 5. ejercicios (ordenados por ID)`. Además lo probamos en `planes-circuitos.e2e-spec.ts` (L1547) lanzando en paralelo `publicar v2`, `modificar v1` y `reasignar alumno` sin deadlocks en ese escenario (aclarando que no garantiza imposibilidad absoluta ante otros entrelazamientos o bloqueos internos de índices bajo carga).
14. **¿Qué bug real detectaron al probar el versionado contra MySQL que los unitarios con mocks no vieron?**  
    `MYSQL-FK-01`: al publicar `v2`, `RepositorioPlanMysql.guardar(planBase)` intentaba borrar y reinsertar `ocurrencias_plan` de `v1`, fallando con `ER_ROW_IS_REFERENCED_2` (HTTP 500) porque `ejercicios_en_sesion` referencia `ocurrencias_plan` con `ON DELETE RESTRICT`. Se corrigió retornando tras actualizar la cabecera cuando `plan.estaReemplazado === true` (`repositorio-plan-mysql.ts:120–124`).
15. **¿Cómo garantizan que no se pueda iniciar más de una sesión `EN_CURSO` por alumno?**  
    `IniciarEntrenamientoUseCase` bloquea al alumno (`ctx.bloquearAlumno`) dentro de la transacción antes de consultar `buscarEnCursoPorAlumno`; si existe una abierta, no crea otra y devuelve la existente (`retomada: true`).
16. **¿Por qué usan `scrypt` y `timingSafeEqual`?**  
    `ServicioHashScrypt` usa `crypto.scrypt` con salt aleatorio por contraseña para resistir fuerza bruta/rainbow tables; `SesionAutenticadaGuard.coincideTokenSeguro` (L93–103) usa `timingSafeEqual` para comparar el token CSRF en tiempo constante y evitar ataques de temporización.
17. **¿Por qué la autenticación usa cookie `HttpOnly` + cabecera `X-CSRF-Token`?**  
    `HttpOnly` impide que JavaScript lea el ID de sesión ante XSS; el token CSRF en cabecera protege los métodos mutantes (`POST/PUT/PATCH/DELETE`) contra Cross-Site Request Forgery.
18. **¿Qué pasa si un alumno es reasignado a otro profesor mientras tiene una sesión `EN_CURSO`?**  
    El alumno puede continuar y finalizar su sesión normalmente (`CA-13.3`). El profesor anterior pierde acceso inmediato (`403`) en la siguiente solicitud porque todos los casos de uso consultan `alumno.profesorResponsableId`, mientras se conserva `autorId` original en los planes.
19. **¿Por qué desactivaron `synchronize: true` en TypeORM?**  
    Porque `synchronize` puede alterar o borrar columnas/datos en producción silenciosamente. Usamos migraciones numeradas explícitas en `backend/src/infrastructure/database/migrations/` (11 migraciones).
20. **¿Qué ocurre con las dos migraciones que comparten el timestamp `1730470000000`?**  
    Verificamos en `gym_db.migrations` y `gym_test_db.migrations` que ambas ya están aplicadas (incluso en orden inverso entre ambas bases) sin error porque modifican objetos disjuntos (`calentamiento_*` vs `CHECK` de `ejercicios_en_sesion`). No se renombran para no romper bases persistentes; las futuras deben usar timestamps estrictamente crecientes.

### Bloque C — Reglas de Negocio, Evolución y Calidad de Software
21. **¿Cómo funciona el semáforo? ¿El alumno elige el color?**  
    **No.** El alumno responde la valoración final de cada ocurrencia (`FACIL`, `ADECUADA`, `DIFICIL` o `NO_COMPLETADO`) y el backend (`ClasificadorEjecucion`) determina el color (`VERDE`, `AMARILLO`, `ROJO`). El controlador ignora cualquier campo `semaforo` enviado por el cliente (probado en `identidad-profesores.e2e-spec.ts:2260`).
22. **¿Por qué `ClasificadorEjecucion` tiene dos modos?**  
    Para preservar la integridad histórica: las sesiones antiguas que registraron series y cargas siguen evaluándose con las reglas detalladas por serie (`MR-14`), mientras que las sesiones del flujo simplificado actual se evalúan por autovaloración final sin recalcular retroactivamente el pasado.
23. **¿Cómo explican el estado actual de `HU-09` (Evolución de cargas) tras eliminar el registro de cargas por serie?**  
    Con total transparencia: `CalculadorEvolucionCargas` conserva su lógica y pruebas para sesiones históricas con series `REALIZADA` y `cargaUtilizada`, pero las sesiones nuevas del flujo simplificado no registran carga por serie y por lo tanto devuelven `SIN_REGISTROS`. Es una decisión de alcance pendiente documentada en `docs/propuesta-actualizacion-documental.md`.
24. **¿En qué se diferencia `NivelAlertaWellness` de las alertas automáticas `HU-10`/`HU-11`?**  
    `NivelAlertaWellness` (`VERDE`/`AMARILLO`/`ROJO` según promedio de las 5 dimensiones de McLean et al. 2010) es un indicador puntual de bienestar previo a una sesión. `HU-10`/`HU-11` (`AlertaSeguimiento` / `EvaluadorSeguimiento` por inactividad o rojos reiterados) quedaron excluidas del alcance y no existen en el código.
25. **¿Por qué el calentamiento no entra en el semáforo ni en el conteo principal de ejercicios?**  
    Porque es preparatorio, tiene prescripción fija para todas las semanas (sin carga ni RIR) y se modela en entidades separadas (`SeccionDiaPlan.CALENTAMIENTO`, `CalentamientoEnSesion`) para que `SesionEntrenamiento.obtenerFaltantesParaFinalizar()` solo exija valoración en los ejercicios principales.
26. **¿Qué pasa si un alumno repite el Día 1 de la Semana 1 dos veces? ¿El progreso marca 5 de 4?**  
    No. `DerivadorEstadoDiasPlan` cuenta días **distintos** con `cantidadFinalizadas > 0`. Repetir un día incrementa `cantidadFinalizadas` de ese día y conserva el historial, pero `diasRealizados` sigue siendo como máximo `diasTotales`.
27. **¿Por qué no agregaron una columna booleana `realizado` en `dias_plan`?**  
    Porque el estado depende de `(alumno, versión del plan, día, semana)` y una columna manual se desincronizaría con cancelaciones, repeticiones o nuevas versiones. Derivarlo de las sesiones persistidas mantiene una única fuente de verdad.
28. **¿Qué ocurre si el profesor publica `v2` mientras el alumno tiene una sesión `EN_CURSO` de `v1`?**  
    No cancelamos la sesión automáticamente ni migramos respuestas: esa sesión conserva su snapshot de `v1`, `PublicarPlanUseCase` devuelve `avisoSesionEnCurso` avisando al profesor, y se bloquea iniciar *nuevas* sesiones sobre `v1` (`PLAN_VERSION_REEMPLAZADA`).
29. **¿Por qué un ejercicio en `CIRCUITO_SEMANAL` permite RIR en bloques mixtos pero no en bloques solo-tiempo?**  
    El RIR (*Reps in Reserve*) solo tiene sentido fisiológico en ejercicios por repeticiones. En bloques mixtos (repeticiones + tiempo), `PrescripcionSemanaEstructura.validarParaPublicar()` permite RIR y se muestra únicamente sobre los ejercicios por repeticiones.
30. **¿Cómo prueban transacciones sin contaminar la base de desarrollo `gym_db`?**  
    `backend/test/helpers/test-db.helper.ts:53` verifica explícitamente que `DB_TEST_NAME` sea distinto de `DB_NAME` y contenga `'test'` (`gym_test_db`), abortando inmediatamente si alguien intenta apuntar a `gym_db`.
31. **¿Por qué la copia del SPMP (`Copia de Proyecto_3_SPMP_Final_Corregido.docx`) no debe entregarse así?**  
    Porque al editar redacción introdujo errores no aprobados (§1.2 dice que el alumno elige el color, §3.2.2 invirtió una negación diciendo *"Se incorpora infraestructura distribuida"*, §1.1 agregó peso semanal obligatorio). Nuestra propuesta en `docs/propuesta-actualizacion-documental.md` recomienda partir del SPMP original y unificarlo con `DOC-02-HU` y `DOC-03-DOM`.
32. **¿Qué pruebas faltan ejecutar antes de dar por cerrada la calidad completa?**  
    Re-ejecutar tests/build de frontend sobre `c1b88ed` (merge reciente de UI), validación visual real a 360 px y en móvil (`MQ-04`), prueba manual de reproducción/bloqueo de YouTube (`CA-06.3`), ensayo documentado de instalación limpia, respaldo/restauración de BD y medición real de rendimiento (`MQ-06` o `RNF-06`).

---

## 7. Recorrido Recomendado de Defensa (30 Minutos · 5 Integrantes)

### 7.1. Preparación previa (antes de entrar al aula)
1. **Servicios levantados:** `docker compose up -d` (`gym-mysql` healthy en puerto `3307`), migraciones aplicadas en `gym_db`, backend (`pnpm dev:backend`) y frontend (`pnpm dev:frontend`) corriendo en localhost.
2. **Datos ficticios precargados en `gym_db`:**
   - 1 Administrador (`admin@gimnasio.local`).
   - 2 Profesores activos: `Profesor A` (con 2 alumnos asignados) y `Profesor B` (sin alumnos o con 1 alumno, listo para probar `403` cruzado y reasignación).
   - Catálogo con al menos 5 ejercicios: 3 con carga y repeticiones (uno ya usado en plan publicado, otro nuevo, uno con video YouTube válido), 1 por tiempo (Plancha) y 1 de movilidad para calentamiento.
   - 1 Plan publicado `v1` vigente (2 semanas, 3 días, bloques `E1`/`E2` + calentamiento) para el Alumno 1, con Día 1 de Semana 1 ya finalizado (para mostrar seguimiento inmediato) y Día 2 listo para ejecutar en vivo.
   - 2 mediciones previas de peso corporal del Alumno 1.
3. **Verificación previa obligatoria:** re-ejecutar `vitest run` y `vite build` en `frontend/` sobre `c1b88ed` y verificar `gym_test_db` lista para correr 1 prueba unitaria y 1 prueba E2E en vivo.
4. **Pestañas abiertas en el IDE (en orden):**
   1. `backend/src/domain/catalogo/referencia-video.vo.ts`
   2. `backend/src/domain/catalogo/ejercicio.entity.ts`
   3. `backend/src/domain/planes/plan-entrenamiento.entity.ts`
   4. `backend/src/application/planes/casos-uso/publicar-plan.use-case.ts`
   5. `backend/src/domain/sesiones/encuesta-wellness.vo.ts`
   6. `backend/src/domain/sesiones/clasificador-ejecucion.service.ts`
   7. `backend/src/domain/sesiones/derivador-estado-dias-plan.service.ts`
   8. `backend/src/infrastructure/alumnos/persistencia/unidad-de-trabajo-mysql.ts`
   9. `backend/src/presentation/identidad/sesion-autenticada.guard.ts`
   10. `backend/test/planes-circuitos.e2e-spec.ts`

### 7.2. Guión cronometrado (30 minutos · 5 integrantes × ~5–6 min)

| Minutos | Integrante | Bloques y HU | Casos exitosos + **Casos de error en vivo** | Código / Test a mostrar |
| :---: | :---: | :--- | :--- | :--- |
| **0–5** | **Integrante 1** | Arquitectura general, `HU-01`, `HU-12`, `HU-13` | Login fallido (**error genérico** `CA-01.2`) -> login Admin -> intentar desactivar Profesor A con alumnos (**error `409`** `CA-12.4`) -> reasignar Alumno 2 a Profesor B (ver historial) -> mostrar acceso bloqueado a Profesor A. | `sesion-autenticada.guard.ts`, `error-identidad.filter.ts`, `reasignar-alumno.use-case.ts`. |
| **5–11** | **Integrante 2** | `HU-02` (Alumnos) y `HU-03` (Catálogo y Videos) | Login Profesor A -> crear/editar alumno -> abrir Catálogo -> intentar guardar URL inválida (**error `ReferenciaVideo`**) -> guardar con YouTube válido -> editar ejercicio ya publicado (**campos estructurales congelados** `CA-03.4`) -> buscar con/sin tildes. | `referencia-video.vo.ts`, `ejercicio.entity.ts`. **Test en vivo:** `ejercicio.spec.ts`. |
| **11–18** | **Integrante 3** | `HU-04` y `HU-05` (Planes, Circuitos, Calentamiento y Versionado) | Crear/editar borrador con `E1`/`E2`, matriz semanal, RIR y calentamiento -> intentar publicar con fecha pasada (**error `VigenciaPlan`**) -> entrar a plan publicado `v1` -> **"Modificar plan"** -> reemplazar un ejercicio -> publicar `v2` con motivo -> mostrar `v1` conservada y aviso si hay sesión en curso. | `plan-entrenamiento.entity.ts`, `publicar-plan.use-case.ts`, `repositorio-plan-mysql.ts:117–126`. **Test en vivo:** `versionado-planes.spec.ts`. |
| **18–24** | **Integrante 4** | `HU-06` y `HU-07` (Flujo Alumno, Wellness, Valoración y Semáforo) | Login Alumno 1 -> "Mis planes" -> tabla compacta de días con `Estado` -> abrir video bajo demanda -> iniciar Día 2 -> completar Wellness -> intentar finalizar faltando 1 valoración (**error junto al botón conservando respuestas**) -> valorar (`FACIL`, `DIFICIL`, `NO_COMPLETADO`) -> finalizar -> ver semáforo Verde/Amarillo/Rojo -> volver (Día 2 pasa a `✓ Realizado`). | `encuesta-wellness.vo.ts`, `clasificador-ejecucion.service.ts`, `derivador-estado-dias-plan.service.ts`. **Test en vivo:** `derivador-estado-dias-plan.spec.ts`. |
| **24–30** | **Integrante 5** | `HU-08` (Peso), `HU-09` (Seguimiento), Concurrencia y Cierre Calidad | Alumno registra peso (mostrar **error** ante fecha futura o duplicado hoy) -> Profesor A abre **"Ver seguimiento"** (progreso `X de Y`, Wellness, `DIFICIL`/`NO_COMPLETADO` destacados, calentamiento separado) -> explicar con honestidad alcance histórico de evolución de cargas y deuda técnica -> correr prueba E2E concurrente real en `gym_test_db`. | `unidad-de-trabajo-mysql.ts`, `planes-circuitos.e2e-spec.ts:1547`. **Test en vivo:** `planes-circuitos.e2e-spec.ts` en `gym_test_db`. |

### 7.3. Riesgos durante la presentación y plan de contingencia
1. **Sin internet en el aula (YouTube embebido falla):** aprovecharlo a favor demostrando `CA-06.3`: el fallo del iframe de YouTube no bloquea la consulta del plan ni el inicio/cierre del entrenamiento.
2. **Docker / MySQL apagado o puerto `3307` caído:** verificar `docker ps` 10 minutos antes (`gym-mysql` en estado `healthy`); tener `docker compose up -d` a mano (nunca `down -v`).
3. **Error por sesión abierta residual al querer iniciar otro día:** aprovecharlo para demostrar `CA-06.5` (sesión única en curso) y cancelarla con motivo válido (`CA-07.4`) para liberar el inicio.
4. **Pregunta sobre divergencia con los Word viejos o `HU-09` cargas:** no improvisar ni negar la brecha; abrir `docs/auditoria-consistencia-ddd.md` y `docs/propuesta-actualizacion-documental.md` mostrando que las brechas están diagnosticadas con trazabilidad completa y sin ocultar limitaciones.
