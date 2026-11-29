import type { EntityManager } from 'typeorm';
import type { Actor, CambioBoleteria } from '../../../contratos-ticketgo';
import type { BoletaOutDto } from '../dto/boleta-out.dto';
import type { ListarMisBoletasInDto } from '../dto/listar-mis-boletas-in.dto';
import type { Boleta } from '../entities/boleta.entity';

export interface BoletaService {
  listarDelCliente(actor: Actor, filtros: ListarMisBoletasInDto): Promise<BoletaOutDto[]>;
  consultar(actor: Actor, id: string): Promise<BoletaOutDto>;
  listarPorEvento(actor: Actor, eventoId: string): Promise<BoletaOutDto[]>;
  anular(actor: Actor, id: string): Promise<BoletaOutDto>;
  emitir(manager: EntityManager, datos: Pick<Boleta, 'compraId' | 'eventoId' | 'localidadId' | 'clienteId' | 'centavos'>): Promise<Boleta>;
  anularPorEvento(manager: EntityManager, eventoId: string): Promise<CambioBoleteria[]>;
}
