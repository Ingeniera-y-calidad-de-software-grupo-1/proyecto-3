import { DynamicModule, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './data-source';

@Module({})
export class DatabaseModule {
  static forRoot(): DynamicModule {
    // Si la base de datos se deshabilita explícitamente (ej. pruebas de health aisladas)
    if (process.env.DB_ENABLED === 'false') {
      return {
        module: DatabaseModule,
      };
    }

    return {
      module: DatabaseModule,
      imports: [
        TypeOrmModule.forRoot({
          ...dataSourceOptions,
          autoLoadEntities: true,
          retryAttempts: 3,
          retryDelay: 2000,
        }),
      ],
      exports: [TypeOrmModule],
    };
  }
}
