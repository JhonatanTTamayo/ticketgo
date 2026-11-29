import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Unique , ManyToOne, JoinColumn } from 'typeorm';
import { Escenario } from '../../escenarios/entities/escenario.entity';
@Entity('localidades')
@Unique(['escenarioId', 'nombre'])
export class Localidad {
 @PrimaryGeneratedColumn('uuid') id!: string;
 @Column({length: 255}) nombre!: string;

 @Column('int') capacidad!: number;
 @Column({name:'escenario_id',type:'varchar',length:36}) escenarioId!: string;
 @ManyToOne(() => Escenario, {onDelete:'CASCADE'}) @JoinColumn({name:'escenario_id'}) escenario!: Escenario;
 @CreateDateColumn({name:'created_at'}) createdAt!: Date;
 @UpdateDateColumn({name:'updated_at'}) updatedAt!: Date;
}
