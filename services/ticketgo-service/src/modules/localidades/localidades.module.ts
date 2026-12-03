import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Localidad } from './entities/localidad.entity';
import { Escenario } from '../escenarios/entities/escenario.entity';
import { Boleta } from '../boletas/entities/boleta.entity';
import { LocalidadesController } from './controllers/localidades.controller';
import { LocalidadesService } from './services/localidades.service';
import { LOCALIDADES_SERVICE } from './localidades.tokens';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Localidad,
      Escenario,
      Boleta,
    ]),
  ],
  controllers: [LocalidadesController],
  providers: [
    {
      provide: LOCALIDADES_SERVICE,
      useClass: LocalidadesService,
    },
  ],
  exports: [LOCALIDADES_SERVICE],
})
export class LocalidadesModule {}