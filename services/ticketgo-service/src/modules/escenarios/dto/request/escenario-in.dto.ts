import { IsString, IsNotEmpty, MaxLength, IsInt, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
export class EscenarioInDto {
 @ApiProperty() @Transform(({value}) => typeof value === 'string' ? value.trim() : value) @IsString() @IsNotEmpty() @MaxLength(255) nombre!: string;
@ApiProperty() @Transform(({value}) => typeof value === 'string' ? value.trim() : value) @IsString() @IsNotEmpty() @MaxLength(255) direccion!: string;
@ApiProperty() @Transform(({value}) => typeof value === 'string' ? value.trim() : value) @IsString() @IsNotEmpty() @MaxLength(255) ciudad!: string;

 @ApiProperty() @IsInt() @Min(1) @Max(2147483647) capacidad!: number;
}
