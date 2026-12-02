import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ConflictException } from '@nestjs/common';
import type { DataSource, EntityManager } from 'typeorm';
import type { BoletaService } from '../boletas/interfaces/boleta-service.interface';
import type { EventosBoleteria, PublicadorBoleteria } from '../../contratos-ticketgo';
import { ComprasService } from './compras.service';

const actor = { id: 'cliente', rol: 'CLIENTE' } as const;
const dto = { eventoId: 'evento', items: [{ localidadId: 'vip', cantidad: 2 }] };

function servicio({ compradas = 0, vendidas = 0, estado = 'PUBLICADO' }: {
  compradas?: number; vendidas?: number; estado?: 'PUBLICADO' | 'CANCELADO';
} = {}) {
  let escrituras = 0;
  let bloqueo = false;
  const manager = {
    countBy: async (_: unknown, filtro: { clienteId?: string }) => {
      assert.ok(bloqueo);
      return filtro.clienteId ? compradas : vendidas;
    },
    save: async (_: unknown, fila: object) => {
      escrituras++;
      return { ...fila, id: 'compra', creadaEn: new Date() };
    },
  } as unknown as EntityManager;

  const datos = {
    transaction: async (_: string, operacion: (em: EntityManager) => Promise<unknown>) => operacion(manager),
  } as unknown as DataSource;
  const eventos: EventosBoleteria = {
    bloquearEvento: async (em: EntityManager) => {
      assert.equal(em, manager);
      bloqueo = true;
      return { id: 'evento', estado, fechaHora: new Date(Date.now() + 60000), organizadorId: 'organizador' };
    },
    consultarEvento: async () => null,
    consultarOferta: async () => ({ capacidad: 4, centavos: 9000 }),
  };
  const boletas = {
    emitir: async (em: EntityManager, datos: object) => {
      assert.equal(em, manager);
      return { ...datos, id: 'boleta-' + ++escrituras };
    },
  } as BoletaService;
  const auditoria: PublicadorBoleteria = { publicar: async () => {} };
  return { compras: new ComprasService(datos, eventos, boletas, auditoria), escrituras: () => escrituras };
}

test('rechaza una compra que excede seis boletas acumuladas', async () => {
  const { compras, escrituras } = servicio({ compradas: 5 });
  await assert.rejects(compras.comprar(actor, dto), ConflictException);
  assert.equal(escrituras(), 0);
});

test('rechaza falta de cupo y eventos cancelados', async () => {
  for (const caso of [servicio({ vendidas: 3 }), servicio({ estado: 'CANCELADO' })]) {
    await assert.rejects(caso.compras.comprar(actor, dto), ConflictException);
    assert.equal(caso.escrituras(), 0);
  }
});

test('crea dos boletas y usa el precio de la oferta', async () => {
  const respuesta = await servicio().compras.comprar(actor, dto);
  assert.equal(respuesta.boletas.length, 2);
  assert.equal(respuesta.totalCentavos, 18000);
});
