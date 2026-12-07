import { Controller, Get, Put, Delete, Param, Body, Req, Inject, ParseUUIDPipe, HttpCode } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOkResponse, ApiNoContentResponse } from '@nestjs/swagger';
import { Roles, Role } from '../../../integrations/local-security/security';
import { EventoActor } from '../../eventos/interfaces/eventos-integraciones.interface';
import { PRECIOS_SERVICE } from '../precios.tokens';
import { IPreciosService } from '../interfaces/precios-service.interface';
import { DefinirPreciosInDto } from '../dto/request/definir-precios-in.dto';
import { PrecioLocalidadOutDto } from '../dto/response/precio-localidad-out.dto';

@ApiTags('precios')
@ApiBearerAuth()
@Controller('eventos/:eventoId/precios')
export class PreciosController {
  constructor(@Inject(PRECIOS_SERVICE) private readonly service: IPreciosService) {}

  @Put()
  @Roles(Role.ADMIN, Role.ORGANIZADOR)
  @ApiOkResponse({ type: [PrecioLocalidadOutDto] })
  definir(
    @Param('eventoId', ParseUUIDPipe) id: string,
    @Body() dto: DefinirPreciosInDto,
    @Req() req: { user: EventoActor; ip?: string },
  ) {
    return this.service.definir(id, dto, { ...req.user, ip: req.ip });
  }

  @Get()
  @Roles(Role.ADMIN, Role.ORGANIZADOR, Role.CLIENTE)
  @ApiOkResponse({ type: [PrecioLocalidadOutDto] })
  consultar(
    @Param('eventoId', ParseUUIDPipe) id: string,
    @Req() req: { user: EventoActor },
  ) {
    return this.service.consultar(id, req.user);
  }

  @Delete(':localidadId')
  @Roles(Role.ADMIN, Role.ORGANIZADOR)
  @HttpCode(204)
  @ApiNoContentResponse()
  quitar(
    @Param('eventoId', ParseUUIDPipe) id: string,
    @Param('localidadId', ParseUUIDPipe) localidadId: string,
    @Req() req: { user: EventoActor; ip?: string },
  ) {
    return this.service.quitar(id, localidadId, { ...req.user, ip: req.ip });
  }
}
