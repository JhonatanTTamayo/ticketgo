import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BoletaInDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;
}
