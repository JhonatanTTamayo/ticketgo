import { EntityManager } from 'typeorm';
import { Evento } from '../../eventos/entities/evento.entity';
import { Localidad } from '../../localidades/entities/localidad.entity';
import { PrecioLocalidad } from '../entities/precio-localidad.entity';
export interface IPreciosRepository {
 transaccion<T>(fn:(m:EntityManager)=>Promise<T>):Promise<T>;
 evento(id:string,m?:EntityManager):Promise<Evento|null>;
 localidad(id:string,m:EntityManager):Promise<Localidad|null>;
 listar(id:string,m?:EntityManager):Promise<PrecioLocalidad[]>;
 guardar(p:Partial<PrecioLocalidad>,m:EntityManager):Promise<PrecioLocalidad>;
 eliminar(id:string,m:EntityManager):Promise<void>;
 bloquear(id:string,ids:string[],m:EntityManager):Promise<PrecioLocalidad[]>;
}
