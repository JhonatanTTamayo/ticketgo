import { Controller, Get, Post, Patch, Delete, Body, Param, Query, Inject, ParseUUIDPipe, HttpCode, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOkResponse, ApiCreatedResponse } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Role } from '../../../common/enums/role.enum';
import { Actor } from '../../escenarios/interfaces/operacion.interface';
import { PaginacionInDto } from '../../escenarios/dto/request/paginacion-in.dto';
import { LOCALIDADES_SERVICE } from '../localidades.tokens';
import { ILocalidadesService } from '../interfaces/localidades-service.interface';
import { LocalidadInDto } from '../dto/request/localidad-in.dto';
import { ActualizarLocalidadInDto } from '../dto/request/actualizar-localidad-in.dto';
import { LocalidadOutDto } from '../dto/response/localidad-out.dto';
@ApiTags('localidades') @ApiBearerAuth() @Controller()
export class LocalidadesController {
 constructor(@Inject(LOCALIDADES_SERVICE) private readonly service:ILocalidadesService) {}
 @Post('escenarios/:escenarioId/localidades') @Roles(Role.ADMIN) @ApiCreatedResponse({type:LocalidadOutDto})
 crear(@Param('escenarioId',ParseUUIDPipe) escenarioId:string,@Body() dto:LocalidadInDto,@CurrentUser() user:Actor,@Req() req:{ip?:string}) {return this.service.crear(escenarioId,dto,{...user,ip:req.ip});}
 @Get('escenarios/:escenarioId/localidades') @Roles(Role.ADMIN,Role.ORGANIZADOR,Role.CLIENTE)
 listar(@Param('escenarioId',ParseUUIDPipe) escenarioId:string,@Query() q:PaginacionInDto) {return this.service.listar(escenarioId,q.page,q.limit);}
 
 @Patch('localidades/:id') @Roles(Role.ADMIN) @ApiOkResponse({type:LocalidadOutDto})
 actualizar(@Param('id',ParseUUIDPipe) id:string,@Body() dto:ActualizarLocalidadInDto,@CurrentUser() user:Actor,@Req() req:{ip?:string}) {return this.service.actualizar(id,dto,{...user,ip:req.ip});}
 @Delete('localidades/:id') @Roles(Role.ADMIN) @HttpCode(204)
 eliminar(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:Actor,@Req() req:{ip?:string}) {return this.service.eliminar(id,{...user,ip:req.ip});}
}
