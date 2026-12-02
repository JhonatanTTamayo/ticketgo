import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('validaciones')
export class Validacion {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'varchar', length: 36, unique: true }) boletaId!: string;
  @Index()
  @Column({ type: 'varchar', length: 36 }) eventoId!: string;
  @Column({ type: 'varchar', length: 64 }) validadaPor!: string;
  @CreateDateColumn() validadaEn!: Date;
}
