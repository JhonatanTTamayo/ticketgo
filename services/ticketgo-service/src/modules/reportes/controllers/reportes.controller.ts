import { Controller, Get, Inject, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser, Role, Roles } from '../../../integrations/local-security/security';
import { ReportesQueryInDto } from '../dto/request/reportes-query-in.dto';
import {
  AsistenciaEventoOutDto,
  OcupacionEventoOutDto,
  ResumenEventosOutDto,
  VentasEventoOutDto,
} from '../dto/response/reportes-out.dto';
import type {
  IReportesService,
  UsuarioReporte,
} from '../interfaces/reportes-service.interface';
import { REPORTES_SERVICE } from '../reportes.tokens';

@ApiTags('reportes')
@ApiBearerAuth()
@ApiUnauthorizedResponse()
@ApiForbiddenResponse()
@Roles(Role.ADMIN, Role.ORGANIZADOR)
@Controller('reportes')
export class ReportesController {
  constructor(
    @Inject(REPORTES_SERVICE) private readonly reportesService: IReportesService,
  ) {}

  @Get('eventos')
  @ApiOkResponse({ type: ResumenEventosOutDto })
  resumen(
    @Query() query: ReportesQueryInDto,
    @CurrentUser() usuario: UsuarioReporte,
  ): Promise<ResumenEventosOutDto> {
    return this.reportesService.resumen(query, usuario);
  }

  @Get('eventos/:eventoId/ventas')
  @ApiOkResponse({ type: VentasEventoOutDto })
  @ApiNotFoundResponse()
  ventas(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
    @CurrentUser() usuario: UsuarioReporte,
  ): Promise<VentasEventoOutDto> {
    return this.reportesService.ventas(eventoId, usuario);
  }

  @Get('eventos/:eventoId/ocupacion')
  @ApiOkResponse({ type: OcupacionEventoOutDto })
  @ApiNotFoundResponse()
  ocupacion(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
    @CurrentUser() usuario: UsuarioReporte,
  ): Promise<OcupacionEventoOutDto> {
    return this.reportesService.ocupacion(eventoId, usuario);
  }

  @Get('eventos/:eventoId/asistencia')
  @ApiOkResponse({ type: AsistenciaEventoOutDto })
  @ApiNotFoundResponse()
  asistencia(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
    @CurrentUser() usuario: UsuarioReporte,
  ): Promise<AsistenciaEventoOutDto> {
    return this.reportesService.asistencia(eventoId, usuario);
  }
}
