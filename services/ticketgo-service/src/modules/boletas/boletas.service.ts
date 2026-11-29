import { randomBytes } from 'node:crypto';
import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, Not, QueryFailedError } from 'typeorm';
import { EVENTOS_BOLETERIA, PUBLICADOR_BOLETERIA, exigirGestor, exigirRol, publicarCambios } from '../../contratos-ticketgo';
import type { Actor, CambioBoleteria, EventosBoleteria, PublicadorBoleteria } from '../../contratos-ticketgo';
import { BoletaOutDto } from './dto/boleta-out.dto';
import type { ListarMisBoletasInDto } from './dto/listar-mis-boletas-in.dto';
import { Boleta, EstadoBoleta } from './entities/boleta.entity';
import type { BoletaService } from './interfaces/boleta-service.interface';

@Injectable()
export class BoletasService implements BoletaService {
  constructor(
    private readonly datos: DataSource,
    @Inject(EVENTOS_BOLETERIA) private readonly eventos: EventosBoleteria,
    @Inject(PUBLICADOR_BOLETERIA) private readonly auditoria: PublicadorBoleteria,
  ) {}

  async listarDelCliente(actor: Actor, filtros: ListarMisBoletasInDto) {
    exigirRol(actor, 'CLIENTE');
    const boletas = await this.datos.manager.findBy(Boleta, {
      clienteId: actor.id,
      ...(filtros.eventoId ? { eventoId: filtros.eventoId } : {}),
      ...(filtros.estado ? { estado: filtros.estado } : {}),
    });
    return boletas.map(BoletaOutDto.desde);
  }

  async consultar(actor: Actor, id: string) {
    exigirRol(actor, 'ADMIN', 'CLIENTE');
    const boleta = await this.datos.manager.findOneBy(Boleta, { id });
    if (!boleta) throw new NotFoundException('Boleta inexistente');
    if (actor.rol === 'CLIENTE' && boleta.clienteId !== actor.id) throw new ForbiddenException();
    return BoletaOutDto.desde(boleta);
  }

  async listarPorEvento(actor: Actor, eventoId: string) {
    exigirRol(actor, 'ADMIN', 'ORGANIZADOR');
    const evento = await this.eventos.consultarEvento(this.datos.manager, eventoId);
    if (!evento) throw new NotFoundException('Evento inexistente');
    exigirGestor(actor, evento);
    return (await this.datos.manager.findBy(Boleta, { eventoId })).map(BoletaOutDto.desde);
  }

  async anular(actor: Actor, id: string) {
    exigirRol(actor, 'ADMIN');
    const cambio = await this.datos.transaction('READ COMMITTED', async (manager) => {
      const referencia = await manager.findOneBy(Boleta, { id });
      if (!referencia) throw new NotFoundException('Boleta inexistente');
      const evento = await this.eventos.bloquearEvento(manager, referencia.eventoId);
      if (!evento) throw new NotFoundException('Evento inexistente');
      const boleta = await manager.findOneByOrFail(Boleta, { id });
      if (boleta.estado !== EstadoBoleta.ACTIVA) throw new ConflictException('La boleta no está activa');
      return this.marcarAnulada(manager, boleta);
    });
    publicarCambios(this.auditoria, actor, [cambio]);
    return cambio.estadoNuevo;
  }

  async emitir(manager: EntityManager, datos: Pick<Boleta, 'compraId' | 'eventoId' | 'localidadId' | 'clienteId' | 'centavos'>) {
    // El índice único también protege contra coincidencias entre eventos y réplicas.
    for (let intento = 0; intento < 4; intento++) {
      try {
        return await manager.save(Boleta, {
          ...datos, codigo: randomBytes(8).toString('hex').toUpperCase(), estado: EstadoBoleta.ACTIVA,
        });
      } catch (error: unknown) {
        if (!(error instanceof QueryFailedError) || error.driverError.code !== 'ER_DUP_ENTRY' || intento === 3) {
          throw error;
        }
      }
    }
    throw new Error('No se pudo generar un código único');
  }

  async anularPorEvento(manager: EntityManager, eventoId: string): Promise<CambioBoleteria[]> {
    const boletas = await manager.findBy(Boleta, { eventoId, estado: Not(EstadoBoleta.ANULADA) });
    const cambios: CambioBoleteria[] = [];
    for (const boleta of boletas) cambios.push(await this.marcarAnulada(manager, boleta));
    return cambios;
  }

  private async marcarAnulada(manager: EntityManager, boleta: Boleta) {
    const anterior = BoletaOutDto.desde(boleta);
    const nueva = await manager.save(Boleta, { ...boleta, estado: EstadoBoleta.ANULADA });
    return {
      entidad: 'Boleta', entidadId: boleta.id, accion: 'UPDATE',
      estadoAnterior: anterior, estadoNuevo: BoletaOutDto.desde(nueva),
    } satisfies CambioBoleteria;
  }
}
