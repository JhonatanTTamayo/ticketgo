import { EscenarioInDto } from '../dto/request/escenario-in.dto';
import { ActualizarEscenarioInDto } from '../dto/request/actualizar-escenario-in.dto';
import { EscenarioOutDto } from '../dto/response/escenario-out.dto';
import { Actor } from '../../escenarios/interfaces/operacion.interface';
import { EscenarioDetalleOutDto } from '../dto/response/escenario-detalle-out.dto';
export interface IEscenariosService { crear(dto:EscenarioInDto, actor:Actor):Promise<EscenarioOutDto>; listar(page:number,limit:number):Promise<{data:EscenarioOutDto[],total:number,page:number,limit:number,totalPages:number}>;
 obtener(id:string):Promise<EscenarioDetalleOutDto>; actualizar(id:string,dto:ActualizarEscenarioInDto,actor:Actor):Promise<EscenarioOutDto>; eliminar(id:string,actor:Actor):Promise<void>; }
