import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BoletasController } from './boletas.controller';
import { BoletasService } from './boletas.service';
import { Boleta } from './entities/boleta.entity';
import { BOLETA_SERVICE } from './tokens/boleta.tokens';

@Module({
  imports: [TypeOrmModule.forFeature([Boleta])],
  controllers: [BoletasController],
  providers: [
    { provide: BOLETA_SERVICE, useClass: BoletasService },
  ],
  exports: [BOLETA_SERVICE],
})
export class BoletasModule {}