import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsObject, IsUUID, ValidateNested } from 'class-validator';
import { ItemCompraInDto } from './item-compra-in.dto';

export class CompraInDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  eventoId!: string;

  @ApiProperty({ type: [ItemCompraInDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @ArrayUnique((item: ItemCompraInDto | null) => item?.localidadId)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => ItemCompraInDto)
  items!: ItemCompraInDto[];
}
