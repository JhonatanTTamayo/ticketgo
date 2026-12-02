import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { ErrorResponseDto } from '../../../common/dto/error-response.dto';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Role } from '../../../common/enums/role.enum';
import {
  INGEST_KEY_HEADER,
  IngestKeyGuard,
} from '../../../common/guards/ingest-key.guard';
import { AuditEventsQueryDto } from '../dto/request/audit-events-query.dto';
import { CreateAuditEventDto } from '../dto/request/create-audit-event.dto';
import {
  AuditEventResponseDto,
  AuditEventsPageResponseDto,
} from '../dto/response/audit-event-response.dto';
import { EVENTS_SERVICE } from '../events.tokens';
import type { IEventsService } from '../interfaces/events-service.interface';

@ApiTags('audit')
@Controller('events')
export class EventsController {
  constructor(
    @Inject(EVENTS_SERVICE) private readonly eventsService: IEventsService,
  ) {}

  // Uso interno (Gateway y negocio). No usa JWT sino la clave compartida.
  @Public()
  @UseGuards(IngestKeyGuard)
  @Post()
  @ApiHeader({ name: INGEST_KEY_HEADER, required: true })
  @ApiCreatedResponse({ type: AuditEventResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  record(@Body() dto: CreateAuditEventDto): Promise<AuditEventResponseDto> {
    return this.eventsService.record(dto);
  }

  @Roles(Role.ADMIN)
  @Get()
  @ApiBearerAuth()
  @ApiOkResponse({ type: AuditEventsPageResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  list(@Query() query: AuditEventsQueryDto): Promise<AuditEventsPageResponseDto> {
    return this.eventsService.list(query);
  }

  @Roles(Role.ADMIN)
  @Get('history/:entidad/:entidadId')
  @ApiBearerAuth()
  @ApiOkResponse({ type: AuditEventsPageResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  history(
    @Param('entidad') entidad: string,
    @Param('entidadId') entidadId: string,
    @Query() paging: PaginationQueryDto,
  ): Promise<AuditEventsPageResponseDto> {
    return this.eventsService.history(entidad, entidadId, paging);
  }
}
