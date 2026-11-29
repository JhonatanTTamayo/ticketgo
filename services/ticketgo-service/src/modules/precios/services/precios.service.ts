import { Injectable, Inject, Optional, UnauthorizedException, ForbiddenException, NotFoundException, ConflictException, ServiceUnavailableException, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { EstadoEvento, Evento } from '../../eventos/entities/evento.entity';
import { EventoActor, IEventoPrecios } from '../../eventos/interfaces/eventos-integraciones.interface';
import { PRECIOS_REPOSITORY, BOLETA_CONTEO } from '../precios.tokens';
import { IPreciosRepository } from '../interfaces/precios-repository.interface';
import { IPreciosService, IPrecioLookup, IBoletaConteo } from '../interfaces/precios-service.interface';
import { DefinirPreciosInDto } from '../dto/request/definir-precios-in.dto';
import { PreciosMapper } from '../mappers/precios.mapper';
@Injectable() export class PreciosService implements IPreciosService, IPrecioLookup, IEventoPrecios {
 constructor(@Inject(PRECIOS_REPOSITORY) private readonly repo:IPreciosRepository,@Optional() @Inject(BOLETA_CONTEO) private readonly conteo?:IBoletaConteo){}
 private actor(a:EventoActor){if(!a?.sub)throw new UnauthorizedException();if(!['ADMIN','ORGANIZADOR','CLIENTE'].includes(a.rol))throw new ForbiddenException();}
 private async evento(id:string,m?:EntityManager){const e=await this.repo.evento(id,m);if(!e)throw new NotFoundException('Evento no encontrado');return e;}
 private editar(e:Evento,a:EventoActor){this.actor(a);if(a.rol==='CLIENTE'||(a.rol==='ORGANIZADOR'&&a.sub!==e.organizadorId))throw new ForbiddenException(); // D7: solo borradores.
 if(e.estado!==EstadoEvento.BORRADOR)throw new ConflictException('Evento no esta en borrador');}
 async listar(id:string,m?:EntityManager){const e=await this.evento(id,m);const rows=await this.repo.listar(id,m);if(!rows.length)return [];if(e.estado!==EstadoEvento.BORRADOR&&!this.conteo)throw new ServiceUnavailableException('Conteo de boletas pendiente');const counts:Record<string,number>=e.estado===EstadoEvento.BORRADOR?{}:await this.conteo!.contarVendidasPorLocalidad(id,m);return rows.map(p=>PreciosMapper.salida(p,counts[p.localidadId]??0));}
 async consultar(id:string,a:EventoActor){this.actor(a);const e=await this.evento(id);if(a.rol==='CLIENTE'&&e.estado!==EstadoEvento.PUBLICADO)throw new NotFoundException();return this.listar(id);}
 async definir(id:string,d:DefinirPreciosInDto,a:EventoActor){return this.repo.transaccion(async m=>{const e=await this.evento(id,m);this.editar(e,a);if(!d.precios?.length||new Set(d.precios.map(p=>p.localidadId)).size!==d.precios.length)throw new BadRequestException('Precios vacios o repetidos');const actuales=await this.repo.listar(id,m);for(const p of d.precios){const l=await this.repo.localidad(p.localidadId,m); // La localidad debe pertenecer al escenario.
 if(!l||l.escenarioId!==e.escenarioId)throw new ConflictException('Localidad no pertenece al escenario');if(!Number.isFinite(p.precio)||p.precio<=0||p.precio>9999999999.99||Number(p.precio.toFixed(2))!==p.precio)throw new BadRequestException('Precio invalido');const previo=actuales.find(x=>x.localidadId===p.localidadId);await this.repo.guardar({id:previo?.id,eventoId:id,localidadId:p.localidadId,precio:p.precio.toFixed(2)},m);}for(const p of actuales)if(!d.precios.some(x=>x.localidadId===p.localidadId))await this.repo.eliminar(p.id,m);return this.listar(id,m);});}
 async quitar(id:string,l:string,a:EventoActor){await this.repo.transaccion(async m=>{this.editar(await this.evento(id,m),a);const p=(await this.repo.listar(id,m)).find(x=>x.localidadId===l);if(!p)throw new NotFoundException('Precio no encontrado');await this.repo.eliminar(p.id,m);});}
 async obtenerConBloqueo(id:string,ids:string[],m:EntityManager){const rows=await this.repo.bloquear(id,ids,m);if(rows.length!==new Set(ids).size)throw new ConflictException('Localidad sin precio');return Promise.all(rows.map(async p=>{const l=await this.repo.localidad(p.localidadId,m);if(!l)throw new ConflictException('Localidad inexistente');return {localidadId:p.localidadId,precio:Number(p.precio),capacidad:l.capacidad};}));}
}
