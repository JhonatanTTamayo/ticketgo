import { PartialType } from '@nestjs/swagger';
import { LocalidadInDto } from './localidad-in.dto';
export class ActualizarLocalidadInDto extends PartialType(LocalidadInDto, {skipNullProperties:false}) {}
