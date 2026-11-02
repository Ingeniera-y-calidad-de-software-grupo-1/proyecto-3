import AppDataSource from './data-source';

async function verify() {
  console.log('Iniciando conexión con DataSource de TypeORM...');
  await AppDataSource.initialize();
  console.log('DataSource inicializado exitosamente.');

  const result = await AppDataSource.query('SELECT 1 AS resultado');
  console.log('Resultado de query SELECT 1:', result);

  const dbInfo = await AppDataSource.query(
    'SELECT DATABASE() AS current_db, VERSION() AS mysql_version',
  );
  console.log('Información de base de datos:', dbInfo);

  await AppDataSource.destroy();
  console.log('Conexión cerrada limpiamente.');
}

verify().catch((err) => {
  console.error('Error al conectar con TypeORM DataSource:', err);
  process.exit(1);
});
