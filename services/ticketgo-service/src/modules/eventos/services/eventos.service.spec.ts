import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';

import { EventosService } from './eventos.service';
import { EstadoEvento } from '../entities/evento.entity';

describe('EventosService', () => {
  let service: EventosService;

  const tx = {};

  const repo = {
    buscar: jest.fn(),
    escenario: jest.fn(),
    guardar: jest.fn(),
    listar: jest.fn(),
    transaccion: jest.fn(),
  };

  const precios = {
    listar: jest.fn(),
  };

  const boletas = {
    anularPorEvento: jest.fn(),
  };

  const auditoria = {
    publicar: jest.fn(),
  };

  const admin = {
    sub: 'admin-1',
    rol: 'ADMIN' as const,
  };

  const cliente = {
    sub: 'cliente-1',
    rol: 'CLIENTE' as const,
  };

  const organizador = {
    sub: 'organizador-2',
    rol: 'ORGANIZADOR' as const,
  };

  const evento = {
    id: 'evento-1',
    nombre: 'Concierto',
    escenarioId: 'escenario-1',
    organizadorId: 'organizador-1',
    estado: EstadoEvento.BORRADOR,
    fechaHora: new Date('2099-06-20T19:00:00Z'),
    descripcion: null,
    publicadoEn: null,
    canceladoEn: null,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    repo.transaccion.mockImplementation(
      async (callback) => callback(tx),
    );

    repo.buscar.mockResolvedValue({ ...evento });
    precios.listar.mockResolvedValue([]);
    boletas.anularPorEvento.mockResolvedValue([]);

    service = new EventosService(
      repo as any,
      precios as any,
      boletas as any,
      auditoria as any,
    );
  });

  it('debe impedir que un cliente cree eventos', async () => {
    await expect(
      service.crear(
        {
          nombre: 'Concierto',
          escenarioId: 'escenario-1',
          fechaHora: '2099-06-20T19:00:00Z',
        },
        cliente as any,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('debe rechazar eventos con fechas pasadas', async () => {
    await expect(
      service.crear(
        {
          nombre: 'Concierto',
          escenarioId: 'escenario-1',
          fechaHora: '2000-01-01T19:00:00Z',
        },
        admin as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe impedir publicar eventos sin precios', async () => {
    await expect(
      service.publicar('evento-1', admin as any),
    ).rejects.toThrow(ConflictException);

    expect(repo.guardar).not.toHaveBeenCalled();
  });

  it('debe impedir modificar eventos publicados', async () => {
    repo.buscar.mockResolvedValue({
      ...evento,
      estado: EstadoEvento.PUBLICADO,
    });

    await expect(
      service.actualizar(
        'evento-1',
        { nombre: 'Nuevo nombre' },
        admin as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe impedir modificar eventos de otro organizador', async () => {
    await expect(
      service.actualizar(
        'evento-1',
        { nombre: 'Nuevo nombre' },
        organizador as any,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('debe rechazar eventos inexistentes', async () => {
    repo.buscar.mockResolvedValue(null);

    await expect(
      service.obtener('inexistente', admin as any),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe impedir cancelar eventos ya cancelados', async () => {
    repo.buscar.mockResolvedValue({
      ...evento,
      estado: EstadoEvento.CANCELADO,
    });

    await expect(
      service.cancelar('evento-1', admin as any),
    ).rejects.toThrow(ConflictException);

    expect(boletas.anularPorEvento)
      .not.toHaveBeenCalled();
  });

  it('debe impedir vender boletas de eventos en borrador', async () => {
    await expect(
      service.obtenerParaVenta(
        'evento-1',
        tx as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe rechazar la cancelacion sin integracion de boletas', async () => {
    service = new EventosService(
      repo as any,
      precios as any,
    );

    await expect(
      service.cancelar('evento-1', admin as any),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('debe impedir vender boletas de eventos pasados', async () => {
    repo.buscar.mockResolvedValue({
      ...evento,
      estado: EstadoEvento.PUBLICADO,
      fechaHora: new Date('2000-01-01'),
    });

    await expect(
      service.obtenerParaVenta(
        'evento-1',
        tx as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe permitir la venta de eventos publicados y futuros', async () => {
    const publicado = {
      ...evento,
      estado: EstadoEvento.PUBLICADO,
    };

    repo.buscar.mockResolvedValue(publicado);

    await expect(
      service.obtenerParaVenta(
        'evento-1',
        tx as any,
      ),
    ).resolves.toEqual(publicado);
  });

  it('debe rechazar usuarios sin autenticacion', async () => {
    await expect(
      service.obtener('evento-1', {} as any),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe ocultar eventos en borrador a los clientes', async () => {
    await expect(
      service.obtener('evento-1', cliente as any),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe rechazar rangos de fechas invalidos', async () => {
    await expect(
      service.listar(
        {
          page: 1,
          limit: 10,
          desde: '2099-12-01',
          hasta: '2099-01-01',
        } as any,
        admin as any,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});