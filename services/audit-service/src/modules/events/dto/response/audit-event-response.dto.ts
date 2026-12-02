import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AuditAction, AuditEventType } from '../../entities/audit-event.entity';

export class AuditEventResponseDto {
  @ApiProperty() id: string;
  @ApiProperty({ enum: AuditEventType }) tipo: AuditEventType;
  @ApiProperty() servicioOrigen: string;
  @ApiPropertyOptional({ nullable: true }) usuarioId: string | null;
  @ApiPropertyOptional({ nullable: true }) usuarioEmail: string | null;
  @ApiPropertyOptional({ nullable: true }) rol: string | null;
  @ApiPropertyOptional({ nullable: true }) ip: string | null;
  @ApiProperty({ enum: AuditAction }) accion: AuditAction;
  @ApiPropertyOptional({ nullable: true }) metodo: string | null;
  @ApiPropertyOptional({ nullable: true }) ruta: string | null;
  @ApiPropertyOptional({ nullable: true }) codigoRespuesta: number | null;
  @ApiPropertyOptional({ nullable: true }) entidad: string | null;
  @ApiPropertyOptional({ nullable: true }) entidadId: string | null;
  @ApiPropertyOptional({ nullable: true }) estadoAnterior: unknown;
  @ApiPropertyOptional({ nullable: true }) estadoNuevo: unknown;
  @ApiProperty() ocurridoEn: string;
  @ApiProperty() registradoEn: string;
}

export class AuditEventsPageResponseDto {
  @ApiProperty({ type: [AuditEventResponseDto] })
  items: AuditEventResponseDto[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
}
