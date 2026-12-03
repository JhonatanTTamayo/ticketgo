import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { AuditEventsQueryDto } from '../dto/request/audit-events-query.dto';
import { CreateAuditEventDto } from '../dto/request/create-audit-event.dto';
import {
  AuditEventResponseDto,
  AuditEventsPageResponseDto,
} from '../dto/response/audit-event-response.dto';
import { AuditEvent } from '../entities/audit-event.entity';
import type { IEventsService } from '../interfaces/events-service.interface';

type EventsFilter = Pick<
  AuditEventsQueryDto,
  'usuarioId' | 'servicioOrigen' | 'accion' | 'entidad'
> & {
  entidadId?: string;
  desde?: Date;
  hasta?: Date;
};

@Injectable()
export class EventsService implements IEventsService {
  constructor(
    @InjectRepository(AuditEvent)
    private readonly repository: Repository<AuditEvent>,
  ) {}

  async record(dto: CreateAuditEventDto): Promise<AuditEventResponseDto> {
    const event = this.repository.create({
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

    const saved = await this.repository.save(event);
    return this.toResponse(saved);
  }

  list(query: AuditEventsQueryDto): Promise<AuditEventsPageResponseDto> {
    const { page, limit, desde, hasta, ...equalities } = query;
    const from = desde ? new Date(desde) : undefined;
    const to = hasta ? new Date(hasta) : undefined;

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
    return this.fetchPage({ entidad, entidadId }, { page, limit }, 'ASC');
  }

  private async fetchPage(
    filter: EventsFilter,
    paging: { page: number; limit: number },
    order: 'ASC' | 'DESC',
  ): Promise<AuditEventsPageResponseDto> {
    const [events, total] = await this.repository.findAndCount({
      where: this.buildWhere(filter),
      order: { ocurridoEn: order, registradoEn: order },
      skip: (paging.page - 1) * paging.limit,
      take: paging.limit,
    });

    return {
      items: events.map((event) => this.toResponse(event)),
      total,
      ...paging,
    };
  }

  private buildWhere(filter: EventsFilter): FindOptionsWhere<AuditEvent> {
    const { desde, hasta, ...equalities } = filter;
    const where: FindOptionsWhere<AuditEvent> = Object.fromEntries(
      Object.entries(equalities).filter(([, value]) => value !== undefined),
    );

    if (desde && hasta) {
      where.ocurridoEn = Between(desde, hasta);
    } else if (desde) {
      where.ocurridoEn = MoreThanOrEqual(desde);
    } else if (hasta) {
      where.ocurridoEn = LessThanOrEqual(hasta);
    }

    return where;
  }

  private toResponse(event: AuditEvent): AuditEventResponseDto {
    return {
      id: event.id,
      tipo: event.tipo,
      servicioOrigen: event.servicioOrigen,
      usuarioId: event.usuarioId,
      usuarioEmail: event.usuarioEmail,
      rol: event.rol,
      ip: event.ip,
      accion: event.accion,
      metodo: event.metodo,
      ruta: event.ruta,
      codigoRespuesta: event.codigoRespuesta,
      entidad: event.entidad,
      entidadId: event.entidadId,
      estadoAnterior: event.estadoAnterior ?? null,
      estadoNuevo: event.estadoNuevo ?? null,
      ocurridoEn: event.ocurridoEn.toISOString(),
      registradoEn: event.registradoEn.toISOString(),
    };
  }
}