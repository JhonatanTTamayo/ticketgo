import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

export class ValidacionInDto {
  @ApiProperty({ example: '8D5226635A01FCE3' })
  @Matches(/^[0-9A-F]{16}$/)
  codigo!: string;
}
