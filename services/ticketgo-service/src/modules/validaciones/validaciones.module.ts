import { Module } from '@nestjs/common';
import { AutenticacionBoleteriaGuard } from '../../autenticacion-boleteria.guard';
import { ValidacionesController } from './validaciones.controller';
import { ValidacionesService } from './validaciones.service';
import { VALIDACION_SERVICE } from './tokens/validacion.tokens';

@Module({
  controllers: [ValidacionesController],
  providers: [
    AutenticacionBoleteriaGuard,
    { provide: VALIDACION_SERVICE, useClass: ValidacionesService },
  ],
  exports: [VALIDACION_SERVICE],
})
export class ValidacionesModule {}
