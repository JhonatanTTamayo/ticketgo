import { ApiProperty } from '@nestjs/swagger';
import { EscenarioOutDto } from './escenario-out.dto';
import { LocalidadOutDto } from '../../../localidades/dto/response/localidad-out.dto';
export class EscenarioDetalleOutDto extends EscenarioOutDto { @ApiProperty({type:[LocalidadOutDto]}) localidades!:LocalidadOutDto[]; }
