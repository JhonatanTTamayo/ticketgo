import { Escenario } from '../../escenarios/entities/escenario.entity';
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index, ManyToOne, JoinColumn } from 'typeorm';
export enum EstadoEvento { BORRADOR='BORRADOR', PUBLICADO='PUBLICADO', CANCELADO='CANCELADO' }
@Entity('eventos')
@Index(['estado','fechaHora'])
export class Evento {
 @PrimaryGeneratedColumn('uuid') id!: string;
 @Column({length:255}) nombre!: string;
 @Column({type:'text',nullable:true}) descripcion!: string|null;
 @Column({name:'fecha_hora',type:'datetime',precision:3}) fechaHora!: Date;
 @Column({name:'escenario_id',type:'uuid'}) escenarioId!: string;
 @ManyToOne(()=>Escenario,{onDelete:'RESTRICT'}) @JoinColumn({name:'escenario_id'}) escenario!:Escenario;
 @Column({name:'organizador_id',type:'uuid'}) organizadorId!: string;
 @Column({type:'enum',enum:EstadoEvento,default:EstadoEvento.BORRADOR}) estado!: EstadoEvento;
 @Column({name:'publicado_en',type:'datetime',precision:3,nullable:true}) publicadoEn!: Date|null;
 @Column({name:'cancelado_en',type:'datetime',precision:3,nullable:true}) canceladoEn!: Date|null;
 @CreateDateColumn({name:'created_at'}) createdAt!: Date;
 @UpdateDateColumn({name:'updated_at'}) updatedAt!: Date;
}
