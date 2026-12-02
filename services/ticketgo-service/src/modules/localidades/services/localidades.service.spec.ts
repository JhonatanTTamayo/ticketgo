import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { LocalidadesService } from './localidades.service';

describe('LocalidadesService', () => {
  let service: LocalidadesService;

  const tx = {
    find: jest.fn(),
  };

  const db = {
    transaction: jest.fn(),
  };

  const repo = {
    find: jest.fn(),
    list: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const escenarios = {
    find: jest.fn(),
  };

  const audit = {
    publishChange: jest.fn(),
  };

  const actor = {
    sub: 'admin-1',
    rol: 'ADMIN' as const,
    email: 'admin@test.com',
    ip: '127.0.0.1',
  };

  const localidad = {
    id: 'localidad-1',
    nombre: 'VIP',
    escenarioId: 'escenario-1',
    capacidad: 200,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    db.transaction.mockImplementation(
      async (_, callback) => callback(tx),
    );

    escenarios.find.mockResolvedValue({
      id: 'escenario-1',
      capacidad: 1000,
    });

    repo.find.mockResolvedValue({ ...localidad });
    repo.list.mockResolvedValue([]);
    tx.find.mockResolvedValue([]);

    service = new LocalidadesService(
      db as any,
      repo as any,
      escenarios as any,
      audit as any,
    );
  });

  it('debe rechazar un escenario inexistente', async () => {
    escenarios.find.mockResolvedValue(null);

    await expect(
      service.crear(
        'inexistente',
        { nombre: 'VIP', capacidad: 200 },
        actor as any,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe impedir superar la capacidad del escenario', async () => {
    repo.list.mockResolvedValue([
      {
        id: 'localidad-2',
        escenarioId: 'escenario-1',
        capacidad: 900,
      },
    ]);

    await expect(
      service.crear(
        'escenario-1',
        { nombre: 'VIP', capacidad: 200 },
        actor as any,
      ),
    ).rejects.toThrow(ConflictException);

    expect(repo.save).not.toHaveBeenCalled();
  });

  it('debe rechazar localidades duplicadas', async () => {
    repo.save.mockRejectedValue({
      driverError: { code: 'ER_DUP_ENTRY' },
    });

    await expect(
      service.crear(
        'escenario-1',
        { nombre: 'VIP', capacidad: 200 },
        actor as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe rechazar una localidad inexistente', async () => {
    repo.find.mockResolvedValue(null);

    await expect(
      service.actualizar(
        'inexistente',
        { capacidad: 300 },
        actor as any,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe impedir reducir la capacidad por debajo de las boletas vendidas', async () => {
    tx.find.mockResolvedValue([
      { eventoId: 'evento-1' },
      { eventoId: 'evento-1' },
      { eventoId: 'evento-1' },
    ]);

    await expect(
      service.actualizar(
        'localidad-1',
        { capacidad: 2 },
        actor as any,
      ),
    ).rejects.toThrow(
      'La capacidad es menor que las boletas vendidas',
    );

    expect(tx.find).toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('debe impedir eliminar localidades con dependencias', async () => {
    repo.remove.mockRejectedValue({
      driverError: {
        code: 'ER_ROW_IS_REFERENCED_2',
      },
    });

    await expect(
      service.eliminar(
        'localidad-1',
        actor as any,
      ),
    ).rejects.toThrow(ConflictException);
  });
});