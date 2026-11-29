import { Evento } from '../entities/evento.entity';
import { EventoOutDto } from '../dto/response/evento-out.dto';
export class EventosMapper { static salida(e:Evento,escenario:{id:string;nombre:string}):EventoOutDto {return {id:e.id,nombre:e.nombre,descripcion:e.descripcion,fechaHora:e.fechaHora,estado:e.estado,escenario:{id:escenario.id,nombre:escenario.nombre},organizadorId:e.organizadorId,publicadoEn:e.publicadoEn,canceladoEn:e.canceladoEn};} }
