import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Validacion } from './entities/validacion.entity';
import { VALIDACION_SERVICE } from './tokens/validacion.tokens';
import { ValidacionesController } from './validaciones.controller';
import { ValidacionesService } from './validaciones.service';

@Module({
  imports: [TypeOrmModule.forFeature([Validacion])],
  controllers: [ValidacionesController],
  providers: [
    { provide: VALIDACION_SERVICE, useClass: ValidacionesService },
  ],
  exports: [VALIDACION_SERVICE],
})
export class ValidacionesModule {}