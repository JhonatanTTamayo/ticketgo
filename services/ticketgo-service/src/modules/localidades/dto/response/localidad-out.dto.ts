import { ApiProperty } from '@nestjs/swagger';
export class LocalidadOutDto {
 @ApiProperty() id!: string;
 @ApiProperty() nombre!: string;
@ApiProperty() escenarioId!: string;

 @ApiProperty() capacidad!: number;
 
}
