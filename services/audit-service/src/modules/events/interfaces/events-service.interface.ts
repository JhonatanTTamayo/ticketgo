import { CreateAuditEventDto } from '../dto/request/create-audit-event.dto';
import { AuditEventsQueryDto } from '../dto/request/audit-events-query.dto';
import {
  AuditEventResponseDto,
  AuditEventsPageResponseDto,
} from '../dto/response/audit-event-response.dto';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export interface IEventsService {
  record(dto: CreateAuditEventDto): Promise<AuditEventResponseDto>;
  list(query: AuditEventsQueryDto): Promise<AuditEventsPageResponseDto>;
  history(
    entidad: string,
    entidadId: string,
    paging: PaginationQueryDto,
  ): Promise<AuditEventsPageResponseDto>;
}
