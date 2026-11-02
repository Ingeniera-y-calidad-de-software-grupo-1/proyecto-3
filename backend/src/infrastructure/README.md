# Capa de Infraestructura (Infrastructure Layer)

## Propósito y Responsabilidades

Esta capa contiene los detalles técnicos y mecanismos de persistencia y servicios externos:

1. **Persistencia**: Implementaciones con TypeORM y base de datos relacional MySQL (`gym_db`).
2. **Migraciones**: Migraciones versionadas en `src/infrastructure/database/migrations` ejecutadas vía TypeORM CLI con `synchronize: false`.
3. **Autenticación y Seguridad**: Manejo de sesiones de servidor con cookies `HttpOnly`, hashing seguro de contraseñas y control de concurrencia mediante revisiones optimistas e índices únicos.
4. **Adaptadores Externos**: Construcción y validación de referencias de YouTube (MR-06).

### Dependencias:

- Implementa las interfaces y contratos definidos por las capas de Dominio y Aplicación.
- Conecta con la base de datos MySQL configurada en Docker Compose.
