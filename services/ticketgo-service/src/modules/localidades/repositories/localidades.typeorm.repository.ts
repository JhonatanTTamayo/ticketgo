import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Localidad } from '../entities/localidad.entity';
import { ILocalidadesRepository } from '../interfaces/localidades-repository.interface';
@Injectable()
export class LocalidadesTypeormRepository implements ILocalidadesRepository {
 constructor(@InjectRepository(Localidad) private readonly repo:Repository<Localidad>) {}
 private r(tx?:EntityManager) {return tx ? tx.getRepository(Localidad) : this.repo;}
 find(id:string,tx?:EntityManager,lock=false) {return this.r(tx).findOne({where:{id}, ...(lock ? {lock:{mode:'pessimistic_write' as const}} : {})});}
 list(tx?:EntityManager) {return this.r(tx).find({order:{nombre:'ASC',id:'ASC'}});}
 save(data:Partial<Localidad>,tx:EntityManager) {return this.r(tx).save(data);}
 async remove(id:string,tx:EntityManager) {await this.r(tx).delete(id);}
}
