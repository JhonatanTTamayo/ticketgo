import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Evento } from '../entities/evento.entity';
import { Escenario } from '../../escenarios/entities/escenario.entity';
import { IEventosRepository } from '../interfaces/eventos-repository.interface';
import { EventosQueryInDto } from '../dto/request/eventos-query-in.dto';
@Injectable()
export class EventosTypeormRepository implements IEventosRepository {
 constructor(private readonly db:DataSource){}
 transaccion<T>(fn:(m:EntityManager)=>Promise<T>){return this.db.transaction(fn);}
 buscar(id:string,m?:EntityManager){return (m??this.db.manager).getRepository(Evento).findOne({where:{id},...(m?{lock:{mode:'pessimistic_write' as const}}:{})});}
 guardar(e:Partial<Evento>,m:EntityManager){const r=m.getRepository(Evento);return r.save(r.create(e));}
 escenario(id:string,m?:EntityManager){return (m??this.db.manager).getRepository(Escenario).findOne({where:{id}});}
 listar(q:EventosQueryInDto){const b=this.db.getRepository(Evento).createQueryBuilder('e');
 if(q.estado)b.andWhere({estado:q.estado}); if(q.escenarioId)b.andWhere({escenarioId:q.escenarioId});
 if(q.desde)b.andWhere('e.fechaHora >= :desde',{desde:new Date(q.desde)});
 if(q.hasta)b.andWhere('e.fechaHora <= :hasta',{hasta:new Date(q.hasta)});
 return b.orderBy('e.fechaHora','ASC').addOrderBy('e.id','ASC').skip((q.page-1)*q.limit).take(q.limit).getManyAndCount();}
}
