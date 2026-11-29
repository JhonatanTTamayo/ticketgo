import { Localidad } from '../entities/localidad.entity';
import { LocalidadOutDto } from '../dto/response/localidad-out.dto';
export function mapLocalidad(x: Localidad): LocalidadOutDto { return {id:x.id, nombre:x.nombre,escenarioId:x.escenarioId, capacidad:x.capacidad }; }
