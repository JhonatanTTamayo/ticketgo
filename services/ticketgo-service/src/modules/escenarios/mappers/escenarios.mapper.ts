import { Escenario } from '../entities/escenario.entity';
import { EscenarioOutDto } from '../dto/response/escenario-out.dto';
export function mapEscenario(x: Escenario, suma = 0): EscenarioOutDto { return {id:x.id, nombre:x.nombre,direccion:x.direccion,ciudad:x.ciudad, capacidad:x.capacidad , capacidadAsignada:suma, capacidadDisponible:x.capacidad-suma}; }
