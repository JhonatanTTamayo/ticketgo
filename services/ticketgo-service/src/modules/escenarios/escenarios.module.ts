import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Escenario } from './entities/escenario.entity';
import { Localidad } from '../localidades/entities/localidad.entity';
import { EscenariosController } from './controllers/escenarios.controller';
import { EscenariosService } from './services/escenarios.service';
import { ESCENARIOS_SERVICE } from './escenarios.tokens';

@Module({
  imports: [
    TypeOrmModule.forFeature([Escenario, Localidad]),
  ],
  controllers: [EscenariosController],
  providers: [
    {
      provide: ESCENARIOS_SERVICE,
      useClass: EscenariosService,
    },
  ],
  exports: [ESCENARIOS_SERVICE],
})
export class EscenariosModule {}