import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Cargar variables de entorno desde .env si existe
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const dataSourceOptions: DataSourceOptions = {
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USER || 'gym_user',
  password: process.env.DB_PASSWORD || 'gym_password',
  database: process.env.DB_NAME || 'gym_db',
  entities: [path.join(__dirname, '../**/*.{entity,orm-entity}{.ts,.js}')],
  migrations: [path.join(__dirname, './migrations/*{.ts,.js}')],
  synchronize: false, // Invariante de diseño: migraciones explícitas, nunca synchronize en desarrollo ni producción
  logging: process.env.NODE_ENV === 'development',
};

const AppDataSource = new DataSource(dataSourceOptions);

export default AppDataSource;
