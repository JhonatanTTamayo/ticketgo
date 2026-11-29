import { ApiProperty } from '@nestjs/swagger';
import { BoletaOutDto } from '../../boletas/dto/boleta-out.dto';

export class CompraOutDto {
  @ApiProperty() id!: string;
  @ApiProperty() eventoId!: string;
  @ApiProperty() totalCentavos!: number;
  @ApiProperty() creadaEn!: Date;
  @ApiProperty({ type: [BoletaOutDto] }) boletas!: BoletaOutDto[];
}
