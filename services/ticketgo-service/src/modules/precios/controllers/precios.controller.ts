import { Controller, Get, Put, Delete, Param, Body, Req, Inject, ParseUUIDPipe, HttpCode } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { EventoActor } from '../../eventos/interfaces/eventos-integraciones.interface';
import { PRECIOS_SERVICE } from '../precios.tokens';
import { IPreciosService } from '../interfaces/precios-service.interface';
import { DefinirPreciosInDto } from '../dto/request/definir-precios-in.dto';
@ApiTags('precios') @ApiBearerAuth() @Controller('eventos/:eventoId/precios')
export class PreciosController {
 constructor(@Inject(PRECIOS_SERVICE) private readonly service:IPreciosService){}
 @Put() definir(@Param('eventoId',ParseUUIDPipe) id:string,@Body() d:DefinirPreciosInDto,@Req() r:{user:EventoActor}){return this.service.definir(id,d,r.user);}
 @Get() consultar(@Param('eventoId',ParseUUIDPipe) id:string,@Req() r:{user:EventoActor}){return this.service.consultar(id,r.user);}
 @Delete(':localidadId') @HttpCode(204) quitar(@Param('eventoId',ParseUUIDPipe) id:string,@Param('localidadId',ParseUUIDPipe) l:string,@Req() r:{user:EventoActor}){return this.service.quitar(id,l,r.user);}
}
