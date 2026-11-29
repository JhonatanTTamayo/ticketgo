
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Evento } from './entities/evento.entity';
import { Escenario } from '../escenarios/entities/escenario.entity';
import { EventosController } from './controllers/eventos.controller';
import { EventosService } from './services/eventos.service';
import { EventosTypeormRepository } from './repositories/eventos.typeorm.repository';
import { PreciosModule } from '../precios/precios.module';

import {
  EVENTOS_SERVICE,
  EVENTOS_REPOSITORY,
  EVENTO_VENDIBLE,
  EVENTO_OWNERSHIP,
} from './eventos.tokens';

@Module({
  imports: [
    TypeOrmModule.forFeature([Evento, Escenario]),
    PreciosModule,
  ],

  controllers: [
    EventosController,
  ],

  providers: [
    {
      provide: EVENTOS_REPOSITORY,
      useClass: EventosTypeormRepository,
    },
    {
      provide: EVENTOS_SERVICE,
      useClass: EventosService,
    },
    {
      provide: EVENTO_VENDIBLE,
      useExisting: EVENTOS_SERVICE,
    },
    {
      provide: EVENTO_OWNERSHIP,
      useExisting: EVENTOS_SERVICE,
    },
  ],

  exports: [
    EVENTOS_SERVICE,
    EVENTO_VENDIBLE,
    EVENTO_OWNERSHIP,
  ],
})
export class EventosModule {}
