import { PrecioLocalidad } from '../entities/precio-localidad.entity';
import { PrecioLocalidadOutDto } from '../dto/response/precio-localidad-out.dto';
export class PreciosMapper { static salida(p:PrecioLocalidad,vendidas:number):PrecioLocalidadOutDto {return {localidadId:p.localidadId,localidadNombre:p.localidad.nombre,precio:Number(p.precio),capacidad:p.localidad.capacidad,vendidas,disponibles:p.localidad.capacidad-vendidas};} }
