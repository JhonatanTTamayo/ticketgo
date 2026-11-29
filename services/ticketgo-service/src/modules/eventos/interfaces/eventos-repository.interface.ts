import { EntityManager } from 'typeorm';
import { Evento } from '../entities/evento.entity';
import { EventosQueryInDto } from '../dto/request/eventos-query-in.dto';
export interface IEventosRepository {
 transaccion<T>(fn:(m:EntityManager)=>Promise<T>):Promise<T>;
 buscar(id:string,m?:EntityManager):Promise<Evento|null>;
 guardar(e:Partial<Evento>,m:EntityManager):Promise<Evento>;
 listar(q:EventosQueryInDto):Promise<[Evento[],number]>;
 escenario(id:string,m?:EntityManager):Promise<{id:string;nombre:string}|null>;
}
