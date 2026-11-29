import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { EstadoBoleta } from '../entities/boleta.entity';

export class ListarMisBoletasInDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  eventoId?: string;

  @ApiPropertyOptional({ enum: EstadoBoleta })
  @IsOptional()
  @IsEnum(EstadoBoleta)
  estado?: EstadoBoleta;
}
