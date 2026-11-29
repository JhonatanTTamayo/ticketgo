import { LocalidadInDto } from '../dto/request/localidad-in.dto';
import { ActualizarLocalidadInDto } from '../dto/request/actualizar-localidad-in.dto';
import { LocalidadOutDto } from '../dto/response/localidad-out.dto';
import { Actor } from '../../escenarios/interfaces/operacion.interface';

export interface ILocalidadesService { crear(escenarioId:string, dto:LocalidadInDto, actor:Actor):Promise<LocalidadOutDto>; listar(escenarioId:string,page:number,limit:number):Promise<{data:LocalidadOutDto[],total:number,page:number,limit:number,totalPages:number}>;
  actualizar(id:string,dto:ActualizarLocalidadInDto,actor:Actor):Promise<LocalidadOutDto>; eliminar(id:string,actor:Actor):Promise<void>; }
