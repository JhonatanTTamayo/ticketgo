import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsUUID, Max, Min } from 'class-validator';

export class ItemCompraInDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  localidadId!: string;

  @ApiProperty({ minimum: 1, maximum: 6 })
  @IsInt()
  @Min(1)
  @Max(6)
  cantidad!: number;
}
