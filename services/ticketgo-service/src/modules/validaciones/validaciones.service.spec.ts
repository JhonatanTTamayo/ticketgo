import 'reflect-metadata';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { DataSource, EntityManager } from 'typeorm';
import type { EventosBoleteria } from '../../contratos-ticketgo';
import { EstadoBoleta } from '../boletas/entities/boleta.entity';
import { ValidacionesService } from './validaciones.service';

test('rechaza a un organizador ajeno y evita validar una boleta usada', async () => {
  const boleta = { id: 'boleta', eventoId: 'evento', estado: EstadoBoleta.USADA };

  const manager = {
    findOneBy: async () => boleta,
    findOneByOrFail: async () => boleta,
  } as unknown as EntityManager;

  const datos = {
    transaction: async (
      _: string,
      operacion: (em: EntityManager) => Promise<unknown>,
    ) => operacion(manager),
  } as unknown as DataSource;

  const eventos: EventosBoleteria = {
    bloquearEvento: async () => ({
      id: 'evento',
      organizadorId: 'dueño',
      estado: 'PUBLICADO',
      fechaHora: new Date(),
    }),
    consultarEvento: async () => null,
    consultarOferta: async () => null,
  };

  const servicio = new ValidacionesService(datos, eventos, {
    publicar: async () => {},
  });
  const dto = { codigo: '8D5226635A01FCE3' };

  await expect(
    servicio.validar({ id: 'ajeno', rol: 'ORGANIZADOR' }, dto),
  ).rejects.toThrow(ForbiddenException);

  await expect(
    servicio.validar({ id: 'dueño', rol: 'ORGANIZADOR' }, dto),
  ).rejects.toThrow(ConflictException);
});