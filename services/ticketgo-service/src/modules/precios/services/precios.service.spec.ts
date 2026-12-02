import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { PreciosService } from './precios.service';
import { EstadoEvento } from '../../eventos/entities/evento.entity';

describe('PreciosService', () => {
  let service: PreciosService;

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

  beforeEach(() => {
    jest.resetAllMocks();

    repo.transaccion.mockImplementation(
      async (callback) => callback({}),
    );

    repo.evento.mockResolvedValue({ ...evento });
    repo.listar.mockResolvedValue([]);

    repo.localidad.mockResolvedValue({
      id: 'localidad-1',
      escenarioId: 'escenario-1',
      capacidad: 200,
    });

    service = new PreciosService(
      repo as any,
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
    service = new PreciosService(repo as any);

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
});