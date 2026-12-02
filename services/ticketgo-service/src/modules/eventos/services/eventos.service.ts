import { PUBLICADOR_BOLETERIA, publicarCambios } from '../../../contratos-ticketgo';
import type { PublicadorBoleteria } from '../../../contratos-ticketgo';
import { Injectable, Inject, Optional, ConflictException, NotFoundException, ForbiddenException, UnauthorizedException, ServiceUnavailableException, BadRequestException, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Evento, EstadoEvento } from '../entities/evento.entity';
import { EVENTOS_REPOSITORY, EVENTO_PRECIOS, BOLETA_ANULACION, EVENTO_AUDITORIA } from '../eventos.tokens';
import { IEventosRepository } from '../interfaces/eventos-repository.interface';
import { IEventoPrecios, IBoletaAnulacion, IEventoAuditoria, EventoActor } from '../interfaces/eventos-integraciones.interface';
import { IEventosService } from '../interfaces/eventos-service.interface';
import { EventoInDto } from '../dto/request/evento-in.dto';
import { ActualizarEventoInDto } from '../dto/request/actualizar-evento-in.dto';
import { EventosQueryInDto } from '../dto/request/eventos-query-in.dto';
import { EventosMapper } from '../mappers/eventos.mapper';
@Injectable()
export class EventosService implements IEventosService {
 private readonly logger=new Logger(EventosService.name);
 constructor(@Inject(EVENTOS_REPOSITORY) private readonly repo:IEventosRepository,
 @Optional() @Inject(EVENTO_PRECIOS) private readonly precios?:IEventoPrecios,
 @Optional() @Inject(BOLETA_ANULACION) private readonly boletas?:IBoletaAnulacion,
 @Optional() @Inject(EVENTO_AUDITORIA) private readonly auditoria?:IEventoAuditoria,
 @Optional() @Inject(PUBLICADOR_BOLETERIA) private readonly auditoriaBoletas?:PublicadorBoleteria){}
 private actor(a:EventoActor){if(!a?.sub)throw new UnauthorizedException();if(!['ADMIN','ORGANIZADOR','CLIENTE'].includes(a.rol))throw new ForbiddenException();}
 private escritura(a:EventoActor,e?:Evento){this.actor(a);if(a.rol==='CLIENTE'||(a.rol==='ORGANIZADOR'&&e&&e.organizadorId!==a.sub))throw new ForbiddenException();}
 private futura(v:Date){if(!Number.isFinite(v.getTime())||v<=new Date())throw new ConflictException('La fecha debe ser futura');}
 private borrador(e:Evento){if(e.estado!==EstadoEvento.BORRADOR)throw new ConflictException('Solo se modifica un borrador');}
 private async buscar(id:string,m?:EntityManager){const e=await this.repo.buscar(id,m);if(!e)throw new NotFoundException('Evento no encontrado');return e;}
 private async escenario(id:string,m?:EntityManager){const e=await this.repo.escenario(id,m);if(!e)throw new NotFoundException('Escenario no encontrado');return e;}
 private async salida(e:Evento,m?:EntityManager){return EventosMapper.salida(e,await this.escenario(e.escenarioId,m));}
 private auditar(a:EventoActor,antes:unknown,despues:unknown){try{if(this.auditoria)this.auditoria.publicar(a,antes,despues);else this.logger.warn('Auditoria pendiente de integracion');}catch{this.logger.warn('No se pudo publicar auditoria');}}
 async crear(d:EventoInDto,a:EventoActor){this.escritura(a);const fechaHora=new Date(d.fechaHora);this.futura(fechaHora);const out=await this.repo.transaccion(async m=>{await this.escenario(d.escenarioId,m);return this.salida(await this.repo.guardar({...d,fechaHora,descripcion:d.descripcion??null,organizadorId:a.sub,estado:EstadoEvento.BORRADOR,publicadoEn:null,canceladoEn:null},m),m);});this.auditar(a,null,out);return out;}
 async listar(q:EventosQueryInDto,a:EventoActor){this.actor(a);if(q.desde&&q.hasta&&new Date(q.desde)>new Date(q.hasta))throw new BadRequestException('Rango invalido');const query={...q,estado:a.rol==='CLIENTE'?EstadoEvento.PUBLICADO:q.estado};const [rows,total]=await this.repo.listar(query);return {data:await Promise.all(rows.map(e=>this.salida(e))),total,page:q.page,limit:q.limit,totalPages:Math.ceil(total/q.limit)};}
 async obtener(id:string,a:EventoActor){this.actor(a);const e=await this.buscar(id);if(a.rol==='CLIENTE'&&e.estado!==EstadoEvento.PUBLICADO)throw new NotFoundException();if(!this.precios)throw new ServiceUnavailableException('Integracion de precios pendiente');return {...await this.salida(e),precios:await this.precios.listar(id)};}
 async actualizar(id:string,d:ActualizarEventoInDto,a:EventoActor){const [antes,out]=await this.repo.transaccion(async m=>{const e=await this.buscar(id,m);this.escritura(a,e);this.borrador(e);const antes=await this.salida(e,m);const fechaHora=d.fechaHora===undefined?e.fechaHora:new Date(d.fechaHora);this.futura(fechaHora);if(d.escenarioId!==undefined&&d.escenarioId!==e.escenarioId){await this.escenario(d.escenarioId,m);if(!this.precios)throw new ServiceUnavailableException('Integracion de precios pendiente');if((await this.precios.listar(id,m)).length)throw new ConflictException('Retire los precios antes de cambiar escenario');}return [antes,await this.salida(await this.repo.guardar({...e,...d,fechaHora},m),m)] as const;});this.auditar(a,antes,out);return out;}
 async publicar(id:string,a:EventoActor){const [antes,out]=await this.repo.transaccion(async m=>{const e=await this.buscar(id,m);this.escritura(a,e);this.borrador(e);this.futura(e.fechaHora); // D7: requiere fecha futura y al menos un precio.
 if(!this.precios)throw new ServiceUnavailableException('Integracion de precios pendiente');if(!(await this.precios.listar(id,m)).length)throw new ConflictException('Se requiere al menos un precio');const antes=await this.salida(e,m);e.estado=EstadoEvento.PUBLICADO;e.publicadoEn=new Date();return [antes,await this.salida(await this.repo.guardar(e,m),m)] as const;});this.auditar(a,antes,out);return out;}
 async cancelar(id: string, actor: EventoActor) {
   const anulacion = this.boletas;
   if (!anulacion) throw new ServiceUnavailableException('Integracion de boletas pendiente');
   const { antes, respuesta, cambios } = await this.repo.transaccion(async manager => {
     // El repositorio bloquea la misma fila del evento que Compras y Validaciones.
     const evento = await this.buscar(id, manager);
     this.escritura(actor, evento);
     if (evento.estado === EstadoEvento.CANCELADO) throw new ConflictException('Evento ya cancelado');
     const antes = await this.salida(evento, manager);
     const cambios = await anulacion.anularPorEvento(manager, id);
     evento.estado = EstadoEvento.CANCELADO;
     evento.canceladoEn = new Date();
     const guardado = await this.repo.guardar(evento, manager);
     const respuesta = { evento: await this.salida(guardado, manager), boletasAnuladas: cambios.length };
     return { antes, respuesta, cambios };
   });
   this.auditar(actor, antes, respuesta.evento);
   if (this.auditoriaBoletas) {
     publicarCambios(this.auditoriaBoletas, { id: actor.sub, rol: actor.rol }, cambios);
   }
   return respuesta;
 }
 async obtenerParaVenta(id:string,m:EntityManager){const e=await this.buscar(id,m); // R3: solo eventos publicados y futuros.
 if(e.estado!==EstadoEvento.PUBLICADO)throw new ConflictException('Evento no publicado');this.futura(e.fechaHora);return e;}
 async verificarPropietario(id:string,a:EventoActor){this.escritura(a,await this.buscar(id));}
}
