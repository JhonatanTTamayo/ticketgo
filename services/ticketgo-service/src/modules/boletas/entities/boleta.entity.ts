import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum EstadoBoleta {
  ACTIVA = 'ACTIVA',
  USADA = 'USADA',
  ANULADA = 'ANULADA',
}

@Entity('boletas')
@Index(['eventoId', 'localidadId', 'estado'])
@Index(['eventoId', 'clienteId'])
export class Boleta {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  compraId!: string;

  @Column({ type: 'varchar', length: 36 })
  eventoId!: string;

  @Column({ type: 'varchar', length: 36 })
  localidadId!: string;

  @Column({ type: 'varchar', length: 64 })
  clienteId!: string;

  @Column({
    type: 'decimal',
    precision: 15,
    scale: 0,
    unsigned: true,
    transformer: {
      to: (valor: number) => valor,
      from: (valor: string) => Number(valor),
    },
  })
  centavos!: number;

  @Column({ type: 'varchar', length: 16, unique: true })
  codigo!: string;

  @Column({ type: 'varchar', length: 12 })
  estado!: EstadoBoleta;
}