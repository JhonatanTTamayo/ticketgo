import { Injectable } from '@nestjs/common';
import { DataSource, In, Not } from 'typeorm';
import type { FindOptionsWhere } from 'typeorm';
import { Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Boleta, EstadoBoleta } from '../../boletas/entities/boleta.entity';
import { Evento, EstadoEvento } from '../../eventos/entities/evento.entity';
import { PrecioLocalidad } from '../../precios/entities/precio-localidad.entity';
import type {
  ConteoBoletas,
  EventoReporte,
  FiltroEventosReporte,
  IReportesRepository,
  LocalidadOfertada,
} from '../interfaces/reportes-repository.interface';

@Injectable()
export class ReportesTypeOrmRepository implements IReportesRepository {
  constructor(private readonly dataSource: DataSource) {}

  findEvento(eventoId: string): Promise<EventoReporte | null> {
    return this.dataSource.getRepository(Evento).findOne({
      where: { id: eventoId },
      select: ['id', 'nombre', 'organizadorId', 'estado', 'fechaHora'],
    });
  }

  findEventos(filtro: FiltroEventosReporte): Promise<[EventoReporte[], number]> {
    // Los borradores no se han puesto a la venta, así que no aparecen en el resumen.
    const where: FindOptionsWhere<Evento> = {
      estado: Not(EstadoEvento.BORRADOR),
    };
    if (filtro.organizadorId) where.organizadorId = filtro.organizadorId;
    if (filtro.desde && filtro.hasta) {
      where.fechaHora = Between(filtro.desde, filtro.hasta);
    } else if (filtro.desde) {
      where.fechaHora = MoreThanOrEqual(filtro.desde);
    } else if (filtro.hasta) {
      where.fechaHora = LessThanOrEqual(filtro.hasta);
    }

    return this.dataSource.getRepository(Evento).findAndCount({
      where,
      select: ['id', 'nombre', 'organizadorId', 'estado', 'fechaHora'],
      order: { fechaHora: 'DESC' },
      skip: (filtro.page - 1) * filtro.limit,
      take: filtro.limit,
    });
  }

  async findLocalidadesOfertadas(eventoIds: string[]): Promise<LocalidadOfertada[]> {
    if (eventoIds.length === 0) return [];
    const precios = await this.dataSource.getRepository(PrecioLocalidad).find({
      where: { eventoId: In(eventoIds) },
      relations: { localidad: true },
      order: { localidad: { nombre: 'ASC' } },
    });
    return precios.map((precio) => ({
      eventoId: precio.eventoId,
      localidadId: precio.localidadId,
      nombre: precio.localidad.nombre,
      capacidad: precio.localidad.capacidad,
    }));
  }

  async contarBoletas(eventoIds: string[]): Promise<ConteoBoletas[]> {
    if (eventoIds.length === 0) return [];
    const filas = await this.dataSource
      .getRepository(Boleta)
      .createQueryBuilder('boleta')
      .select('boleta.eventoId', 'eventoId')
      .addSelect('boleta.localidadId', 'localidadId')
      .addSelect('boleta.estado', 'estado')
      .addSelect('COUNT(boleta.id)', 'cantidad')
      .addSelect('SUM(boleta.centavos)', 'centavos')
      .where('boleta.eventoId IN (:...eventoIds)', { eventoIds })
      .groupBy('boleta.eventoId')
      .addGroupBy('boleta.localidadId')
      .addGroupBy('boleta.estado')
      .getRawMany<{
        eventoId: string;
        localidadId: string;
        estado: EstadoBoleta;
        cantidad: string;
        centavos: string | null;
      }>();

    // MySQL devuelve COUNT y SUM como texto.
    return filas.map((fila) => ({
      eventoId: fila.eventoId,
      localidadId: fila.localidadId,
      estado: fila.estado,
      cantidad: Number(fila.cantidad),
      centavos: Number(fila.centavos ?? 0),
    }));
  }
}
