import { EntityManager } from 'typeorm';
import { EventoActor } from '../../eventos/interfaces/eventos-integraciones.interface';
import { DefinirPreciosInDto } from '../dto/request/definir-precios-in.dto';
import { PrecioLocalidadOutDto } from '../dto/response/precio-localidad-out.dto';
export interface IPreciosService { definir(id:string,d:DefinirPreciosInDto,a:EventoActor):Promise<PrecioLocalidadOutDto[]>; consultar(id:string,a:EventoActor):Promise<PrecioLocalidadOutDto[]>; quitar(id:string,l:string,a:EventoActor):Promise<void>; }
export interface IPrecioLookup { obtenerConBloqueo(id:string,ids:string[],m:EntityManager):Promise<{localidadId:string;precio:number;capacidad:number}[]>; }
export interface IBoletaConteo { contarVendidasPorLocalidad(eventoId:string,manager?:EntityManager):Promise<Record<string,number>>; }
