import { AuditAction, AuditEvent } from '../entities/audit-event.entity';

export interface EventsFilter {
  usuarioId?: string;
  servicioOrigen?: string;
  accion?: AuditAction;
  entidad?: string;
  entidadId?: string;
  desde?: Date;
  hasta?: Date;
}

export interface PageRequest {
  page: number;
  limit: number;
}

// A propósito no hay update ni delete: los registros de auditoría solo se crean y se leen.
export interface IEventsRepository {
  create(data: Partial<AuditEvent>): Promise<AuditEvent>;
  findPage(
    filter: EventsFilter,
    paging: PageRequest,
    order: 'ASC' | 'DESC',
  ): Promise<[AuditEvent[], number]>;
}
