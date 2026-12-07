import type { EntityManager } from 'typeorm';
import type { CambioBoleteria } from '../../../contratos-ticketgo';
import type { PrecioEventoOut } from '../dto/response/evento-detalle-out.dto';

export interface IEventoPrecios {
  listar(eventoId: string, manager?: EntityManager): Promise<PrecioEventoOut[]>;
}

export interface IBoletaAnulacion {
  anularPorEvento(
    manager: EntityManager,
    eventoId: string,
  ): Promise<CambioBoleteria[]>;
}

export interface EventoActor {
  sub: string;
  rol: 'ADMIN' | 'ORGANIZADOR' | 'CLIENTE';
  email?: string;
  ip?: string;
}

export interface IEventoAuditoria {
  publicar(actor: EventoActor, anterior: unknown, nuevo: unknown): void;
}
