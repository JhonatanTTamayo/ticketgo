import { EventoOutDto } from './evento-out.dto';
export class EventosPaginadosOutDto { data!:EventoOutDto[]; total!:number; page!:number; limit!:number; totalPages!:number; }
