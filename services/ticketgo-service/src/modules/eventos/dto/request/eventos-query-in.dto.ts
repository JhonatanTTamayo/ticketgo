import { Type } from 'class-transformer';
import { IsOptional, IsInt, Min, Max, IsEnum, IsUUID, IsDateString } from 'class-validator';
import { EstadoEvento } from '../../entities/evento.entity';
export class EventosQueryInDto {
 @Type(()=>Number) @IsInt() @Min(1) page=1;
 @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit=20;
 @IsOptional() @IsEnum(EstadoEvento) estado?: EstadoEvento;
 @IsOptional() @IsUUID() escenarioId?: string;
 @IsOptional() @IsDateString() desde?: string;
 @IsOptional() @IsDateString() hasta?: string;
}
