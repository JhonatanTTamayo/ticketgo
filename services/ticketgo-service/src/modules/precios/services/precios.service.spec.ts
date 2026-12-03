import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { PreciosService } from './precios.service';
import { Evento, EstadoEvento } from '../../eventos/entities/evento.entity';
import { Localidad } from '../../localidades/entities/localidad.entity';
import { PrecioLocalidad } from '../entities/precio-localidad.entity';

describe('PreciosService', () => {
  let service: PreciosService;
  const tx = {
    getRepository: jest.fn(),
  };

  const db = {
    transaction: jest.fn(),
    manager: tx,
  };

  const repo = {
    evento: jest.fn(),
    localidad: jest.fn(),
    listar: jest.fn(),
    guardar: jest.fn(),
    eliminar: jest.fn(),
    bloquear: jest.fn(),
    transaccion: jest.fn(),
  };

  const conteo = {
    contarVendidasPorLocalidad: jest.fn(),
  };

  const admin = {
    sub: 'admin-1',
    rol: 'ADMIN' as const,
  };

  const cliente = {
    sub: 'cliente-1',
    rol: 'CLIENTE' as const,
  };

  const evento = {
    id: 'evento-1',
    escenarioId: 'escenario-1',
    organizadorId: 'organizador-1',
    estado: EstadoEvento.BORRADOR,
  };

  const precioRegistrado = {
    id: 'precio-1',
    eventoId: 'evento-1',
    localidadId: 'localidad-1',
    precio: '50000.00',
    localidad: {
      id: 'localidad-1',
      nombre: 'VIP',
      escenarioId: 'escenario-1',
      capacidad: 200,
    },
  };

  beforeEach(() => {
    jest.resetAllMocks();

    tx.getRepository.mockImplementation(entity => {
      if (entity === Evento) {
        return {
          findOne: repo.evento,
        };
      }

      if (entity === Localidad) {
        return {
          findOneBy: repo.localidad,
        };
      }

      if (entity === PrecioLocalidad) {
        return {
          find: repo.listar,
          save: repo.guardar,
          delete: repo.eliminar,
        };
      }

      throw new Error('Entidad desconocida');
    });

    db.transaction.mockImplementation(
      async callback => callback(tx),
    );
    repo.evento.mockResolvedValue({ ...evento });
    repo.listar.mockResolvedValue([]);

    repo.localidad.mockResolvedValue({
      id: 'localidad-1',
      escenarioId: 'escenario-1',
      capacidad: 200,
    });

    service = new PreciosService(
      db as any,
      conteo as any,
    );
  });

  it('debe rechazar precios negativos', async () => {
    await expect(
      service.definir(
        'evento-1',
        {
          precios: [
            {
              localidadId: 'localidad-1',
              precio: -5000,
            },
          ],
        },
        admin as any,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe rechazar precios iguales a cero', async () => {
    await expect(
      service.definir(
        'evento-1',
        {
          precios: [
            {
              localidadId: 'localidad-1',
              precio: 0,
            },
          ],
        },
        admin as any,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe rechazar localidades repetidas', async () => {
    await expect(
      service.definir(
        'evento-1',
        {
          precios: [
            {
              localidadId: 'localidad-1',
              precio: 50000,
            },
            {
              localidadId: 'localidad-1',
              precio: 80000,
            },
          ],
        },
        admin as any,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe rechazar localidades de otro escenario', async () => {
    repo.localidad.mockResolvedValue({
      id: 'localidad-1',
      escenarioId: 'otro-escenario',
    });

    await expect(
      service.definir(
        'evento-1',
        {
          precios: [
            {
              localidadId: 'localidad-1',
              precio: 50000,
            },
          ],
        },
        admin as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe impedir modificar precios de eventos publicados', async () => {
    repo.evento.mockResolvedValue({
      ...evento,
      estado: EstadoEvento.PUBLICADO,
    });

    await expect(
      service.definir(
        'evento-1',
        {
          precios: [
            {
              localidadId: 'localidad-1',
              precio: 50000,
            },
          ],
        },
        admin as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe impedir que un cliente defina precios', async () => {
    await expect(
      service.definir(
        'evento-1',
        {
          precios: [
            {
              localidadId: 'localidad-1',
              precio: 50000,
            },
          ],
        },
        cliente as any,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('debe rechazar la eliminacion de un precio inexistente', async () => {
    await expect(
      service.quitar(
        'evento-1',
        'localidad-inexistente',
        admin as any,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe rechazar la disponibilidad si falta el conteo de boletas', async () => {
    service = new PreciosService(db as any);

    repo.evento.mockResolvedValue({
      ...evento,
      estado: EstadoEvento.PUBLICADO,
    });

    repo.listar.mockResolvedValue([
      {
        localidadId: 'localidad-1',
        precio: '50000.00',
      },
    ]);

    await expect(
      service.listar('evento-1'),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('debe definir precios correctamente', async () => {
    repo.listar
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([precioRegistrado]);

    const resultado = await service.definir(
    'evento-1',
    {
      precios: [
        {
          localidadId: 'localidad-1',
          precio: 50000,
        },
      ],
    },
    admin,
    );

    expect(resultado).toHaveLength(1);
    expect(resultado[0].precio).toBe(50000);
    expect(repo.guardar).toHaveBeenCalled();
  });

  it('debe consultar los precios correctamente', async () => {
  repo.listar.mockResolvedValue([precioRegistrado]);

  const resultado = await service.consultar(
    'evento-1',
    admin,
  );

  expect(resultado[0].localidadNombre).toBe('VIP');
  expect(resultado[0].precio).toBe(50000);
  expect(resultado[0].disponibles).toBe(200);
});

  it('debe actualizar un precio existente', async () => {
  repo.listar
    .mockResolvedValueOnce([precioRegistrado])
    .mockResolvedValueOnce([
      {
        ...precioRegistrado,
        precio: '80000.00',
      },
    ]);

  const resultado = await service.definir(
    'evento-1',
    {
      precios: [
        {
          localidadId: 'localidad-1',
          precio: 80000,
        },
      ],
    },
    admin,
  );

  expect(resultado[0].precio).toBe(80000);

  expect(repo.guardar).toHaveBeenCalledWith(
    expect.objectContaining({
      id: 'precio-1',
      precio: '80000.00',
    }),
  );
});

  it('debe eliminar un precio correctamente', async () => {
  repo.listar.mockResolvedValue([precioRegistrado]);

  await service.quitar(
    'evento-1',
    'localidad-1',
    admin,
  );

  expect(repo.eliminar).toHaveBeenCalledWith(
    'precio-1',
  );
});

  it('debe calcular las boletas disponibles', async () => {
  repo.evento.mockResolvedValue({
    ...evento,
    estado: EstadoEvento.PUBLICADO,
  });

  repo.listar.mockResolvedValue([precioRegistrado]);

  conteo.contarVendidasPorLocalidad.mockResolvedValue({
    'localidad-1': 50,
  });

  const resultado = await service.listar('evento-1');

  expect(resultado[0].capacidad).toBe(200);
  expect(resultado[0].vendidas).toBe(50);
  expect(resultado[0].disponibles).toBe(150);
});

  it('debe obtener precios con bloqueo', async () => {
  repo.listar.mockResolvedValue([precioRegistrado]);

  const resultado = await service.obtenerConBloqueo(
    'evento-1',
    ['localidad-1'],
    tx as any,
  );

  expect(resultado).toEqual([
    {
      localidadId: 'localidad-1',
      precio: 50000,
      capacidad: 200,
    },
  ]);

  expect(repo.listar).toHaveBeenCalledWith(
    expect.objectContaining({
      lock: {
        mode: 'pessimistic_write',
      },
    }),
  );
  });
});
