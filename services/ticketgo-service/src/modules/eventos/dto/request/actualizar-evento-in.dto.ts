import { PartialType } from '@nestjs/swagger';
import { EventoInDto } from './evento-in.dto';
export class ActualizarEventoInDto extends PartialType(EventoInDto) {}
