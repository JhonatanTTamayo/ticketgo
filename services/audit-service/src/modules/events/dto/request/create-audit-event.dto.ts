import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsIP,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { AuditAction, AuditEventType } from '../../entities/audit-event.entity';

/**
 * Contrato único para los dos orígenes:
 * - Gateway: tipo REQUEST, con método, ruta y código de respuesta.
 * - Negocio: tipo CHANGE, con entidad, id y estados anterior y nuevo.
 */
export class CreateAuditEventDto {
  @ApiProperty({ enum: AuditEventType })
  @IsEnum(AuditEventType)
  tipo: AuditEventType;

  @ApiProperty({ example: 'gateway' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  servicioOrigen: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  usuarioId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  usuarioEmail?: string;

  @ApiPropertyOptional({ example: 'ADMIN' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  rol?: string;

  @ApiPropertyOptional({ example: '10.0.0.5' })
  @IsOptional()
  @IsIP()
  ip?: string;

  @ApiProperty({ enum: AuditAction })
  @IsEnum(AuditAction)
  accion: AuditAction;

  @ApiPropertyOptional({ example: 'POST' })
  @ValidateIf((e: CreateAuditEventDto) => e.tipo === AuditEventType.REQUEST)
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  metodo?: string;

  @ApiPropertyOptional({ example: '/api/ticketgo/eventos' })
  @ValidateIf((e: CreateAuditEventDto) => e.tipo === AuditEventType.REQUEST)
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  ruta?: string;

  @ApiPropertyOptional({ example: 201 })
  @ValidateIf((e: CreateAuditEventDto) => e.tipo === AuditEventType.REQUEST)
  @IsInt()
  @Min(100)
  @Max(599)
  codigoRespuesta?: number;

  @ApiPropertyOptional({ example: 'Evento' })
  @ValidateIf((e: CreateAuditEventDto) => e.tipo === AuditEventType.CHANGE)
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  entidad?: string;

  @ApiPropertyOptional()
  @ValidateIf((e: CreateAuditEventDto) => e.tipo === AuditEventType.CHANGE)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  entidadId?: string;

  @ApiPropertyOptional({ description: 'Estado del registro antes del cambio' })
  @IsOptional()
  estadoAnterior?: unknown;

  @ApiPropertyOptional({ description: 'Estado del registro después del cambio' })
  @IsOptional()
  estadoNuevo?: unknown;

  @ApiProperty({ example: '2026-12-02T15:30:00.000Z' })
  @IsDateString()
  ocurridoEn: string;
}
