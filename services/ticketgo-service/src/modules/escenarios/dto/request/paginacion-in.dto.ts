import { Type } from 'class-transformer';
import { IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
export class PaginacionInDto { @ApiPropertyOptional({default:1}) @Type(()=>Number) @IsInt() @Min(1) page=1; @ApiPropertyOptional({default:20}) @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit=20; }
export function paginar<T>(data:T[],page:number,limit:number) {return {data:data.slice((page-1)*limit,page*limit),total:data.length,page,limit,totalPages:Math.ceil(data.length/limit)}; }
