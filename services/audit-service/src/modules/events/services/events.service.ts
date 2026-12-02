import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { AuditEventsQueryDto } from '../dto/request/audit-events-query.dto';
import { CreateAuditEventDto } from '../dto/request/create-audit-event.dto';
import {
  AuditEventResponseDto,
  AuditEventsPageResponseDto,
} from '../dto/response/audit-event-response.dto';
import { EVENTS_REPOSITORY } from '../events.tokens';
import type {
  EventsFilter,
  IEventsRepository,
} from '../interfaces/events-repository.interface';
import { IEventsService } from '../interfaces/events-service.interface';
import { toAuditEventResponse } from '../mappers/events.mapper';

@Injectable()
export class EventsService implements IEventsService {
  constructor(
    @Inject(EVENTS_REPOSITORY) private readonly repository: IEventsRepository,
  ) {}

  async record(dto: CreateAuditEventDto): Promise<AuditEventResponseDto> {
    const saved = await this.repository.create({
      tipo: dto.tipo,
      servicioOrigen: dto.servicioOrigen,
      usuarioId: dto.usuarioId ?? null,
      usuarioEmail: dto.usuarioEmail ?? null,
      rol: dto.rol ?? null,
      ip: dto.ip ?? null,
      accion: dto.accion,
      metodo: dto.metodo ?? null,
      ruta: dto.ruta ?? null,
      codigoRespuesta: dto.codigoRespuesta ?? null,
      entidad: dto.entidad ?? null,
      entidadId: dto.entidadId ?? null,
      estadoAnterior: dto.estadoAnterior ?? null,
      estadoNuevo: dto.estadoNuevo ?? null,
      ocurridoEn: new Date(dto.ocurridoEn),
    });
    return toAuditEventResponse(saved);
  }

  list(query: AuditEventsQueryDto): Promise<AuditEventsPageResponseDto> {
    const { page, limit, desde, hasta, ...equalities } = query;
    const from = desde ? new Date(desde) : undefined;
    const to = hasta ? new Date(hasta) : undefined;
    // Un rango invertido devolvería siempre vacío y confundiría a quien consulta.
    if (from && to && from > to) {
      throw new BadRequestException('"desde" no puede ser posterior a "hasta"');
    }
    const filter: EventsFilter = { ...equalities, desde: from, hasta: to };
    return this.fetchPage(filter, { page, limit }, 'DESC');
  }

  history(
    entidad: string,
    entidadId: string,
    { page, limit }: PaginationQueryDto,
  ): Promise<AuditEventsPageResponseDto> {
    // El historial se lee de más antiguo a más reciente para seguir la vida del registro.
    return this.fetchPage({ entidad, entidadId }, { page, limit }, 'ASC');
  }

  private async fetchPage(
    filter: EventsFilter,
    paging: { page: number; limit: number },
    order: 'ASC' | 'DESC',
  ): Promise<AuditEventsPageResponseDto> {
    const [events, total] = await this.repository.findPage(filter, paging, order);
    return { items: events.map(toAuditEventResponse), total, ...paging };
  }
}
