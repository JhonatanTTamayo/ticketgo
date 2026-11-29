import { IsString, Length, IsOptional, IsDateString, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class EventoInDto {
 @ApiProperty() @IsString() @Length(1,255) nombre!: string;
 @ApiPropertyOptional() @IsOptional() @IsString() descripcion?: string;
 @ApiProperty() @IsDateString() fechaHora!: string;
 @ApiProperty() @IsUUID() escenarioId!: string;
}
