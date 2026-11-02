# Capa de Dominio (Domain Layer)

## Propósito y Límites Arquitectónicos

Esta capa contiene el núcleo del negocio del sistema para gimnasios, modelado según Domain-Driven Design (DDD).

### Reglas estrictas de aislamiento:

- **Independencia absoluta**: El dominio NO debe importar `@nestjs/*`, `typeorm`, `react`, bibliotecas HTTP (`axios`, `express`, etc.) ni detalles de infraestructura.
- **Pureza**: Las entidades, objetos de valor y servicios de dominio son código TypeScript puro, con lógica de negocio encapsulada y pruebas unitarias aisladas.

## Lenguaje Ubicuo (Documento DOC-03-DOM)

Conceptos acordados:

- **Cuenta / RolCuenta / EstadoCuenta**: Identidad digital (`ADMINISTRADOR`, `PROFESOR`, `ALUMNO`), roles fijos y estado (`ACTIVA`, `INACTIVA`).
- **Alumno**: Entidad vinculada a una cuenta alumno, con exactamente un `profesorResponsableId` activo.
- **Ejercicio**: Definición de catálogo reutilizable con modalidad (`REPETICIONES`, `TIEMPO`), admisión de carga y convención (`POR_MANCUERNA`, `TOTAL`, `MAQUINA`), e indicaciones y video opcional de YouTube.
- **PlanEntrenamiento**: Agregado raíz de planificación (con `DiaPlan`, `OcurrenciaPlan` y `FichaEjercicio` inmutable al publicar).
- **SesionEntrenamiento**: Agregado raíz de ejecución de un día con fecha, estado (`EN_CURSO`, `FINALIZADA`, `CANCELADA`), `EjercicioEnSesion` y `SerieRegistrada`.
- **ClasificadorEjecucion**: Servicio de dominio puro que calcula el resultado del semáforo (`VERDE`, `AMARILLO`, `ROJO`) por ocurrencia finalizada.
- **MedicionCorporal**: Medición de peso corporal (`PesoCorporalKg`) por fecha.

_Nota: No se crean clases vacías ni agregados ficticios en esta iteración de base técnica._
