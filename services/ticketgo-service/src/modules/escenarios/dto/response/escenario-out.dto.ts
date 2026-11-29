import { ApiProperty } from '@nestjs/swagger';
export class EscenarioOutDto {
 @ApiProperty() id!: string;
 @ApiProperty() nombre!: string;
@ApiProperty() direccion!: string;
@ApiProperty() ciudad!: string;

 @ApiProperty() capacidad!: number;
 @ApiProperty() capacidadAsignada!: number; @ApiProperty() capacidadDisponible!: number;
}
