import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('compras')
@Index(['clienteId', 'eventoId'])
export class Compra {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'varchar', length: 36 }) eventoId!: string;
  @Column({ type: 'varchar', length: 64 }) clienteId!: string;
  @Column({ type: 'int', unsigned: true }) totalCentavos!: number;
  @CreateDateColumn() creadaEn!: Date;
}
