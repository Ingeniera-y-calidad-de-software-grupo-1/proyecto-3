# Addendum: Ampliación de Planes por Circuitos y Semanas (E1, E2, E3, RIR y Pausas)

Este documento detalla las especificaciones de diseño, modelo de dominio, reglas de negocio, persistencia, trazabilidad de pruebas y decisiones arquitectónicas de la ampliación funcional autorizada para el **Proyecto 3**, introduciendo rutinas organizadas en estructuras de circuito ($E1, E2, E3$), matriz de prescripción semanal (1 a 4 semanas), RIR objetivo y tiempos informativos de micropausa y macropausa.

---

## 1. Conceptos y Modelo de Dominio

### 1.1. Estructuras en Circuito ($E1, E2, E3$)

- $E1, E2$ y $E3$ son **bloques o estructuras de circuito**, no nombres de progresiones ni fases temporales.
- Cada día de entrenamiento utiliza entre 1 y 3 estructuras, ordenadas secuencialmente ($E1 \rightarrow E2 \rightarrow E3$).
- La cantidad de ejercicios por estructura es variable y decidida explícitamente por el profesor (no se impone un número fijo ni se reparten automáticamente).
- Cada ejercicio dentro de una estructura posee identificador independiente (`OcurrenciaPlan`), permitiendo repetir un mismo ejercicio dentro del mismo bloque o en bloques distintos conservando prescripciones y cargas independientes.
- **Configuración compartida por estructura del plan**:
  - $E1, E2$ y $E3$ identifican estructuras a nivel del plan.
  - Cada estructura posee una **única prescripción por semana dentro del plan**, compartida por todos los días de entrenamiento que utilicen dicha estructura.
  - Si el plan prescribe para $E1$ en la Semana 2: 4 vueltas × 8 repeticiones con RIR 1, tanto el Día 1 como el Día 2 (y cualquier otro día que incorpore $E1$) aplican exactamente esa misma prescripción semanal al ejecutar la Semana 2.
  - **Independencia de ejercicios y cargas objetivo**: los ejercicios y sus cargas objetivo (kg) son específicos de cada día y ocurrencia. El Día 1 puede tener en $E1$ ejercicios de tren inferior con sus cargas (ej. Sentadilla 85 kg, Prensa 120 kg), mientras que el Día 2 puede tener en $E1$ ejercicios de tren superior con sus cargas (ej. Peso muerto 95 kg, Press militar 45 kg).
  - **Pausas constantes entre semanas**: las micropausas y macropausas se configuran por estructura del plan y permanecen constantes entre semanas.
  - **Ausencia deliberada de sobreescrituras por día**: no existen prescripciones particulares por día ni resolución con prioridad día $\rightarrow$ plan. La regla compartida a nivel de plan asegura consistencia conceptual, sencillez pedagógica y menor carga operativa para el profesor.
- **Dinámica de ejecución en circuito**: 1 vuelta consiste en realizar 1 serie de cada ejercicio del bloque en el orden prescrito. Por lo tanto, la cantidad prescrita de series de cada ejercicio en la estructura es igual al número de vueltas ($V$) de dicho bloque en esa semana.

### 1.2. Micropausas y Macropausas

- **Micropausa**: pausa orientativa entre vueltas dentro de una misma estructura ($\ge 0$ segundos).
- **Macropausa**: pausa orientativa tras completar todas las vueltas de una estructura antes de pasar a la siguiente ($\ge 0$ segundos).
- **Regla de cierre de día**: tras la última vuelta de la última estructura del día, no se prescribe ni micropausa ni macropausa.
- **Naturaleza no bloqueante**: las pausas son indicaciones informativas para el alumno. No imponen cronómetros obligatorios en la interfaz que bloqueen el avance ni condicionan la finalización del entrenamiento.

### 1.3. Matriz de Prescripción Semanal y Modalidades Mixtas

- Los planes tienen una duración de 1 a 4 semanas.
- **Modalidades Mixtas en una misma estructura**: una estructura puede contener tanto ejercicios por repeticiones (ej. Sentadilla con barra) como ejercicios por tiempo (ej. Plancha frontal isométrica).
  - La matriz semanal define para cada estructura y semana:
    - **Vueltas ($V$)**: número entero $> 0$ compartido por todos los ejercicios del bloque.
    - **Repeticiones**: prescritas cuando hay ejercicios por repeticiones en el bloque.
    - **Segundos**: prescritos cuando hay ejercicios por tiempo en el bloque.
    - **Ambos**: cuando el bloque es mixto, la semana prescribe simultáneamente repeticiones y segundos.
  - **RIR objetivo**: valor entero $\ge 0$, opcional. Se admite siempre que el bloque contenga al menos un ejercicio por repeticiones, y aplica **exclusiva y estrictamente a los ejercicios por repeticiones**. Los ejercicios por tiempo nunca muestran ni reciben RIR objetivo. Solo se rechaza la prescripción si el bloque consta únicamente de ejercicios por tiempo y se intenta asignar un RIR.
- **Aclaración sobre la contradicción detectada**:
  - La contradicción entre la especificación y la implementación anterior residía en **ambos** frentes:
    1. _En el reporte_: se afirmaba de manera simplista que el RIR quedaba prohibido si se enviaban segundos.
    2. _En el código/pruebas_: el test `plan-circuitos.spec.ts` (`rechaza RIR objetivo en ejercicios por tiempo`) forzaba que `PrescripcionSemanaEstructura.crear` lanzara error si coexistían `segundos` y `rirObjetivo`, impidiendo las estructuras mixtas.
  - _Corrección efectuada_: se actualizó el VO `PrescripcionSemanaEstructura` y su método `validarParaPublicar(tieneReps, tieneTiempo)` para permitir RIR en bloques mixtos, aplicando únicamente a las ocurrencias por repeticiones.
- **Carga objetivo**: se define por ocurrencia de ejercicio ($\ge 0$ kg, opcional). Permanece constante a lo largo de las semanas, sirviendo como referencia para todo el ciclo del plan. Al reordenar o mover ejercicios entre bloques, se preserva estrictamente la identidad del ejercicio y su carga objetivo.
- **Acción "Copiar semana anterior"**: permite duplicar la prescripción de la semana $W-1$ a la semana $W$. Si la semana de destino ya cuenta con valores ingresados, la interfaz solicita confirmación explícita para evitar pérdidas involuntarias (`window.confirm`).
- **Ajuste de duración de semanas**: si el profesor incrementa las semanas (ej. de 2 a 3), se agregan semanas vacías para completar; si reduce la duración, la interfaz advierte antes de descartar las semanas truncadas.
- **Modalidad por defecto**: todo nuevo plan nace por defecto en `CIRCUITO_SEMANAL`. Los planes legados o que reciben ocurrencias individuales conservan su modalidad `INDIVIDUAL`.

---

## 2. Experiencia de Entrenamiento Organizada por Vueltas

### 2.1. Jerarquía Visual y Operativa

En sesiones con modalidad `CIRCUITO_SEMANAL`, la interfaz de entrenamiento para el alumno (`AlumnoEntrenamientoSection.tsx`) abandona la lista plana de ejercicios y se organiza de forma natural para el entrenamiento en circuito:

$$\text{Bloque } (E1, E2, E3) \longrightarrow \text{Vuelta } (1 \dots V) \longrightarrow \text{Ejercicios } (A, B, C)$$

- **Navegación fluida por vueltas**:
  - **Bloque $E1$ / Vuelta 1**: Ejercicio A (Serie 1), Ejercicio B (Serie 1) $\longrightarrow$ **Micropausa orientativa** post-vuelta.
  - **Bloque $E1$ / Vuelta 2**: Ejercicio A (Serie 2), Ejercicio B (Serie 2) $\longrightarrow$ **Micropausa orientativa** post-vuelta.
  - $\dots$
  - **Bloque $E1$ / Vuelta $V$ (Última vuelta del bloque)**: Ejercicio A (Serie $V$), Ejercicio B (Serie $V$) $\longrightarrow$ **Macropausa orientativa** hacia $E2$ (si existe bloque posterior).
- **Última vuelta del último bloque**: no exhibe pausa posterior.
- **Percepción del esfuerzo**: se registra **una sola percepción por aparición de ejercicio** al pie de cada bloque, no una por vuelta ni por serie.
- **Identificadores estables**: cada serie se vincula inequívocamente mediante la tupla `(ejercicioId, ordinal)`, garantizando que el estado se actualice de forma determinística incluso si un ejercicio se repite en el bloque o en días sucesivos.
- **Retrocompatibilidad**: las sesiones originadas en planes de modalidad `INDIVIDUAL` conservan su interfaz clásica ejercicio por ejercicio, sin alterar su funcionamiento.

---

## 3. Decisiones Arquitectónicas y Justificaciones

### 3.1. ¿Por qué no se recalcula el semáforo sobre el RIR?

El **RIR** (_Reps in Reserve_ / repeticiones en reserva) es una herramienta pedagógica y de autorregulación orientativa del esfuerzo del alumno en ejercicios de fuerza con repeticiones.

1. **Subjetividad del RIR**: el RIR percibido por el atleta depende de la fatiga aguda, el descanso acumulado y la experiencia de autorregulación.
2. **Criterio estricto del semáforo (`MR-14`)**: el semáforo del sistema responde a un cálculo determinístico y auditable:
   - **Rojo prioritario**: presencia de series omitidas, repeticiones/tiempo no alcanzados, o carga utilizada inferior a la carga objetivo prescrita.
   - **Amarillo / Verde**: determinado por la percepción global de esfuerzo del ejercicio (`FACIL`, `ADECUADA` $\rightarrow$ Verde; `DIFICIL` $\rightarrow$ Amarillo).
3. **Independencia funcional**: forzar umbrales o penalizaciones sobre la desviación entre el RIR planificado y el esfuerzo real desvirtuaría la regla de negocio `MR-14`, introduciendo castigos arbitrarios al alumno. El RIR permanece como una referencia informativa y visual de intensidad prescrita.

### 3.2. ¿Por qué no se inventa una serie omitida si el alumno registra carga menor a la objetivo?

Si un alumno carga 50 kg cuando el objetivo era 60 kg, **la serie fue efectivamente realizada**.

1. **Veracidad de los datos registrados**: marcar una serie como omitida requeriría forzar un motivo de omisión ficticio (ej. "carga inferior"), falseando la realidad del entrenamiento (`MR-12`).
2. **Clasificación por semáforo (`MR-14`)**: la regla acordada establece con claridad que si alguna serie realizada registra una carga inferior a la carga objetivo (cuando esta fue informada), el clasificador de backend evalúa automáticamente la ocurrencia como **ROJA**, explicando con precisión la causa ("No se alcanzó la carga objetivo prescrita en alguna serie realizada").
3. **Integridad del historial de cargas**: si la serie se marcara como omitida, se descartaría su carga y no impactaría en el cálculo de evolución histórica (`HU-09`), perdiendo la métrica del trabajo real completado por el atleta.

---

## 4. Convivencia entre Planes Individuales y de Circuito (Compatibilidad hacia Atrás)

El sistema soporta plenamente la convivencia de planes previos y nuevos sin requerir reinicios de base de datos ni modificaciones destructivas:

1. **Discriminador de Modalidad (`ModalidadPlan`)**:
   - `INDIVIDUAL`: planes legados, donde cada ocurrencia tiene su propia cantidad de series, repeticiones y descansos individuales.
   - `CIRCUITO_SEMANAL`: planes organizados por estructuras $E1, E2, E3$ con matriz semanal compartida y pausas por bloque.
   - Detección inteligente: si el borrador contiene ocurrencias con `cantidadSeries` individual y sin bloque, se infiere `INDIVIDUAL`; de lo contrario, se adopta `CIRCUITO_SEMANAL`.
2. **Sesiones Históricas Inmutables**:
   - Las sesiones de entrenamiento registradas con anterioridad conservan intactas sus fichas de ejercicios, series registradas, convenciones de carga y resultados de semáforo.
   - Las nuevas sesiones copiadas de planes de circuito incorporan los metadatos `bloque`, `rirObjetivo`, `micropausaSegundos`, `macropausaSegundos` y `semanaSeleccionada`.
3. **Evolución y Peso Corporal**:
   - El motor de cálculo de evolución de cargas (`CalculadorEvolucionCargas`) analiza las series registradas (`REALIZADA`) con carga válida, independientemente de si provienen de sesiones individuales o de circuito.
   - Las mediciones corporales (`HU-08`) continúan desacopladas e intactas.
4. **Migraciones TypeORM (`1730440000000` y `1730450000000`)**:
   - `1730440000000-AmpliacionPlanesCircuitosYSemanas.ts`: definición limpia del modelo con configuración compartida (índices únicos `(plan_id, estructura)` y `(plan_id, estructura, semana)`, sin columna `dia_id`).
   - `1730450000000-RestablecerConfiguracionCompartidaEstructuras.ts`: migración incremental segura e idempotente que sanea entornos de desarrollo eliminando columnas e índices asociados a `dia_id` si existen, garantizando que los índices únicos queden definidos por `(plan_id, estructura)` y `(plan_id, estructura, semana)`.
   - Respeta estrictamente `synchronize: false` y preserva al 100% todos los registros de planes, usuarios y sesiones en `gym_db` sin reinicios ni pérdidas de datos.

---

## 4.1. Modificación de Planes Publicados por Versiones

Se amplía la regla original de inmutabilidad estricta de planes publicados (`MR-09` / `MR-10`) para permitir adaptaciones durante la vigencia de un plan **sin alterar nunca las versiones ya publicadas ni el historial de sesiones**:

- **Borrador de actualización**: desde un plan publicado vigente o futuro (no vencido y no reemplazado), el profesor responsable puede iniciar **Modificar plan**, creando una copia completa en estado `BORRADOR` (`planBaseId`, `seriePlanId`, `versionNumero = N + 1`). Si ya existe un borrador de actualización para esa versión, se reutiliza sin duplicarlo. Guardar el borrador no afecta lo que ve el alumno, y puede descartarse sin consecuencias.
- **Publicación atómica y trazabilidad**: al confirmar **Publicar actualización** con un motivo breve obligatorio, una única transacción publica la nueva versión (`vN+1`) y marca la versión anterior como reemplazada (`reemplazadoPorPlanId`, `reemplazadoEn`), conservando intactos el alumno, `fechaInicio`, `semanas` y `fechaFin`. Las versiones de una misma `seriePlanId` no generan error de superposición entre sí, manteniendo la validación de solapamiento entre planes diferentes.
- **Concurrencia e historial de sesiones**: un borrador basado en una versión ya reemplazada falla con conflicto (`PLAN_VERSION_DESACTUALIZADA`). Las sesiones finalizadas y en curso conservan su `versionPlan` y snapshots originales (Wellness, ejercicios y semáforo). Si existe una sesión en curso de una versión anterior, se muestra un aviso claro indicando que el alumno debe cancelarla e iniciar una nueva para aplicar la actualización. No se permite iniciar sesiones nuevas desde versiones reemplazadas (`PLAN_VERSION_REEMPLAZADA`).
- **Migración no destructiva**: `1730480000000-AgregarVersionadoPlanesPublicados.ts` agrega `serie_plan_id`, `version_numero`, `plan_base_id`, `reemplazado_por_plan_id`, `reemplazado_en` y `motivo_actualizacion` sobre `planes_entrenamiento`, inicializando los planes existentes como `version_numero = 1` y `serie_plan_id = id`.

---

## 4.2. Seguimiento del Alumno para el Profesor

El profesor responsable cuenta con acceso directo (**Ver seguimiento**) desde cada alumno en **Mis alumnos** y desde la vista de un plan publicado, reutilizando `ProfesorSesionesAlumnoSection`, los snapshots de sesiones, la encuesta Wellness y el semáforo existente sin columnas manuales ni migraciones adicionales:

- **Consulta derivada en backend** (`GET /api/alumnos/:alumnoId/planes/:planId/seguimiento?semana=X`, `ObtenerSeguimientoPlanProfesorUseCase`): autoriza exclusivamente al profesor responsable activo del alumno y reutiliza `listarResumenesPorAlumnoYPlan(alumnoId, planId, semana)` (sin paginación) para derivar el progreso exacto por `(alumno, plan/versión, día, semana)` — contando días distintos con al menos una sesión `FINALIZADA` (repeticiones no exceden el total de días, `CANCELADA` no cuenta, y `FINALIZADA` con semáforo rojo sí cuenta como entrenamiento registrado).
- **Detalle auditable**: separa explícitamente el nivel de alerta de **Wellness** (las 5 dimensiones con valor y descripción, puntaje, promedio y fecha) del **semáforo de rendimiento** por estructura/ocurrencia, destacando visualmente `DIFICIL` y `NO_COMPLETADO`, manteniendo el calentamiento separado sin valoraciones y mostrando `Sin registro` / `Sesión en curso` cuando corresponda sin inventar datos.

---

## 5. Trazabilidad de Criterios y Pruebas Automatizadas

A continuación se detalla la matriz de correspondencia entre los requerimientos de la ampliación funcional y las pruebas automáticas que los respaldan en backend y frontend:

| Criterio de Aceptación / Requerimiento                                                        | Archivos de Implementación                                                                                                           | Pruebas Unitarias / Componentes                                                                                           | Pruebas de Integración E2E (MySQL real)                                                                  |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Estructura en circuito por vueltas (Bloque $\rightarrow$ Vuelta $\rightarrow$ Ejercicios)** | `frontend/src/components/AlumnoEntrenamientoSection.tsx`                                                                             | `frontend/src/App.circuitos-semanas.test.tsx` ("permite al alumno consultar el plan en circuito...")                      | `backend/test/planes-circuitos.e2e-spec.ts`                                                              |
| **Pausas informativas no bloqueantes y sin pausa tras última vuelta del último bloque**       | `frontend/src/components/AlumnoEntrenamientoSection.tsx`                                                                             | `frontend/src/App.circuitos-semanas.test.tsx` (verifica `micropausa-E1-vuelta-1`, macropausa y ausencia en última vuelta) | `backend/test/planes-circuitos.e2e-spec.ts`                                                              |
| **Una sola percepción por ocurrencia de ejercicio al pie del bloque**                         | `frontend/src/components/AlumnoEntrenamientoSection.tsx`                                                                             | `frontend/src/App.circuitos-semanas.test.tsx`                                                                             | `backend/test/planes-circuitos.e2e-spec.ts`                                                              |
| **Preservación del flujo y vista de sesiones INDIVIDUAL legadas**                             | `frontend/src/components/AlumnoEntrenamientoSection.tsx`                                                                             | `frontend/src/App.test.tsx` (HU-06/HU-07)                                                                                 | `backend/test/planes-circuitos.e2e-spec.ts` (Paso 11: creación e inicio de plan individual legado)       |
| **Modalidades mixtas (reps + tiempo) con RIR exclusivo para repeticiones**                    | `backend/src/domain/planes/prescripcion-semana-estructura.vo.ts`, `frontend/src/components/AlumnoMisPlanesSection.tsx`               | `backend/src/domain/planes/plan-circuitos.spec.ts` ("admite modalidades mixtas...")                                       | `backend/test/planes-circuitos.e2e-spec.ts` (E2 con ejercicios de tiempo y de repeticiones simultáneos)  |
| **Configuración compartida por estructura del plan (E1 y E2 compartidas entre días)**         | `backend/src/domain/planes/plan-entrenamiento.entity.ts`, `dia-plan.entity.ts`, `plan-estructura-config.orm-entity.ts`               | `backend/src/domain/planes/plan-circuitos.spec.ts` ("la configuración semanal de una estructura...")                      | `backend/test/planes-circuitos.e2e-spec.ts` (2 semanas, 2 días, ambos usan E1 y E2 con 3 ejercicios c/u) |
| **Nuevos planes nacen por defecto en CIRCUITO_SEMANAL**                                       | `backend/src/domain/planes/plan-entrenamiento.entity.ts`, `frontend/src/components/ProfesorPlanesAlumnoSection.tsx`                  | `backend/src/domain/planes/plan-circuitos.spec.ts` ("los nuevos planes nacen por defecto...")                             | `backend/test/planes-circuitos.e2e-spec.ts`                                                              |
| **Selección de semana por alumno y validación de semana inválida**                            | `backend/src/application/sesiones/casos-uso/iniciar-entrenamiento.use-case.ts`, `frontend/src/components/AlumnoMisPlanesSection.tsx` | `frontend/src/App.circuitos-semanas.test.tsx`                                                                             | `backend/test/planes-circuitos.e2e-spec.ts`                                                              |
| **Pausas constantes entre semanas y definidas por estructura**                                | `backend/src/domain/planes/configuracion-estructura.vo.ts`, `frontend/src/components/ProfesorPlanesAlumnoSection.tsx`                | `backend/src/domain/planes/plan-circuitos.spec.ts`                                                                        | `frontend/src/App.circuitos-semanas.test.tsx`                                                            |
| **Incrementar/reducir semanas y confirmación al copiar semana anterior**                      | `frontend/src/components/ProfesorPlanesAlumnoSection.tsx`                                                                            | `frontend/src/App.circuitos-semanas.test.tsx`                                                                             | `backend/test/planes-circuitos.e2e-spec.ts`                                                              |
| **Guardar borrador incompleto y bloqueo de publicación ante prescripción faltante**           | `backend/src/domain/planes/plan-entrenamiento.entity.ts`, `configuracion-estructura.vo.ts`                                           | `backend/src/domain/planes/plan-circuitos.spec.ts` ("permite guardar borrador incompleto...", "impide publicar...")       | `backend/test/identidad-profesores.e2e-spec.ts`, `backend/test/planes-circuitos.e2e-spec.ts`             |
| **Validaciones de publicación ejecutadas en backend**                                         | `backend/src/application/planes/casos-uso/publicar-plan.use-case.ts`                                                                 | `backend/src/domain/planes/plan-circuitos.spec.ts`                                                                        | `backend/test/planes-circuitos.e2e-spec.ts`                                                              |
| **Evolución histórica de cargas intacta y cálculo del semáforo**                              | `backend/src/domain/sesiones/calculador-evolucion-cargas.service.ts`, `clasificador-ejecucion.service.ts`                            | `backend/src/domain/sesiones/calculador-evolucion-cargas.spec.ts`, `sesion-entrenamiento.spec.ts`                         | `backend/test/planes-circuitos.e2e-spec.ts` (Sesión en semana 2 registra punto de evolución con 85 kg)   |

---

## 6. Guía de Demostración del Flujo Completo Representativo

Esta guía detalla el paso a paso para reproducir y verificar de extremo a extremo la funcionalidad de circuitos semanales compartidos y la compatibilidad con planes individuales.

### Caso de Prueba: Plan Circuito de 2 Semanas y 2 Días (E1 y E2 con 3 ejercicios cada uno)

- **Duración del ciclo**: 2 semanas.
- **Días de entrenamiento**: 2 días (ambos utilizan las estructuras $E1$ y $E2$).
- **Ejercicios prescritos**: 3 ejercicios por bloque en cada día (6 ejercicios por día, 12 ocurrencias en total):
  - **Día 1**:
    - **Bloque $E1$** (Fuerza tren inferior / empuje / tirón):
      1. _Sentadilla con barra_ (repeticiones, carga objetivo: 85 kg).
      2. _Press de banca_ (repeticiones, carga objetivo: 65 kg).
      3. _Remo con barra_ (repeticiones, carga objetivo: 55 kg).
    - **Bloque $E2$** (Zona media / core): 4. _Plancha frontal_ (tiempo, sin carga). 5. _Crunch abdominal_ (repeticiones, sin carga). 6. _Espinales_ (repeticiones, sin carga).
  - **Día 2**:
    - **Bloque $E1$** (Fuerza cadena posterior / hombros):
      1. _Peso muerto_ (repeticiones, carga objetivo: 95 kg).
      2. _Press militar_ (repeticiones, carga objetivo: 45 kg).
      3. _Dominadas_ (repeticiones, sin carga).
    - **Bloque $E2$** (Zona media / core anti-rotación): 4. _Plancha lateral_ (tiempo, sin carga). 5. _Elevación de piernas_ (repeticiones, sin carga). 6. _Rueda abdominal_ (repeticiones, sin carga).
- **Configuración de Estructuras (compartida a nivel de plan para todos los días)**:
  - **Estructura $E1$**:
    - Micropausa orientativa: `30 segundos`.
    - Macropausa orientativa: `90 segundos`.
    - **Semana 1**: 3 vueltas, 10 repeticiones, RIR objetivo 2.
    - **Semana 2**: 4 vueltas, 8 repeticiones, RIR objetivo 1.
  - **Estructura $E2$** (Modalidad mixta: tiempo + repeticiones):
    - Micropausa orientativa: `20 segundos`.
    - Macropausa orientativa: `60 segundos`.
    - **Semana 1**: 3 vueltas, 15 repeticiones, 30 segundos, RIR objetivo 2.
    - **Semana 2**: 3 vueltas, 12 repeticiones, 45 segundos, RIR objetivo 1.

### Pasos de Ejecución Manual y Comprobación

1. **Ingreso del Profesor y Configuración del Borrador**:
   - Iniciar sesión como Profesor (`carlos@gimnasio.local` / `Carlos1234!`).
   - Navegar a **Mis Alumnos** $\rightarrow$ Seleccionar alumno (`Pablo Alumno`) $\rightarrow$ **Planes de entrenamiento**.
   - Crear un nuevo plan o editar borrador existente.
   - Definir:
     - Nombre: `Plan Circuito 2 Semanas Compartido`.
     - Duración: `2 semanas`.
     - Modalidad: `CIRCUITO_SEMANAL` (establecida por defecto).
   - En la sección de configuración de estructuras, completar los valores de $E1$ y $E2$ para la **Semana 1** y la **Semana 2**.
   - Conmutar entre la pestaña de **Semana 1** y **Semana 2** en el editor: verificar que los campos reflejan fielmente los valores correspondientes a cada semana sin solapamientos.
   - Incorporar los 6 ejercicios del Día 1 y los 6 ejercicios del Día 2 asignando el bloque correspondiente ($E1$ o $E2$) y sus cargas objetivo particulares.
   - Pulsar **Guardar borrador**: recargar la página y verificar que todos los datos y la configuración compartida se preservan íntegramente.

2. **Validación de Completitud y Publicación**:
   - Intentar publicar dejando alguna semana vacía para una estructura utilizada: el sistema bloquea la acción indicando qué semana y campo falta completar.
   - Con todas las semanas completadas, pulsar **Revisar y publicar plan** $\rightarrow$ Confirmar en el modal. El plan pasa a estado `PUBLICADO`.

3. **Ejecución del Entrenamiento por el Alumno**:
   - Iniciar sesión como Alumno (`pablo@gimnasio.local` / `Pablo1234!`).
   - Ir a **Mis Planes**: se visualiza el plan publicado con el selector de semanas.
   - Seleccionar **Semana 2** y hacer clic en **Iniciar entrenamiento** para el **Día 1**.
   - **Verificación de jerarquía en circuito**:
     - La pantalla organiza el contenido en: `Bloque → Vuelta → Ejercicios`.
     - Para el Bloque $E1$: se presentan 4 vueltas (series). Cada vuelta contiene Sentadilla (8 reps, RIR 1, 85 kg), Press de banca (8 reps, RIR 1, 65 kg) y Remo (8 reps, RIR 1, 55 kg).
     - Al pie de las Vueltas 1, 2 y 3 se exhibe la **Micropausa orientativa (30 seg)**.
     - Al completar la Vuelta 4 (última de $E1$), se exhibe la **Macropausa orientativa (90 seg)** antes de dar paso a $E2$.
     - Para el Bloque $E2$: se presentan 3 vueltas. Plancha muestra 45 segundos; Crunch y Espinales muestran 12 repeticiones con RIR 1.
     - Al pie de la última vuelta de $E2$ (último bloque del día), **no se muestra ninguna pausa posterior**.
   - **Pausa y Reanudación**:
     - Salir de la pantalla de entrenamiento o refrescar el navegador.
     - Volver a ingresar a **Mi Entrenamiento**: el sistema reanuda la misma sesión en curso conservando la **Semana 2** seleccionada y las series registradas previamente.
   - **Registro y Semáforo**:
     - Marcar todas las series como realizadas con sus cargas objetivo y seleccionar percepción `ADECUADA` para cada ejercicio.
     - Pulsar **Finalizar entrenamiento**.
     - Verificar que el resumen muestra **6 de 6 ejercicios en VERDE**.
   - **Evolución Histórica**:
     - Acceder a **Mi Evolución de Cargas** $\rightarrow$ Seleccionar _Sentadilla con barra_.
     - Verificar que el gráfico/tabla registra el punto con la carga máxima alcanzada (85 kg).

4. **Flujo de Compatibilidad con Planes Individuales (`INDIVIDUAL`)**:
   - Como Profesor, crear un plan en modalidad `INDIVIDUAL` con 1 ejercicio tradicional (series, repeticiones y descanso por ejercicio, sin bloques $E1/E2/E3$).
   - Publicar el plan.
   - Como Alumno, iniciar el entrenamiento: se abre directamente sin requerir selector de semana, presentando la vista clásica ejercicio por ejercicio.


---

## Actualización de alcance: Entrenamiento simplificado por autovaloración (sin registro por serie)

El flujo de ejecución del alumno durante una sesión de entrenamiento (tanto en `CIRCUITO_SEMANAL` como en `INDIVIDUAL`) se simplificó a:

1. **Encuesta Wellness al inicio** (sin cambios).
2. **Consulta de rutina**: estructuras `E1`/`E2`/`E3`, vueltas, ejercicios, prescripción de repeticiones/tiempo, RIR objetivo, pausas informativas, indicaciones y videos. Se eliminaron del flujo del alumno los botones y estados por serie (`Tildar realizada`, `Omitir`, `Desmarcar`, `Pendiente/Realizada/Omitida`), checklists de vueltas, preguntas de cumplimiento por serie, inputs de carga realizada y motivos de omisión.
3. **Valoración final por ejercicio (una vez por ocurrencia)** con 4 opciones para el semáforo de rendimiento por autovaloración:
   - `FACIL` / `ADECUADA` → **Verde** (lo completó bien, sin problemas).
   - `DIFICIL` → **Amarillo** (le costó, pero lo completó).
   - `NO_COMPLETADO` → **Rojo** (no logró completarlo o no lo realizó, sin motivo obligatorio).
4. **Compatibilidad histórica**: las sesiones históricas ya finalizadas con registro detallado por serie conservan sus resultados originales sin recalcularse, y la evolución de cargas sigue mostrando datos históricos sin generar puntos ni ceros ficticios para sesiones nuevas sin cargas registradas.
