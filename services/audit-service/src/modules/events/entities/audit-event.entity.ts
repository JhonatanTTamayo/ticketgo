import {
  BeforeRemove,
  BeforeUpdate,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum AuditEventType {
  REQUEST = 'REQUEST',
  CHANGE = 'CHANGE',
}

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  REQUEST = 'REQUEST',
}

@Entity('audit_events')
@Index(['entidad', 'entidadId', 'ocurridoEn'])
@Index(['usuarioId'])
@Index(['servicioOrigen'])
@Index(['ocurridoEn'])
export class AuditEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 10 })
  tipo: AuditEventType;

  @Column({ type: 'varchar', length: 50 })
  servicioOrigen: string;

  // Nulo cuando la petición no trae usuario (por ejemplo login o registro).
  @Column({ type: 'varchar', length: 64, nullable: true })
  usuarioId: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  usuarioEmail: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  rol: string | null;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip: string | null;

  @Column({ type: 'varchar', length: 10 })
  accion: AuditAction;

  @Column({ type: 'varchar', length: 10, nullable: true })
  metodo: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  ruta: string | null;

  @Column({ type: 'int', nullable: true })
  codigoRespuesta: number | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  entidad: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  entidadId: string | null;

  @Column({ type: 'json', nullable: true })
  estadoAnterior: unknown;

  @Column({ type: 'json', nullable: true })
  estadoNuevo: unknown;

  // Momento en que ocurrió la acción según el servicio que la reporta.
  @Column({ type: 'datetime', precision: 3 })
  ocurridoEn: Date;

  // Momento en que Auditoría lo guardó; sirve para detectar eventos reportados con retraso.
  @CreateDateColumn({
    type: 'datetime',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
  })
  registradoEn: Date;

  // Defensa en profundidad: aunque nadie exponga endpoints de edición, el ORM tampoco lo permite.
  @BeforeUpdate()
  @BeforeRemove()
  blockMutation(): never {
    throw new Error('Los registros de auditoría son inmutables');
  }
}