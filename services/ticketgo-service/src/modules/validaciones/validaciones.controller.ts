import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AutenticacionBoleteriaGuard, RolesBoleteria } from '../../autenticacion-boleteria.guard';
import { UsuarioActual } from '../../contratos-ticketgo';
import type { Actor } from '../../contratos-ticketgo';
import { ValidacionInDto } from './dto/validacion-in.dto';
import { ValidacionOutDto } from './dto/validacion-out.dto';
import type { ValidacionService } from './interfaces/validacion-service.interface';
import { VALIDACION_SERVICE } from './tokens/validacion.tokens';

@ApiTags('Validaciones')
@ApiBearerAuth()
@UseGuards(AutenticacionBoleteriaGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
@Controller()
export class ValidacionesController {
  constructor(@Inject(VALIDACION_SERVICE) private readonly validaciones: ValidacionService) {}

  @RolesBoleteria('ADMIN', 'ORGANIZADOR')
  @Post('validaciones')
  @ApiCreatedResponse({ type: ValidacionOutDto })
  validar(@UsuarioActual() actor: Actor, @Body() dto: ValidacionInDto) {
    return this.validaciones.validar(actor, dto);
  }

  @RolesBoleteria('ADMIN', 'ORGANIZADOR')
  @Get('eventos/:eventoId/validaciones')
  @ApiOkResponse({ type: [ValidacionOutDto] })
  listar(@UsuarioActual() actor: Actor, @Param('eventoId', ParseUUIDPipe) eventoId: string) {
    return this.validaciones.listarPorEvento(actor, eventoId);
  }
}
