import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BoletasModule } from '../boletas/boletas.module';
import { BOLETA_SERVICE } from '../boletas/tokens/boleta.tokens';
import { Escenario } from '../escenarios/entities/escenario.entity';
import { PreciosModule } from '../precios/precios.module';
import { EventosController } from './controllers/eventos.controller';
import { Evento } from './entities/evento.entity';
import { EventosService } from './services/eventos.service';

import {
  BOLETA_ANULACION,
  EVENTO_OWNERSHIP,
  EVENTO_VENDIBLE,
  EVENTOS_SERVICE,
} from './eventos.tokens';

@Module({
  imports: [
    TypeOrmModule.forFeature([Evento, Escenario]),
    PreciosModule,
    BoletasModule,
  ],
  controllers: [EventosController],
  providers: [
    { provide: EVENTOS_SERVICE, useClass: EventosService },
    { provide: EVENTO_VENDIBLE, useExisting: EVENTOS_SERVICE },
    { provide: EVENTO_OWNERSHIP, useExisting: EVENTOS_SERVICE },
    { provide: BOLETA_ANULACION, useExisting: BOLETA_SERVICE },
  ],
  exports: [
    EVENTOS_SERVICE,
    EVENTO_VENDIBLE,
    EVENTO_OWNERSHIP,
  ],
})
export class EventosModule {}