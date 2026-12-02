import { Injectable } from '@nestjs/common';
import { DataSource, Not } from 'typeorm';
import type { EntityManager } from 'typeorm';
import type { EventosBoleteria } from '../../contratos-ticketgo';
import { Boleta, EstadoBoleta } from '../../modules/boletas/entities/boleta.entity';
import { Evento } from '../../modules/eventos/entities/evento.entity';
import { Localidad } from '../../modules/localidades/entities/localidad.entity';
import { PrecioLocalidad } from '../../modules/precios/entities/precio-localidad.entity';
import type { IBoletaConteo } from '../../modules/precios/interfaces/precios-service.interface';

@Injectable()
export class EventosBoleteriaTypeOrm implements EventosBoleteria, IBoletaConteo {
  constructor(private readonly datos: DataSource) {}

  async contarVendidasPorLocalidad(
    eventoId: string,
    manager = this.datos.manager,
  ): Promise<Record<string, number>> {
    const boletas = await manager.find(Boleta, {
      select: { localidadId: true },
      where: { eventoId, estado: Not(EstadoBoleta.ANULADA) },
    });

    const conteos: Record<string, number> = {};
    for (const { localidadId } of boletas) {
      conteos[localidadId] = (conteos[localidadId] ?? 0) + 1;
    }
    return conteos;
  }

  bloquearEvento(manager: EntityManager, id: string) {
    return manager.findOne(Evento, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
  }

  consultarEvento(manager: EntityManager, id: string) {
    return manager.findOneBy(Evento, { id });
  }

  async consultarOferta(
    manager: EntityManager,
    eventoId: string,
    localidadId: string,
  ) {
    const precio = await manager.findOneBy(PrecioLocalidad, {
      eventoId,
      localidadId,
    });
    if (!precio) return null;

    const localidad = await manager.findOne(Localidad, {
      where: { id: localidadId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!localidad) return null;

    const [entero, decimales = ''] = precio.precio.split('.');
    const centavos = Number(entero) * 100 + Number(decimales.padEnd(2, '0'));

    return { capacidad: localidad.capacidad, centavos };
  }
}