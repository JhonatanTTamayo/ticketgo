import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';
import { AuditEvent } from '../entities/audit-event.entity';
import type {
  EventsFilter,
  IEventsRepository,
  PageRequest,
} from '../interfaces/events-repository.interface';

@Injectable()
export class EventsTypeOrmRepository implements IEventsRepository {
  constructor(
    @InjectRepository(AuditEvent) private readonly repo: Repository<AuditEvent>,
  ) {}

  create(data: Partial<AuditEvent>): Promise<AuditEvent> {
    return this.repo.save(this.repo.create(data));
  }

  findPage(
    filter: EventsFilter,
    { page, limit }: PageRequest,
    order: 'ASC' | 'DESC',
  ): Promise<[AuditEvent[], number]> {
    return this.repo.findAndCount({
      where: this.buildWhere(filter),
      order: { ocurridoEn: order, registradoEn: order },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  private buildWhere(filter: EventsFilter): FindOptionsWhere<AuditEvent> {
    const { desde, hasta, ...equalities } = filter;
    const where: FindOptionsWhere<AuditEvent> = Object.fromEntries(
      Object.entries(equalities).filter(([, value]) => value !== undefined),
    );

    if (desde && hasta) where.ocurridoEn = Between(desde, hasta);
    else if (desde) where.ocurridoEn = MoreThanOrEqual(desde);
    else if (hasta) where.ocurridoEn = LessThanOrEqual(hasta);

    return where;
  }
}