import { EventoActor } from './eventos-integraciones.interface';
import { EventoInDto } from '../dto/request/evento-in.dto';
import { ActualizarEventoInDto } from '../dto/request/actualizar-evento-in.dto';
import { EventosQueryInDto } from '../dto/request/eventos-query-in.dto';
import { EventoOutDto } from '../dto/response/evento-out.dto';
import { EventoDetalleOutDto } from '../dto/response/evento-detalle-out.dto';
import { CancelacionEventoOutDto } from '../dto/response/cancelacion-evento-out.dto';
import { EventosPaginadosOutDto } from '../dto/response/eventos-paginados-out.dto';
import { EntityManager } from 'typeorm';
import { Evento } from '../entities/evento.entity';
export interface IEventoVendible { obtenerParaVenta(id:string,m:EntityManager):Promise<Evento>; }
export interface IEventoOwnership { verificarPropietario(id:string,actor:EventoActor):Promise<void>; }
export interface IEventosService extends IEventoVendible,IEventoOwnership {
 crear(d:EventoInDto,a:EventoActor):Promise<EventoOutDto>;
 listar(q:EventosQueryInDto,a:EventoActor):Promise<EventosPaginadosOutDto>;
 obtener(id:string,a:EventoActor):Promise<EventoDetalleOutDto>;
 actualizar(id:string,d:ActualizarEventoInDto,a:EventoActor):Promise<EventoOutDto>;
 publicar(id:string,a:EventoActor):Promise<EventoOutDto>;
 cancelar(id:string,a:EventoActor):Promise<CancelacionEventoOutDto>;
}
