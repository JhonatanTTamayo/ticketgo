import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IngestKeyGuard } from '../../common/guards/ingest-key.guard';
import { EventsController } from './controllers/events.controller';
import { AuditEvent } from './entities/audit-event.entity';
import { EVENTS_REPOSITORY, EVENTS_SERVICE } from './events.tokens';
import { EventsTypeOrmRepository } from './repositories/events.typeorm.repository';
import { EventsService } from './services/events.service';

@Module({
  imports: [TypeOrmModule.forFeature([AuditEvent])],
  controllers: [EventsController],
  providers: [
    IngestKeyGuard,
    { provide: EVENTS_REPOSITORY, useClass: EventsTypeOrmRepository },
    { provide: EVENTS_SERVICE, useClass: EventsService },
  ],
})
export class EventsModule {}
