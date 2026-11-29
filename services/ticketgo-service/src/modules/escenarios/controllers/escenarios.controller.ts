import { Controller, Get, Post, Patch, Delete, Body, Param, Query, Inject, ParseUUIDPipe, HttpCode, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOkResponse, ApiCreatedResponse } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Role } from '../../../common/enums/role.enum';
import { Actor } from '../../escenarios/interfaces/operacion.interface';
import { PaginacionInDto } from '../../escenarios/dto/request/paginacion-in.dto';
import { ESCENARIOS_SERVICE } from '../escenarios.tokens';
import { IEscenariosService } from '../interfaces/escenarios-service.interface';
import { EscenarioInDto } from '../dto/request/escenario-in.dto';
import { ActualizarEscenarioInDto } from '../dto/request/actualizar-escenario-in.dto';
import { EscenarioOutDto } from '../dto/response/escenario-out.dto';
@ApiTags('escenarios') @ApiBearerAuth() @Controller('escenarios')
export class EscenariosController {
 constructor(@Inject(ESCENARIOS_SERVICE) private readonly service:IEscenariosService) {}
 @Post() @Roles(Role.ADMIN) @ApiCreatedResponse({type:EscenarioOutDto})
 crear(@Body() dto:EscenarioInDto,@CurrentUser() user:Actor,@Req() req:{ip?:string}) {return this.service.crear(dto,{...user,ip:req.ip});}
 @Get() @Roles(Role.ADMIN,Role.ORGANIZADOR,Role.CLIENTE)
 listar(@Query() q:PaginacionInDto) {return this.service.listar(q.page,q.limit);}
 @Get(':id') @Roles(Role.ADMIN,Role.ORGANIZADOR,Role.CLIENTE) obtener(@Param('id',ParseUUIDPipe) id:string) {return this.service.obtener(id);}
 @Patch(':id') @Roles(Role.ADMIN) @ApiOkResponse({type:EscenarioOutDto})
 actualizar(@Param('id',ParseUUIDPipe) id:string,@Body() dto:ActualizarEscenarioInDto,@CurrentUser() user:Actor,@Req() req:{ip?:string}) {return this.service.actualizar(id,dto,{...user,ip:req.ip});}
 @Delete(':id') @Roles(Role.ADMIN) @HttpCode(204)
 eliminar(@Param('id',ParseUUIDPipe) id:string,@CurrentUser() user:Actor,@Req() req:{ip?:string}) {return this.service.eliminar(id,{...user,ip:req.ip});}
}
