import { PartialType } from '@nestjs/swagger';
import { EscenarioInDto } from './escenario-in.dto';
export class ActualizarEscenarioInDto extends PartialType(EscenarioInDto, {skipNullProperties:false}) {}
