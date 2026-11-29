import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { Evento } from '../../eventos/entities/evento.entity';
import { Localidad } from '../../localidades/entities/localidad.entity';
import { PrecioLocalidad } from '../entities/precio-localidad.entity';
import { IPreciosRepository } from '../interfaces/precios-repository.interface';
@Injectable() export class PreciosTypeormRepository implements IPreciosRepository {
 constructor(private readonly db:DataSource){}
 transaccion<T>(fn:(m:EntityManager)=>Promise<T>){return this.db.transaction(fn);}
 evento(id:string,m?:EntityManager){return (m??this.db.manager).getRepository(Evento).findOne({where:{id},...(m?{lock:{mode:'pessimistic_write' as const}}:{})});}
 localidad(id:string,m:EntityManager){return m.getRepository(Localidad).findOneBy({id});}
 listar(eventoId:string,m?:EntityManager){return (m??this.db.manager).getRepository(PrecioLocalidad).find({where:{eventoId},relations:{localidad:true}});}
 guardar(p:Partial<PrecioLocalidad>,m:EntityManager){return m.getRepository(PrecioLocalidad).save(p);}
 async eliminar(id:string,m:EntityManager){await m.getRepository(PrecioLocalidad).delete(id);}
 bloquear(eventoId:string,ids:string[],m:EntityManager){return m.getRepository(PrecioLocalidad).find({where:{eventoId,localidadId:In(ids)},lock:{mode:'pessimistic_write'}});}
}
