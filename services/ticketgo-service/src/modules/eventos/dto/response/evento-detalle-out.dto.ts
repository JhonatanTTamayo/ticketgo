import { EventoOutDto } from './evento-out.dto';
export interface PrecioEventoOut { localidadId:string; precio:number; capacidad:number; vendidas:number; disponibles:number }
export class EventoDetalleOutDto extends EventoOutDto { precios!:PrecioEventoOut[]; }
