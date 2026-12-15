import AppDataSource from '../data-source';

/**
 * Ejecuta las migraciones compiladas de TypeORM en producción de forma secuencial e idempotente,
 * cerrando explícitamente la conexión a MySQL antes de finalizar el proceso.
 */
async function ejecutarMigraciones(): Promise<void> {
  await AppDataSource.initialize();

  try {
    const ejecutadas = await AppDataSource.runMigrations();
    if (ejecutadas.length === 0) {
      console.log('[OK] Base de datos actualizada: no hay migraciones pendientes.');
    } else {
      console.log(
        `[OK] Se aplicaron ${ejecutadas.length} migración(es): ${ejecutadas.map((m) => m.name).join(', ')}`,
      );
    }
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

if (require.main === module) {
  ejecutarMigraciones().catch((err) => {
    console.error(
      'Error al ejecutar migraciones de base de datos:',
      err instanceof Error ? err.message : err,
    );
    process.exit(1);
  });
}
