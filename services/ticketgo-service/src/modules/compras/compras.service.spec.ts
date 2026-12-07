import 'reflect-metadata';
import { ConflictException } from '@nestjs/common';
import { Not, type DataSource, type EntityManager } from 'typeorm';
import { EstadoBoleta } from '../boletas/entities/boleta.entity';
import type { EventosBoleteria, PublicadorBoleteria } from '../../contratos-ticketgo';
import type { BoletaService } from '../boletas/interfaces/boleta-service.interface';
import { ComprasService } from './compras.service';

const actor = { id: 'cliente', rol: 'CLIENTE' } as const;
const dto = { eventoId: 'evento', items: [{ localidadId: 'vip', cantidad: 2 }] };

function servicio({
  compradas = 0,
  vendidas = 0,
  estado = 'PUBLICADO',
}: {
  compradas?: number;
  vendidas?: number;
  estado?: 'PUBLICADO' | 'CANCELADO';
} = {}) {
  let escrituras = 0;
  let bloqueo = false;

  const manager = {
    countBy: async (_: unknown, filtro: { clienteId?: string; estado?: unknown }) => {
      expect(bloqueo).toBe(true);
      expect(filtro.estado).toEqual(Not(EstadoBoleta.ANULADA));
      return filtro.clienteId ? compradas : vendidas;
    },
    save: async (_: unknown, fila: object) => {
      escrituras++;
      return { ...fila, id: 'compra', creadaEn: new Date() };
    },
  } as unknown as EntityManager;

  const datos = {
    transaction: async (
      _: string,
      operacion: (em: EntityManager) => Promise<unknown>,
    ) => operacion(manager),
  } as unknown as DataSource;

  const eventos: EventosBoleteria = {
    bloquearEvento: async (em: EntityManager) => {
      expect(em).toBe(manager);
      bloqueo = true;
      return {
        id: 'evento',
        estado,
        fechaHora: new Date(Date.now() + 60000),
        organizadorId: 'organizador',
      };
    },
    consultarEvento: async () => null,
    consultarOferta: async () => ({ capacidad: 4, centavos: 9000 }),
  };

  const boletas = {
    emitir: async (em: EntityManager, datos: object) => {
      expect(em).toBe(manager);
      return { ...datos, id: 'boleta-' + ++escrituras };
    },
  } as BoletaService;

  const auditoria: PublicadorBoleteria = { publicar: async () => {} };

  return {
    compras: new ComprasService(datos, eventos, boletas, auditoria),
    escrituras: () => escrituras,
  };
}

test('rechaza una compra que excede seis boletas acumuladas', async () => {
  const { compras, escrituras } = servicio({ compradas: 5 });

  await expect(compras.comprar(actor, dto)).rejects.toThrow(ConflictException);
  expect(escrituras()).toBe(0);
});

test('rechaza falta de cupo y eventos cancelados', async () => {
  for (const caso of [servicio({ vendidas: 3 }), servicio({ estado: 'CANCELADO' })]) {
    await expect(caso.compras.comprar(actor, dto)).rejects.toThrow(ConflictException);
    expect(caso.escrituras()).toBe(0);
  }
});

test('crea dos boletas y usa el precio de la oferta', async () => {
  const respuesta = await servicio().compras.comprar(actor, dto);

  expect(respuesta.boletas).toHaveLength(2);
  expect(respuesta.totalCentavos).toBe(18000);
});

test('permite completar seis boletas vigentes', async () => {
  const { compras } = servicio({ compradas: 4 });

  await expect(compras.comprar(actor, dto)).resolves.toMatchObject({ totalCentavos: 18000 });
});
