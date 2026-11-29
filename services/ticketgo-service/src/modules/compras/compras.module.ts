import { Module } from '@nestjs/common';
import { AutenticacionBoleteriaGuard } from '../../autenticacion-boleteria.guard';
import { BoletasModule } from '../boletas/boletas.module';
import { ComprasController } from './compras.controller';
import { ComprasService } from './compras.service';
import { COMPRA_SERVICE } from './tokens/compra.tokens';

@Module({
  imports: [BoletasModule],
  controllers: [ComprasController],
  providers: [
    AutenticacionBoleteriaGuard,
    { provide: COMPRA_SERVICE, useClass: ComprasService },
  ],
  exports: [COMPRA_SERVICE],
})
export class ComprasModule {}
