import { Controller, Get, Inject, Param, ParseUUIDPipe, Patch, Query, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AutenticacionBoleteriaGuard, RolesBoleteria } from '../../autenticacion-boleteria.guard';
import { UsuarioActual } from '../../contratos-ticketgo';
import type { Actor } from '../../contratos-ticketgo';
import { BoletaInDto } from './dto/boleta-in.dto';
import { BoletaOutDto } from './dto/boleta-out.dto';
import { ListarMisBoletasInDto } from './dto/listar-mis-boletas-in.dto';
import type { BoletaService } from './interfaces/boleta-service.interface';
import { BOLETA_SERVICE } from './tokens/boleta.tokens';

@ApiTags('Boletas')
@ApiBearerAuth()
@UseGuards(AutenticacionBoleteriaGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
@Controller()
export class BoletasController {
  constructor(@Inject(BOLETA_SERVICE) private readonly boletas: BoletaService) {}

  @RolesBoleteria('CLIENTE')
  @Get('boletas/mias')
  @ApiOkResponse({ type: [BoletaOutDto] })
  listar(@UsuarioActual() actor: Actor, @Query() filtros: ListarMisBoletasInDto) {
    return this.boletas.listarDelCliente(actor, filtros);
  }

  @RolesBoleteria('CLIENTE', 'ADMIN')
  @Get('boletas/:id')
  @ApiOkResponse({ type: BoletaOutDto })
  consultar(@UsuarioActual() actor: Actor, @Param() entrada: BoletaInDto) {
    return this.boletas.consultar(actor, entrada.id);
  }

  @RolesBoleteria('ADMIN', 'ORGANIZADOR')
  @Get('eventos/:eventoId/boletas')
  @ApiOkResponse({ type: [BoletaOutDto] })
  listarEvento(@UsuarioActual() actor: Actor, @Param('eventoId', ParseUUIDPipe) eventoId: string) {
    return this.boletas.listarPorEvento(actor, eventoId);
  }

  @RolesBoleteria('ADMIN')
  @Patch('boletas/:id/anular')
  @ApiOkResponse({ type: BoletaOutDto })
  anular(@UsuarioActual() actor: Actor, @Param() entrada: BoletaInDto) {
    return this.boletas.anular(actor, entrada.id);
  }
}
