import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, Not } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { BoletaOutDto } from '../boletas/dto/boleta-out.dto';
import { Boleta, EstadoBoleta } from '../boletas/entities/boleta.entity';
import type { BoletaService } from '../boletas/interfaces/boleta-service.interface';
import { BOLETA_SERVICE } from '../boletas/tokens/boleta.tokens';
import {
  EVENTOS_BOLETERIA,
  PUBLICADOR_BOLETERIA,
  exigirRol,
  publicarCambios,
} from '../../contratos-ticketgo';
import type {
  Actor,
  CambioBoleteria,
  EventosBoleteria,
  PublicadorBoleteria,
} from '../../contratos-ticketgo';
import type { CompraInDto } from './dto/compra-in.dto';
import type { CompraOutDto } from './dto/compra-out.dto';
import { Compra } from './entities/compra.entity';
import type { CompraService } from './interfaces/compra-service.interface';

@Injectable()
export class ComprasService implements CompraService {
  constructor(
    private readonly datos: DataSource,
    @Inject(EVENTOS_BOLETERIA) private readonly eventos: EventosBoleteria,
    @Inject(BOLETA_SERVICE) private readonly boletas: BoletaService,
    @Inject(PUBLICADOR_BOLETERIA) private readonly auditoria: PublicadorBoleteria,
  ) {}

  async comprar(actor: Actor, dto: CompraInDto) {
    exigirRol(actor, 'CLIENTE');

    const { respuesta, cambios } = await this.datos.transaction(
      'READ COMMITTED',
      async (manager) => {
        // El mismo bloqueo del evento protege el límite entre localidades.
        const evento = await this.eventos.bloquearEvento(manager, dto.eventoId);
        if (!evento) throw new NotFoundException('Evento inexistente');

        if (
          evento.estado !== 'PUBLICADO' ||
          evento.fechaHora.getTime() <= Date.now()
        ) {
          throw new ConflictException('El evento no está disponible para venta');
        }

        const solicitadas = dto.items.reduce(
          (total, item) => total + item.cantidad,
          0,
        );
        const compradas = await manager.countBy(Boleta, {
          eventoId: evento.id,
          clienteId: actor.id,
          estado: Not(EstadoBoleta.ANULADA),
        });

        if (compradas + solicitadas > 6) {
          throw new ConflictException('Máximo seis boletas por cliente y evento');
        }

        const unidades: { localidadId: string; centavos: number }[] = [];

        // Las compras simultáneas adquieren los bloqueos en el mismo orden.
        const items = [...dto.items].sort((a, b) =>
          a.localidadId.localeCompare(b.localidadId),
        );

        for (const item of items) {
          const oferta = await this.eventos.consultarOferta(
            manager,
            evento.id,
            item.localidadId,
          );
          if (!oferta) {
            throw new ConflictException('La localidad no está a la venta');
          }

          const vendidas = await manager.countBy(Boleta, {
            eventoId: evento.id,
            localidadId: item.localidadId,
            estado: Not(EstadoBoleta.ANULADA),
          });

          if (vendidas + item.cantidad > oferta.capacidad) {
            throw new ConflictException('Cupo insuficiente');
          }

          for (let i = 0; i < item.cantidad; i++) {
            unidades.push({
              localidadId: item.localidadId,
              centavos: oferta.centavos,
            });
          }
        }

        const compra = await manager.save(Compra, {
          eventoId: evento.id,
          clienteId: actor.id,
          totalCentavos: unidades.reduce((total, item) => total + item.centavos, 0),
        });

        const boletas: Boleta[] = [];
        for (const unidad of unidades) {
          const boleta = await this.boletas.emitir(manager, {
            ...unidad,
            compraId: compra.id,
            eventoId: evento.id,
            clienteId: actor.id,
          });
          boletas.push(boleta);
        }

        const respuesta = this.respuesta(compra, boletas);
        const cambios: CambioBoleteria[] = [
          {
            entidad: 'Compra',
            entidadId: compra.id,
            accion: 'CREATE',
            estadoAnterior: null,
            estadoNuevo: respuesta,
          },
          ...respuesta.boletas.map((boleta): CambioBoleteria => ({
            entidad: 'Boleta',
            entidadId: boleta.id,
            accion: 'CREATE',
            estadoAnterior: null,
            estadoNuevo: boleta,
          })),
        ];

        return { respuesta, cambios };
      },
    );

    publicarCambios(this.auditoria, actor, cambios);
    return respuesta;
  }

  async listarDelCliente(actor: Actor) {
    exigirRol(actor, 'CLIENTE');
    return this.listar({ clienteId: actor.id });
  }

  async listarTodas(actor: Actor) {
    exigirRol(actor, 'ADMIN');
    return this.listar({});
  }

  async consultar(actor: Actor, id: string) {
    exigirRol(actor, 'CLIENTE', 'ADMIN');
    const compra = await this.datos.manager.findOneBy(Compra, { id });

    if (!compra) throw new NotFoundException('Compra inexistente');
    if (actor.rol === 'CLIENTE' && compra.clienteId !== actor.id) {
      throw new ForbiddenException();
    }

    return this.detalle(this.datos.manager, compra);
  }

  private async listar(filtros: { clienteId?: string }) {
    const manager = this.datos.manager;
    const compras = await manager.findBy(Compra, filtros);
    return Promise.all(compras.map((compra) => this.detalle(manager, compra)));
  }

  private async detalle(manager: EntityManager, compra: Compra) {
    const boletas = await manager.findBy(Boleta, { compraId: compra.id });
    return this.respuesta(compra, boletas);
  }

  private respuesta(
    { id, eventoId, totalCentavos, creadaEn }: Compra,
    boletas: Boleta[],
  ): CompraOutDto {
    return {
      id,
      eventoId,
      totalCentavos,
      creadaEn,
      boletas: boletas.map(BoletaOutDto.desde),
    };
  }
}
