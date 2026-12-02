import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BoletasModule } from '../boletas/boletas.module';
import { ComprasController } from './compras.controller';
import { ComprasService } from './compras.service';
import { Compra } from './entities/compra.entity';
import { COMPRA_SERVICE } from './tokens/compra.tokens';

@Module({
  imports: [TypeOrmModule.forFeature([Compra]), BoletasModule],
  controllers: [ComprasController],
  providers: [
    { provide: COMPRA_SERVICE, useClass: ComprasService },
  ],
  exports: [COMPRA_SERVICE],
})
export class ComprasModule {}