# Guía de Demostración del MVP — Sistema de Gimnasio

Documento de referencia para la demostración funcional del MVP correspondiente a las historias **HU-01, HU-02, HU-03, HU-04, HU-05, HU-06, HU-07, HU-08, HU-09, HU-12 y HU-13**, cumpliendo con los criterios de aceptación (**MCA**) y reglas de negocio (**MR**) del dominio.

---

## 1. Comandos de Puesta en Marcha

Todos los comandos se ejecutan desde la raíz del repositorio (`proyecto-3`).

### 1.1. Iniciar el servicio de base de datos MySQL (Docker Compose)

Asegurarse de que Docker Desktop esté en ejecución:

```bash
pnpm db:up
```

> **Nota técnica de red**: El contenedor expone MySQL en el puerto host **3307** (`0.0.0.0:3307 -> 3306`) para convivir sin interferencias con el servicio local de Windows `MySQL80` (puerto 3306).

### 1.2. Ejecutar las migraciones de base de datos

Aplica las 6 migraciones del sistema con `synchronize: false`:

```bash
pnpm migration:run
```

Para comprobar que todas las migraciones están aplicadas:

```bash
pnpm migration:show
```

### 1.3. Inicializar el Administrador inicial

Ejecutar el comando idempotente de inicialización:

```bash
pnpm admin:init
```

- Si la cuenta administradora no existe, se creará según las variables configuradas en `backend/.env` (`ADMIN_INICIAL_NOMBRE`, `ADMIN_INICIAL_CORREO`, `ADMIN_INICIAL_CONTRASENA`).
- Si ya fue creada previamente, el comando informará que ya existe sin modificar sus credenciales ni duplicar registros.

### 1.4. Iniciar Backend y Frontend en simultáneo

```bash
pnpm dev
```

- **Frontend (Vite + React)**: [http://localhost:5173](http://localhost:5173)
- **Backend API (NestJS REST)**: [http://localhost:3000/api](http://localhost:3000/api)

---

## 2. Preparación Mínima de Datos Mediante la Interfaz

Para conservar la integridad de la base de datos sin alterar fechas directamente por SQL ni falsear historiales:

1. **No reiniciar ni borrar volúmenes de base de datos.**
2. Crear los registros a través de los formularios reales de la aplicación durante los primeros 2 minutos del guion.
3. Si ya existen datos de pruebas anteriores en `gym_db`, pueden utilizarse directamente o crear nuevos profesores y alumnos para ilustrar el flujo desde cero.

---

## 3. Guion de Demostración Paso a Paso (8 a 10 Minutos)

### Minuto 0:00 - 1:30 | Paso 1: Ingreso del Administrador y Creación de Profesor (HU-01, HU-12)

1. Abrir `http://localhost:5173`.
2. Iniciar sesión con la cuenta de Administrador (`admin@gimnasio.local` / `<contrasena-admin>`).
3. En la sección **Profesores**, hacer clic en **+ Nuevo profesor**.
4. Completar nombre (ej. `Profesor Carlos`), correo (ej. `carlos.profe@gimnasio.local`) y contraseña inicial.
5. **Resultado esperado:** El profesor aparece listado como `Activo`. Se puede presionar **Editar** para corregir su nombre y guardar cambios (`MCA-12.2`).
6. Presionar **Cerrar sesión**.

### Minuto 1:30 - 3:00 | Paso 2: Ingreso del Profesor y Alta de Alumno (HU-02)

1. Iniciar sesión con la cuenta del profesor recién creado (`carlos.profe@gimnasio.local` / `<contrasena-profesor>`).
2. Ir a la pestaña **Mis alumnos** y presionar **+ Nuevo alumno**.
3. Registrar al alumno con nombre (ej. `Juan Pérez`), correo único (ej. `juan.alumno@gimnasio.local`) y contraseña inicial.
4. **Resultado esperado:**
   - La cuenta y el alumno se crean atómicamente (`MCA-02.1`).
   - El alumno aparece en la lista con estado `Activo` y asignado automáticamente a este profesor (`MR-02`).
   - Probar la edición del nombre del alumno para validar la actualización.

### Minuto 3:00 - 4:30 | Paso 3: Carga de Ejercicios en el Catálogo Compartido (HU-03)

1. En el menú del profesor, hacer clic en la pestaña **Ejercicios**.
2. Presionar **+ Nuevo ejercicio**:
   - **Ejercicio 1 (con carga externa y video):**
     - Nombre: `Press de banca plano`
     - Grupo muscular: `Pecho`
     - Modalidad: `Repeticiones`
     - Admite carga externa: Marcado (`Sí`)
     - Convención de carga: `Carga total`
     - Video de YouTube: `https://www.youtube.com/watch?v=rT7DgCr-3pg` (o enlace de YouTube Shorts, ej. `https://www.youtube.com/shorts/rT7DgCr-3pg?si=demo123`)
   - **Ejercicio 2 (con carga por mancuerna):**
     - Nombre: `Vuelos laterales`
     - Grupo muscular: `Hombros`
     - Modalidad: `Repeticiones`
     - Admite carga externa: Marcado (`Sí`)
     - Convención de carga: `Por mancuerna`
   - **Ejercicio 3 (sin carga externa):**
     - Nombre: `Plancha abdominal isométrica`
     - Grupo muscular: `Core`
     - Modalidad: `Tiempo`
     - Admite carga externa: Desmarcado (`No`)
3. **Resultado esperado:** Los ejercicios se visualizan en la lista. En el primero, se puede pulsar **Ver video** para comprobar la reproducción bajo demanda (`MCA-03.3`).

### Minuto 4:30 - 6:00 | Paso 4: Creación y Publicación de Plan de Entrenamiento (HU-04, HU-05)

1. Volver a **Mis alumnos** y pulsar el botón **Planes** en la fila del alumno `Juan Pérez`.
2. Presionar **+ Nuevo plan en borrador**:
   - Nombre: `Plan Fuerza e Hipertrofia`
   - Objetivo: `Aumento de fuerza y masa muscular`
   - Duración: `4 semanas`
3. En el plan borrador, presionar **+ Agregar día**:
   - Nombre del día: `Día 1 - Torso`
4. Presionar **+ Agregar ejercicio al día**:
   - Seleccionar `Press de banca plano`, 3 series, 8 repeticiones, 90 segundos de descanso, carga sugerida `40 kg`.
5. Presionar **+ Agregar ejercicio al día**:
   - Seleccionar `Vuelos laterales`, 3 series, 12 repeticiones, 60 segundos de descanso, carga sugerida `10 kg`.
6. Presionar **+ Agregar ejercicio al día**:
   - Seleccionar `Plancha abdominal isométrica`, 3 series, 45 segundos, 60 segundos de descanso.
7. Presionar **Guardar borrador** (se confirma el guardado).
8. Presionar **Revisar y publicar plan**:
   - Verificar la fecha de inicio propuesta (fecha de hoy).
   - Confirmar la publicación.
9. **Resultado esperado:** El plan pasa a estado `PUBLICADO` y condición `Vigente` (`MCA-05.1`).
10. Presionar **Cerrar sesión**.

### Minuto 6:00 - 7:30 | Paso 5: Ingreso del Alumno, Entrenamiento y Semáforo (HU-06, HU-07)

1. Iniciar sesión con la cuenta del alumno (`juan.alumno@gimnasio.local` / `<contrasena-alumno>`).
2. En la pantalla inicial o en **Mis planes**, se visualiza el plan vigente `Plan Fuerza e Hipertrofia`.
3. Abrir el `Día 1 - Torso` y consultar las indicaciones y el video del ejercicio.
4. Presionar **Iniciar entrenamiento** (`MCA-06.4`):
   - Se inicia la sesión del día (copia exacta de ocurrencias y prescripciones).
5. **Demostración de los 3 colores del semáforo (MR-14):**
   - **Ocurrencia 1 (`Press de banca plano` — Objetivo Verde):**
     - Serie 1: Realizada, marcar «Cumplió objetivo», carga `45 kg`.
     - Serie 2: Realizada, marcar «Cumplió objetivo», carga `45 kg`.
     - Serie 3: Realizada, marcar «Cumplió objetivo», carga `50 kg`.
   - **Ocurrencia 2 (`Vuelos laterales` — Objetivo Amarillo):**
     - Serie 1: Realizada, marcar «Cumplió objetivo», carga `10 kg`.
     - Serie 2: Realizada, marcar «Cumplió objetivo», carga `10 kg`.
     - Serie 3: Realizada, marcar «Cumplió objetivo», carga `10 kg`.
   - **Ocurrencia 3 (`Plancha abdominal` — Objetivo Rojo):**
     - Serie 1: Realizada, marcar «Cumplió objetivo».
     - Serie 2: Omitida, motivo de omisión: `Molestia lumbar`.
     - Serie 3: Omitida, motivo de omisión: `Molestia lumbar`.
6. Seleccionar **Percepción de esfuerzo**: `Difícil`.
7. Presionar **Finalizar entrenamiento y ver semáforo**:
   - **Resultado esperado del semáforo:**
     - `Press de banca`: **Amarillo** (cumplió todas las series pero la percepción fue `Difícil`).
     - `Plancha abdominal`: **Rojo** (tiene series omitidas; el incumplimiento tiene prioridad sobre la percepción).
       _(Nota: si la percepción hubiera sido `Adecuada` o `Fácil`, el press hubiera resultado **Verde**)._
8. Recargar la página (`F5`) y verificar que la sesión finalizada conserva su resultado y semáforos intactos.

### Minuto 7:30 - 8:30 | Paso 6: Registro de Peso Corporal (HU-08)

1. En el menú del alumno, hacer clic en la pestaña **Mi peso**.
2. En el formulario de registro:
   - Ingresar fecha de hoy y peso `74.50 kg`. Presionar **Registrar peso**.
3. Intentar registrar una fecha futura (ej. de mañana o del próximo mes):
   - **Resultado esperado:** Mensaje de error legible rechazando la fecha futura (`MCA-08.2`).
4. Intentar registrar un segundo pesaje en la fecha de hoy:
   - **Resultado esperado:** Diálogo advirtiendo que ya existe una medición para hoy y ofreciendo editarla (`MCA-08.3`).
5. En la tabla de mediciones, hacer clic en **Editar** sobre la medición registrada y corregirla a `74.25 kg`.
6. Observar el gráfico SVG de peso corporal con los puntos correspondientes.

### Minuto 8:30 - 9:30 | Paso 7: Segunda Sesión y Evolución de Cargas (HU-09)

1. Ir a **Mis planes**, abrir nuevamente el `Día 1 - Torso` y pulsar **Iniciar entrenamiento** (se permite repetir el día).
2. Completar las series de `Press de banca plano`:
   - Serie 1: Realizada, carga `47.5 kg`.
   - Serie 2: Realizada, carga `52.5 kg`.
   - Serie 3: Realizada, carga `55 kg`.
3. Seleccionar percepción `Adecuada` y finalizar la sesión.
4. En el menú del alumno, hacer clic en **Mi evolución**:
   - **Ejercicio sin carga:** Seleccionar `Plancha abdominal` -> Mensaje: _«Este ejercicio no admite carga externa según su configuración en el catálogo»_ (`NO_APLICA`).
   - **Ejercicio con cargas:** Seleccionar `Press de banca plano` -> Muestra el gráfico y la tabla con los dos puntos de las dos sesiones finalizadas:
     - Punto 1: Carga máxima `50 kg` (con hora y convención `Carga total`).
     - Punto 2: Carga máxima `55 kg` (con hora y convención `Carga total`).
   - Probar el filtro de fechas (desde / hasta) con fechas válidas inclusivas y el botón **Limpiar**.
5. Presionar **Cerrar sesión**.

### Minuto 9:30 - 10:00 | Paso 8: Seguimiento por el Profesor y Bloqueo al Administrador (HU-08, HU-09, MCA-08.5, MCA-09.4)

1. Iniciar sesión nuevamente como `Profesor Carlos`.
2. En **Mis alumnos**, presionar el botón **Evolución y peso** en la fila de `Juan Pérez`:
   - En la pestaña **Evolución de cargas**: seleccionar `Press de banca plano` y constatar la visualización de los dos puntos históricos del alumno.
   - En la pestaña **Mediciones de peso corporal**: constatar el historial de peso en modo **estrictamente de solo lectura** (sin botones de registrar, editar ni eliminar).
3. Cerrar sesión e ingresar como **Administrador**:
   - Constatar que en la sección del administrador **no existen** accesos a los entrenamientos, semáforos, pesos corporales ni evolución de los alumnos (`MCA-08.5`, `MCA-09.4`).

---

## 4. Estado de Comprobaciones: Realizadas vs. Pendientes

### Comprobaciones Realizadas (Automatizadas)

- **Pruebas unitarias de Dominio y Aplicación (14 suites, 160 tests pasando al 100%):**
  - Validación estricta de `PesoCorporalKg` (> 0, <= 999.99 kg por cota técnica SQL, máx 2 decimales sin redondeo).
  - Validación de fechas argentinas en `MedicionCorporal` (formato AAAA-MM-DD, no futuras, rechazo de fechas inexistentes como `2026-02-30`).
  - Servicio de cálculo `CalculadorEvolucionCargas` (estados `NO_APLICA`, `SIN_REGISTROS`, `UN_PUNTO`, `HISTORIAL`, selección de ejercicios desactivados con historial conservado, carga máxima por sesión de series realizadas sin mezclar convenciones).
  - Casos de uso de HU-08 y HU-09 con aislamiento de permisos por rol.
- **Pruebas de Integración Frontend (2 suites, 14 tests pasando al 100%):**
  - Interfaz de registro, edición, eliminación con confirmación y filtrado de peso corporal.
  - Selector de ejercicios de evolución, renderizado condicional de SVG y estados `NO_APLICA` y `SIN_REGISTROS`.
  - Vista de seguimiento de solo lectura del profesor.
- **Pruebas E2E en MySQL real (2 suites, 11 tests pasando al 100%):**
  - Concurrencia real en base de datos: ante dos registros simultáneos de peso para el mismo alumno y fecha, MySQL impone `uq_mediciones_alumno_fecha`, TypeORM captura la colisión y la aplicación responde `409 MEDICION_DUPLICADA` (nunca 500).
  - Dos sesiones finalizadas en la misma fecha calendario se computan como puntos independientes con su hora.
  - Desactivación de ejercicio en catálogo: el ejercicio sigue apareciendo en el selector de evolución del alumno y sus métricas históricas no se pierden.
  - Control de acceso estricto: el Administrador recibe `403 FORBIDDEN` al intentar consultar peso o evolución de alumnos.
- **Calidad de Código:**
  - `pnpm typecheck`: 0 errores en TypeScript.
  - `pnpm lint`: 0 errores y 0 advertencias en ESLint.
  - `pnpm format:check`: 100% de archivos formateados con Prettier.
  - `pnpm build`: frontend y backend compilan para producción sin fallos.
- **Ampliación de Planes por Circuitos y Semanas:**
  - Documentación detallada de dominio, decisiones arquitectónicas, RIR objetivo, pausas no bloqueantes y convivencia con planes individuales: consultar [Addendum: Circuitos y Semanas](addendum-circuitos-y-semanas.md).
  - 186 pruebas de backend y 18 pruebas de frontend verificando estructuras $E1, E2, E3$, matriz semanal, copiado de semanas y ejecución en circuito.

### Comprobaciones Pendientes (Verificación Visual en Navegador)

- **Entorno sin navegador automatizado:** El entorno de ejecución en este contenedor/sandbox no dispone de un navegador web headless ni emulado para realizar una verificación visual directa de pantalla.
- **Lista de verificación manual para el operador:**
  1. Verificar que el gráfico SVG de peso corporal escala visualmente de forma armónica según la resolución de la pantalla.
  2. Comprobar que el video de YouTube incrustado en el modal de ejercicios se reproduce correctamente al hacer clic en **Ver video** y detiene su audio al cerrar el modal.
  3. Comprobar la responsividad en dispositivos móviles (ancho mínimo de 360 px) tanto en la carga de series como en los gráficos de evolución.
