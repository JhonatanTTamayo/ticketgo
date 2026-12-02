import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { DataSource, EntityManager } from 'typeorm';
import type { EventosBoleteria } from '../../contratos-ticketgo';
import { BoletasService } from './boletas.service';
import { EstadoBoleta } from './entities/boleta.entity';

test('cancelar anula también las boletas usadas y conserva su estado anterior', async () => {
  const manager = {
    findBy: async () => [
      { id: '1', estado: EstadoBoleta.ACTIVA },
      { id: '2', estado: EstadoBoleta.USADA },
    ],
    save: async (_: unknown, fila: object) => fila,
  } as unknown as EntityManager;
  const servicio = new BoletasService({} as DataSource, {} as EventosBoleteria, {
    publicar: async () => {},
  });
  const cambios = await servicio.anularPorEvento(manager, 'evento');
  assert.deepEqual(cambios.map((cambio) => cambio.estadoAnterior), [
    { id: '1', estado: EstadoBoleta.ACTIVA, eventoId: undefined, localidadId: undefined, codigo: undefined, centavos: undefined },
    { id: '2', estado: EstadoBoleta.USADA, eventoId: undefined, localidadId: undefined, codigo: undefined, centavos: undefined },
  ]);
  assert.ok(cambios.every((cambio) => 'estado' in cambio.estadoNuevo && cambio.estadoNuevo.estado === EstadoBoleta.ANULADA));
});
