# Capa de Aplicación (Application Layer)

## Propósito y Responsabilidades

Esta capa orquesta los casos de uso del sistema coordinando las interacciones entre los agregados del dominio y los adaptadores de infraestructura:

1. **Casos de Uso / Comandos y Consultas**: Implementan flujos de las historias de usuario (ej. `PublicarPlan`, `IniciarEntrenamiento`, `FinalizarSesion`, `ReasignarAlumno`).
2. **Autorización y Contexto**: Verifica pertenencia y permisos del usuario autenticado (Profesor responsable, Alumno propio, Administrador) de acuerdo a las reglas MR-01 a MR-18.
3. **Coordinación Transaccional**: Gestiona transacciones y delimitación de unidades de trabajo (`UnitOfWork`).
4. **Reloj del Sistema**: Provee la fecha/hora actual desacoplada de la infraestructura para cálculos de vigencia y registro.

### Dependencias:

- Depende de la capa de **Dominio** (entidades, value objects, contratos de repositorios).
- Define contratos (interfaces) para la persistencia y servicios externos, los cuales son implementados por la capa de **Infraestructura**.
