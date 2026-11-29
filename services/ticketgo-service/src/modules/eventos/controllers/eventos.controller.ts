import { Controller, Get, Post, Patch, Body, Param, Query, Inject, Req, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { EVENTOS_SERVICE } from '../eventos.tokens';
import { IEventosService } from '../interfaces/eventos-service.interface';
import { EventoActor } from '../interfaces/eventos-integraciones.interface';
import { EventoInDto } from '../dto/request/evento-in.dto';
import { ActualizarEventoInDto } from '../dto/request/actualizar-evento-in.dto';
import { EventosQueryInDto } from '../dto/request/eventos-query-in.dto';
// req.user debe provenir exclusivamente del guard JWT del equipo.
@ApiTags('eventos') @ApiBearerAuth() @Controller('eventos')
export class EventosController {
 constructor(@Inject(EVENTOS_SERVICE) private readonly service:IEventosService){}
 @Post() crear(@Body() d:EventoInDto,@Req() r:{user:EventoActor}){return this.service.crear(d,r.user);}
 @Get() listar(@Query() q:EventosQueryInDto,@Req() r:{user:EventoActor}){return this.service.listar(q,r.user);}
 @Get(':id') obtener(@Param('id',ParseUUIDPipe) id:string,@Req() r:{user:EventoActor}){return this.service.obtener(id,r.user);}
 @Patch(':id') actualizar(@Param('id',ParseUUIDPipe) id:string,@Body() d:ActualizarEventoInDto,@Req() r:{user:EventoActor}){return this.service.actualizar(id,d,r.user);}
 @Patch(':id/publicar') publicar(@Param('id',ParseUUIDPipe) id:string,@Req() r:{user:EventoActor}){return this.service.publicar(id,r.user);}
 @Patch(':id/cancelar') cancelar(@Param('id',ParseUUIDPipe) id:string,@Req() r:{user:EventoActor}){return this.service.cancelar(id,r.user);}
}
