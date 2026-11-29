import { EntityManager } from 'typeorm';
import { Localidad } from '../entities/localidad.entity';
export interface ILocalidadesRepository {
 find(id:string, tx?:EntityManager, lock?:boolean):Promise<Localidad|null>;
 list(tx?:EntityManager):Promise<Localidad[]>;
 save(data:Partial<Localidad>, tx:EntityManager):Promise<Localidad>;
 remove(id:string, tx:EntityManager):Promise<void>;
}
