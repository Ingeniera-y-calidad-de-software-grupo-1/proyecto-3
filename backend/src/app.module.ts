import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './infrastructure/database/database.module';
import { HealthModule } from './presentation/health/health.module';
import { IdentidadModule } from './presentation/identidad/identidad.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule.forRoot(),
    HealthModule,
    IdentidadModule.forRoot(),
  ],
})
export class AppModule {}
