import { Type } from 'class-transformer';
import { IsArray, ArrayMinSize, ArrayUnique, ValidateNested, IsUUID, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class PrecioItemInDto {
 @ApiProperty() @IsUUID() localidadId!:string;
 @ApiProperty() @IsNumber({maxDecimalPlaces:2}) @Min(0.01) @Max(9999999999.99) precio!:number;
}
export class DefinirPreciosInDto {
 @ApiProperty({type:[PrecioItemInDto]}) @IsArray() @ArrayMinSize(1) @ArrayUnique((p:PrecioItemInDto)=>p?.localidadId) @ValidateNested({each:true}) @Type(()=>PrecioItemInDto) precios!:PrecioItemInDto[];
}
