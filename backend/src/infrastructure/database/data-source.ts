import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Cargar variables de entorno desde .env si existe (en producción se inyectan por el entorno)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

function resolverPoolMax(): number {
  const valorCrudo = process.env.DB_POOL_MAX;
  if (valorCrudo && valorCrudo.trim() !== '') {
    const parsed = parseInt(valorCrudo, 10);
    if (Number.isInteger(parsed) && parsed >= 1) {
      return parsed;
    }
  }
  return process.env.NODE_ENV === 'production' ? 3 : 10;
}

function resolverConfigSsl(): { rejectUnauthorized: true; ca?: string } | undefined {
  if (process.env.DB_SSL !== 'true') {
    return undefined;
  }

  let ca: string | undefined;
  if (process.env.DB_SSL_CA && process.env.DB_SSL_CA.trim() !== '') {
    ca = process.env.DB_SSL_CA.replace(/\\n/g, '\n');
  } else if (process.env.DB_SSL_CA_PATH && process.env.DB_SSL_CA_PATH.trim() !== '') {
    ca = fs.readFileSync(process.env.DB_SSL_CA_PATH.trim(), 'utf8');
  }

  return ca ? { rejectUnauthorized: true, ca } : { rejectUnauthorized: true };
}

const sslConfig = resolverConfigSsl();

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
  extra: {
    connectionLimit: resolverPoolMax(),
    ...(sslConfig ? { ssl: sslConfig } : {}),
  },
};

const AppDataSource = new DataSource(dataSourceOptions);

export default AppDataSource;
