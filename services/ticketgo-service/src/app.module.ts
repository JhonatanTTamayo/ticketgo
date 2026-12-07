import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';

import { IntegracionesBoleteriaModule } from './integrations/boleteria/integraciones-boleteria.module';
import { LocalJwtGuard } from './integrations/local-security/security';
import { BoletasModule } from './modules/boletas/boletas.module';
import { ComprasModule } from './modules/compras/compras.module';
import { EscenariosModule } from './modules/escenarios/escenarios.module';
import { EventosModule } from './modules/eventos/eventos.module';
import { LocalidadesModule } from './modules/localidades/localidades.module';
import { PreciosModule } from './modules/precios/precios.module';
import { ReportesModule } from './modules/reportes/reportes.module';
import { ValidacionesModule } from './modules/validaciones/validaciones.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
      }),
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.getOrThrow<string>('DB_HOST'),
        port: Number(config.get('DB_PORT', 3306)),
        username: config.getOrThrow<string>('DB_USER'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: config.getOrThrow<string>('DB_NAME'),

        autoLoadEntities: true,

        synchronize:
          config.get('NODE_ENV') === 'development' &&
          config.get('DB_SYNC') === 'true',

        migrations: [
          join(__dirname, 'migrations', '*.{ts,js}'),
        ],

        migrationsRun:
          config.get('DB_MIGRATIONS_RUN') === 'true',

        retryAttempts: 10,
        retryDelay: 3000,
      }),
    }),

    IntegracionesBoleteriaModule,
    EscenariosModule,
    LocalidadesModule,
    EventosModule,
    PreciosModule,
    BoletasModule,
    ComprasModule,
    ValidacionesModule,
    ReportesModule,
  ],

  controllers: [HealthController],

  providers: [
    { provide: APP_GUARD, useClass: LocalJwtGuard },
  ],
})
export class AppModule {}