import { ApiProperty } from '@nestjs/swagger';

export class ValidacionOutDto {
  @ApiProperty() id!: string;
  @ApiProperty() boletaId!: string;
  @ApiProperty() eventoId!: string;
  @ApiProperty() validadaEn!: Date;
}
