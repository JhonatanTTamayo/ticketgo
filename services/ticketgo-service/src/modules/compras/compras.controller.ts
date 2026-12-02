import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AutenticacionBoleteriaGuard, RolesBoleteria } from '../../autenticacion-boleteria.guard';
import { UsuarioActual } from '../../contratos-ticketgo';
import type { Actor } from '../../contratos-ticketgo';
import { CompraInDto } from './dto/compra-in.dto';
import { CompraOutDto } from './dto/compra-out.dto';
import type { CompraService } from './interfaces/compra-service.interface';
import { COMPRA_SERVICE } from './tokens/compra.tokens';

@ApiTags('Compras')
@ApiBearerAuth()
@UseGuards(AutenticacionBoleteriaGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
@Controller('compras')
export class ComprasController {
  constructor(@Inject(COMPRA_SERVICE) private readonly compras: CompraService) {}

  @RolesBoleteria('CLIENTE')
  @Post()
  @ApiCreatedResponse({ type: CompraOutDto })
  comprar(@UsuarioActual() actor: Actor, @Body() dto: CompraInDto) {
    return this.compras.comprar(actor, dto);
  }

  @RolesBoleteria('CLIENTE')
  @Get('mias')
  @ApiOkResponse({ type: [CompraOutDto] })
  listarMias(@UsuarioActual() actor: Actor) {
    return this.compras.listarDelCliente(actor);
  }

  @RolesBoleteria('ADMIN')
  @Get()
  @ApiOkResponse({ type: [CompraOutDto] })
  listarTodas(@UsuarioActual() actor: Actor) {
    return this.compras.listarTodas(actor);
  }

  @RolesBoleteria('CLIENTE', 'ADMIN')
  @Get(':id')
  @ApiOkResponse({ type: CompraOutDto })
  consultar(@UsuarioActual() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
    return this.compras.consultar(actor, id);
  }
}
