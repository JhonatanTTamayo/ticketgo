import { ApiProperty } from '@nestjs/swagger';
import { Boleta, EstadoBoleta } from '../entities/boleta.entity';

export class BoletaOutDto {
  @ApiProperty() id!: string;
  @ApiProperty() eventoId!: string;
  @ApiProperty() localidadId!: string;
  @ApiProperty() codigo!: string;
  @ApiProperty() centavos!: number;
  @ApiProperty({ enum: EstadoBoleta }) estado!: EstadoBoleta;

  static desde({ id, eventoId, localidadId, codigo, centavos, estado }: Boleta): BoletaOutDto {
    return { id, eventoId, localidadId, codigo, centavos, estado };
  }
}
