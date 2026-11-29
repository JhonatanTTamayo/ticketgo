import { EntityManager } from 'typeorm';
import { PrecioEventoOut } from '../dto/response/evento-detalle-out.dto';
export interface IEventoPrecios { listar(id:string,m?:EntityManager):Promise<PrecioEventoOut[]>; }
export interface IBoletaAnulacion { anularActivas(id:string,m:EntityManager):Promise<number>; }
export interface EventoActor { sub:string; rol:'ADMIN'|'ORGANIZADOR'|'CLIENTE'; }
export interface IEventoAuditoria { publicar(actor:EventoActor, anterior:unknown,nuevo:unknown):void; }
