import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  Actor,
  CambioBoleteria,
  PublicadorBoleteria,
} from '../../contratos-ticketgo';
import type {
  Cambio,
  IAuditPublisher,
} from '../../modules/escenarios/interfaces/operacion.interface';
import type {
  EventoActor,
  IEventoAuditoria,
} from '../../modules/eventos/interfaces/eventos-integraciones.interface';

@Injectable()
export class AuditoriaBoleteria
  implements PublicadorBoleteria, IAuditPublisher, IEventoAuditoria
{
  private readonly logger = new Logger(AuditoriaBoleteria.name);

  constructor(private readonly config: ConfigService) {}

  publicar(actor: Actor, cambios: CambioBoleteria[]): Promise<void>;
  publicar(actor: EventoActor, anterior: unknown, nuevo: unknown): void;
  publicar(actor: Actor | EventoActor, cambios: unknown, nuevo?: unknown) {
    if ('sub' in actor) {
      if (typeof nuevo !== 'object' || !nuevo || !('id' in nuevo)) return;

      this.publishChange({
        tipo: 'CHANGE',
        servicioOrigen: 'ticketgo',
        usuarioId: actor.sub,
        rol: actor.rol,
        accion: cambios ? 'UPDATE' : 'CREATE',
        entidad: 'Evento',
        entidadId: String(nuevo.id),
        estadoAnterior: cambios,
        estadoNuevo: nuevo,
        ocurridoEn: new Date().toISOString(),
      });
      return;
    }

    return this.enviarCambios(actor, cambios as CambioBoleteria[]);
  }

  publishChange(cambio: Cambio): void {
    void this.enviar(cambio).catch(() => {
      this.logger.warn('No se pudo registrar el cambio en Auditoría');
    });
  }

  private async enviarCambios(actor: Actor, cambios: CambioBoleteria[]): Promise<void> {
    const resultados = await Promise.allSettled(
      cambios.map(cambio => this.enviar({
        ...cambio,
        tipo: 'CHANGE',
        servicioOrigen: 'ticketgo',
        usuarioId: actor.id,
        rol: actor.rol,
        ip: actor.ip,
        ocurridoEn: new Date().toISOString(),
      })),
    );

    if (resultados.some(resultado => resultado.status === 'rejected')) {
      throw new Error('Auditoría no recibió todos los cambios');
    }
  }

  private async enviar(cambio: Cambio): Promise<void> {
    const url = this.config.get<string>('AUDIT_SERVICE_URL');
    const clave = this.config.get<string>('AUDIT_INGEST_KEY');
    if (!url || !clave) return;

    const respuesta = await fetch(new URL('/api/audit/events', url), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-audit-key': clave,
      },
      body: JSON.stringify(cambio),
      signal: AbortSignal.timeout(2000),
    });

    await respuesta.body?.cancel();
    if (!respuesta.ok) throw new Error('Auditoría rechazó el cambio');
  }
}