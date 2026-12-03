import 'reflect-metadata';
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

  expect(cambios.map((cambio) => cambio.estadoAnterior)).toStrictEqual([
    {
      id: '1',
      estado: EstadoBoleta.ACTIVA,
      eventoId: undefined,
      localidadId: undefined,
      codigo: undefined,
      centavos: undefined,
    },
    {
      id: '2',
      estado: EstadoBoleta.USADA,
      eventoId: undefined,
      localidadId: undefined,
      codigo: undefined,
      centavos: undefined,
    },
  ]);

  for (const cambio of cambios) {
    expect(cambio.estadoNuevo).toMatchObject({ estado: EstadoBoleta.ANULADA });
  }
});