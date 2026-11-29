import { Module } from '@nestjs/common';
import { AutenticacionBoleteriaGuard } from '../../autenticacion-boleteria.guard';
import { BoletasController } from './boletas.controller';
import { BoletasService } from './boletas.service';
import { BOLETA_SERVICE } from './tokens/boleta.tokens';

@Module({
  controllers: [BoletasController],
  providers: [
    AutenticacionBoleteriaGuard,
    { provide: BOLETA_SERVICE, useClass: BoletasService },
  ],
  exports: [BOLETA_SERVICE],
})
export class BoletasModule {}
