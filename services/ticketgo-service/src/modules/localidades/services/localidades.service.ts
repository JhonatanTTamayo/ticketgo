import { Injectable, Inject, Optional, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { LOCALIDADES_REPOSITORY } from '../localidades.tokens';
import { ESCENARIOS_REPOSITORY } from '../../escenarios/escenarios.tokens';
import { ILocalidadesRepository } from '../interfaces/localidades-repository.interface';
import { IEscenariosRepository } from '../../escenarios/interfaces/escenarios-repository.interface';
import { ILocalidadesService } from '../interfaces/localidades-service.interface';
import { LocalidadInDto } from '../dto/request/localidad-in.dto';
import { ActualizarLocalidadInDto } from '../dto/request/actualizar-localidad-in.dto';
import { mapLocalidad } from '../mappers/localidades.mapper';
import { Actor, AUDIT_PUBLISHER, IAuditPublisher } from '../../escenarios/interfaces/operacion.interface';
import { paginar } from '../../escenarios/dto/request/paginacion-in.dto';

@Injectable()
export class LocalidadesService implements ILocalidadesService {
 constructor(private readonly db:DataSource,@Inject(LOCALIDADES_REPOSITORY) private readonly repo:ILocalidadesRepository,@Inject(ESCENARIOS_REPOSITORY) private readonly other:IEscenariosRepository,@Optional() @Inject(AUDIT_PUBLISHER) private readonly audit?:IAuditPublisher) {}
 private emit(actor:Actor,accion:'CREATE'|'UPDATE'|'DELETE',id:string,antes:unknown,despues:unknown) {try {if(!this.audit){new Logger(this.constructor.name).warn('Auditoria pendiente de integracion');return;}this.audit.publishChange({tipo:'CHANGE',servicioOrigen:'ticketgo',usuarioId:actor.sub,usuarioEmail:actor.email,rol:actor.rol,ip:actor.ip,accion,entidad:'Localidad',entidadId:id,estadoAnterior:antes,estadoNuevo:despues,ocurridoEn:new Date().toISOString()});} catch(err) {new Logger('LocalidadesService').warn(String(err));}}
 private async get(id:string,tx?:EntityManager,lock=false) {const x=await this.repo.find(id,tx,lock);if(!x) throw new NotFoundException('Localidad no existe');return x;}
 private async run<T>(fn:(tx:EntityManager)=>Promise<T>):Promise<T> {try {return await this.db.transaction('READ COMMITTED',fn);} catch(e) {const code=(e as {driverError?:{code?:string}}).driverError?.code;if(code==='ER_DUP_ENTRY'||code==='ER_ROW_IS_REFERENCED_2') throw new ConflictException('Registro duplicado o con dependencias');throw e;}}
private async escenario(id:string,tx?:EntityManager,lock=false) {const x=await this.other.find(id,tx,lock);if(!x)throw new NotFoundException('Escenario no existe');return x;}
 private async validar(id:string,cap:number,tx:EntityManager,excluir?:string) {const e=await this.escenario(id,tx,true);const suma=(await this.repo.list(tx)).filter(x=>x.escenarioId===id&&x.id!==excluir).reduce((a,b)=>a+b.capacidad,0);if(suma+cap>e.capacidad)throw new ConflictException('Capacidad del escenario excedida');}
 async crear(escenarioId:string,dto:LocalidadInDto,actor:Actor) {const out=await this.run(async tx=>{await this.validar(escenarioId,dto.capacidad,tx);return mapLocalidad(await this.repo.save({...dto,escenarioId},tx));});this.emit(actor,'CREATE',out.id,null,out);return out;}
 async listar(escenarioId:string,page:number,limit:number) {await this.escenario(escenarioId);return paginar((await this.repo.list()).filter(x=>x.escenarioId===escenarioId).map(mapLocalidad),page,limit);}
 async actualizar(id:string,dto:ActualizarLocalidadInDto,actor:Actor) {const initial=await this.get(id);const [antes,out]=await this.run(async tx=>{await this.escenario(initial.escenarioId,tx,true);const x=await this.get(id,tx,true);await this.validar(x.escenarioId,dto.capacidad??x.capacidad,tx,id);return [mapLocalidad(x),mapLocalidad(await this.repo.save({...x,...dto},tx))];});this.emit(actor,'UPDATE',id,antes,out);return out;}
 async eliminar(id:string,actor:Actor) {const initial=await this.get(id);const antes=await this.run(async tx=>{await this.escenario(initial.escenarioId,tx,true);const x=await this.get(id,tx,true);await this.repo.remove(id,tx);return mapLocalidad(x);});this.emit(actor,'DELETE',id,antes,null);}
}
