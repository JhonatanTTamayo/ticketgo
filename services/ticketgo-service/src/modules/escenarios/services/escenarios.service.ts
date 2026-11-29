import { Injectable, Inject, Optional, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { ESCENARIOS_REPOSITORY } from '../escenarios.tokens';
import { LOCALIDADES_REPOSITORY } from '../../localidades/localidades.tokens';
import { IEscenariosRepository } from '../interfaces/escenarios-repository.interface';
import { ILocalidadesRepository } from '../../localidades/interfaces/localidades-repository.interface';
import { IEscenariosService } from '../interfaces/escenarios-service.interface';
import { EscenarioInDto } from '../dto/request/escenario-in.dto';
import { ActualizarEscenarioInDto } from '../dto/request/actualizar-escenario-in.dto';
import { mapEscenario } from '../mappers/escenarios.mapper';
import { Actor, AUDIT_PUBLISHER, IAuditPublisher } from '../../escenarios/interfaces/operacion.interface';
import { paginar } from '../../escenarios/dto/request/paginacion-in.dto';
import { mapLocalidad } from '../../localidades/mappers/localidades.mapper';
@Injectable()
export class EscenariosService implements IEscenariosService {
 constructor(private readonly db:DataSource,@Inject(ESCENARIOS_REPOSITORY) private readonly repo:IEscenariosRepository,@Inject(LOCALIDADES_REPOSITORY) private readonly other:ILocalidadesRepository,@Optional() @Inject(AUDIT_PUBLISHER) private readonly audit?:IAuditPublisher) {}
 private emit(actor:Actor,accion:'CREATE'|'UPDATE'|'DELETE',id:string,antes:unknown,despues:unknown) {try {if(!this.audit){new Logger(this.constructor.name).warn('Auditoria pendiente de integracion');return;}this.audit.publishChange({tipo:'CHANGE',servicioOrigen:'ticketgo',usuarioId:actor.sub,usuarioEmail:actor.email,rol:actor.rol,ip:actor.ip,accion,entidad:'Escenario',entidadId:id,estadoAnterior:antes,estadoNuevo:despues,ocurridoEn:new Date().toISOString()});} catch(err) {new Logger('EscenariosService').warn(String(err));}}
 private async get(id:string,tx?:EntityManager,lock=false) {const x=await this.repo.find(id,tx,lock);if(!x) throw new NotFoundException('Escenario no existe');return x;}
 private async run<T>(fn:(tx:EntityManager)=>Promise<T>):Promise<T> {try {return await this.db.transaction('READ COMMITTED',fn);} catch(e) {const code=(e as {driverError?:{code?:string}}).driverError?.code;if(code==='ER_DUP_ENTRY'||code==='ER_ROW_IS_REFERENCED_2') throw new ConflictException('Registro duplicado o con dependencias');throw e;}}
private async locales(id:string,tx?:EntityManager) {return (await this.other.list(tx)).filter(x=>x.escenarioId===id);}
 private async suma(id:string,tx?:EntityManager) {return (await this.locales(id,tx)).reduce((a,b)=>a+b.capacidad,0);}
 async crear(dto:EscenarioInDto,actor:Actor) {const x=await this.run(tx=>this.repo.save(dto,tx));const out=mapEscenario(x);this.emit(actor,'CREATE',x.id,null,out);return out;}
 async listar(page:number,limit:number) {const rows=await this.repo.list();return paginar(await Promise.all(rows.map(async x=>mapEscenario(x,await this.suma(x.id)))),page,limit);}
 async obtener(id:string) {const x=await this.get(id);const locales=await this.locales(id);return {...mapEscenario(x,locales.reduce((a,b)=>a+b.capacidad,0)),localidades:locales.map(mapLocalidad)};}
 async actualizar(id:string,dto:ActualizarEscenarioInDto,actor:Actor) {const [antes,out]=await this.run(async tx=>{const x=await this.get(id,tx,true);const suma=await this.suma(id,tx);if((dto.capacidad??x.capacidad)<suma) throw new ConflictException('Capacidad inferior a la asignada');return [mapEscenario(x,suma),mapEscenario(await this.repo.save({...x,...dto},tx),suma)];});this.emit(actor,'UPDATE',id,antes,out);return out;}
 async eliminar(id:string,actor:Actor) {const rows=await this.run(async tx=>{const x=await this.get(id,tx,true);const locales=await this.locales(id,tx);const antes=mapEscenario(x,locales.reduce((a,b)=>a+b.capacidad,0));await this.repo.remove(id,tx);return {antes,locales};});for(const l of rows.locales)this.emitLocal(actor,l);this.emit(actor,'DELETE',id,rows.antes,null);}
 private emitLocal(actor:Actor,l:import('../../localidades/entities/localidad.entity').Localidad) {try {if(!this.audit){new Logger(this.constructor.name).warn('Auditoria pendiente de integracion');return;}this.audit.publishChange({tipo:'CHANGE',servicioOrigen:'ticketgo',usuarioId:actor.sub,usuarioEmail:actor.email,rol:actor.rol,ip:actor.ip,accion:'DELETE',entidad:'Localidad',entidadId:l.id,estadoAnterior:mapLocalidad(l),estadoNuevo:null,ocurridoEn:new Date().toISOString()});} catch(e){new Logger('EscenariosService').warn(String(e));}}
}
