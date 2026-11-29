import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Unique  } from 'typeorm';

@Entity('escenarios')
@Unique(['nombre'])
export class Escenario {
 @PrimaryGeneratedColumn('uuid') id!: string;
 @Column({length: 255}) nombre!: string;
@Column({length: 255}) direccion!: string;
@Column({length: 255}) ciudad!: string;

 @Column('int') capacidad!: number;
 
 @CreateDateColumn({name:'created_at'}) createdAt!: Date;
 @UpdateDateColumn({name:'updated_at'}) updatedAt!: Date;
}
