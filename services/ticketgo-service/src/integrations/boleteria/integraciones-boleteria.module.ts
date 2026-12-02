import { Global, Module } from '@nestjs/common';
import {
  EVENTOS_BOLETERIA,
  PUBLICADOR_BOLETERIA,
} from '../../contratos-ticketgo';
import { AUDIT_PUBLISHER } from '../../modules/escenarios/interfaces/operacion.interface';
import { EVENTO_AUDITORIA } from '../../modules/eventos/eventos.tokens';
import { BOLETA_CONTEO } from '../../modules/precios/precios.tokens';
import { AuditoriaBoleteria } from './auditoria-boleteria';
import { EventosBoleteriaTypeOrm } from './eventos-boleteria';

@Global()
@Module({
  providers: [
    EventosBoleteriaTypeOrm,
    AuditoriaBoleteria,
    { provide: EVENTOS_BOLETERIA, useExisting: EventosBoleteriaTypeOrm },
    { provide: BOLETA_CONTEO, useExisting: EventosBoleteriaTypeOrm },
    { provide: PUBLICADOR_BOLETERIA, useExisting: AuditoriaBoleteria },
    { provide: AUDIT_PUBLISHER, useExisting: AuditoriaBoleteria },
    { provide: EVENTO_AUDITORIA, useExisting: AuditoriaBoleteria },
  ],
  exports: [
    EVENTOS_BOLETERIA,
    BOLETA_CONTEO,
    PUBLICADOR_BOLETERIA,
    AUDIT_PUBLISHER,
    EVENTO_AUDITORIA,
  ],
})
export class IntegracionesBoleteriaModule {}