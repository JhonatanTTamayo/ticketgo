import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { Evento } from '../../eventos/entities/evento.entity';
import { Localidad } from '../../localidades/entities/localidad.entity';
@Entity('precios_localidad') @Unique(['eventoId','localidadId'])
export class PrecioLocalidad {
 @PrimaryGeneratedColumn('uuid') id!:string;
 @Column({name:'evento_id',type:'uuid'}) eventoId!:string;
 @Column({name:'localidad_id',type:'uuid'}) localidadId!:string;
 @ManyToOne(()=>Evento,{onDelete:'RESTRICT'}) @JoinColumn({name:'evento_id'}) evento!:Evento;
 @ManyToOne(()=>Localidad,{onDelete:'RESTRICT'}) @JoinColumn({name:'localidad_id'}) localidad!:Localidad;
 @Column({type:'decimal',precision:12,scale:2}) precio!:string;
 @CreateDateColumn({name:'created_at'}) createdAt!:Date;
 @UpdateDateColumn({name:'updated_at'}) updatedAt!:Date;
}
