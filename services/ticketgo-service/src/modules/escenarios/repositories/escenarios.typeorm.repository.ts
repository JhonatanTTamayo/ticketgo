import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Escenario } from '../entities/escenario.entity';
import { IEscenariosRepository } from '../interfaces/escenarios-repository.interface';
@Injectable()
export class EscenariosTypeormRepository implements IEscenariosRepository {
 constructor(@InjectRepository(Escenario) private readonly repo:Repository<Escenario>) {}
 private r(tx?:EntityManager) {return tx ? tx.getRepository(Escenario) : this.repo;}
 find(id:string,tx?:EntityManager,lock=false) {return this.r(tx).findOne({where:{id}, ...(lock ? {lock:{mode:'pessimistic_write' as const}} : {})});}
 list(tx?:EntityManager) {return this.r(tx).find({order:{nombre:'ASC',id:'ASC'}});}
 save(data:Partial<Escenario>,tx:EntityManager) {return this.r(tx).save(data);}
 async remove(id:string,tx:EntityManager) {await this.r(tx).delete(id);}
}
