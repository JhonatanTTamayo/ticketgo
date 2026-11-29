import type { CompraInDto } from '../dto/compra-in.dto';
import type { CompraOutDto } from '../dto/compra-out.dto';
import type { Actor } from '../../../contratos-ticketgo';
export interface CompraService {
  comprar(actor: Actor, dto: CompraInDto): Promise<CompraOutDto>;
  listarDelCliente(actor: Actor): Promise<CompraOutDto[]>;
  listarTodas(actor: Actor): Promise<CompraOutDto[]>;
  consultar(actor: Actor, id: string): Promise<CompraOutDto>;
}
