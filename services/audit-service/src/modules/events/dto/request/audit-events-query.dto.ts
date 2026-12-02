import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';
import { AuditAction } from '../../entities/audit-event.entity';

export class AuditEventsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Id del usuario que hizo la acción' })
  @IsOptional()
  @IsString()
  usuarioId?: string;

  @ApiPropertyOptional({ example: 'ticketgo' })
  @IsOptional()
  @IsString()
  servicioOrigen?: string;

  @ApiPropertyOptional({ enum: AuditAction })
  @IsOptional()
  @IsEnum(AuditAction)
  accion?: AuditAction;

  @ApiPropertyOptional({ example: 'Evento' })
  @IsOptional()
  @IsString()
  entidad?: string;

  @ApiPropertyOptional({ example: '2026-12-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  desde?: string;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.999Z' })
  @IsOptional()
  @IsDateString()
  hasta?: string;
}
