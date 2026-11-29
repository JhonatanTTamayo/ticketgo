import { EntityManager } from 'typeorm';
import { Escenario } from '../entities/escenario.entity';
export interface IEscenariosRepository {
 find(id:string, tx?:EntityManager, lock?:boolean):Promise<Escenario|null>;
 list(tx?:EntityManager):Promise<Escenario[]>;
 save(data:Partial<Escenario>, tx:EntityManager):Promise<Escenario>;
 remove(id:string, tx:EntityManager):Promise<void>;
}
