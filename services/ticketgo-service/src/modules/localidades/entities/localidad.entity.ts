import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Escenario } from '../../escenarios/entities/escenario.entity';

@Entity('localidades')
@Unique('UQ_localidades_escenario_nombre', ['escenarioId', 'nombre'])
export class Localidad {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'escenario_id', type: 'varchar', length: 36 })
  escenarioId!: string;

  @ManyToOne(() => Escenario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'escenario_id' })
  escenario!: Escenario;

  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  @Column({ type: 'int', unsigned: true })
  capacidad!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}