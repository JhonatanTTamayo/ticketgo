import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { EscenariosService } from './escenarios.service';

describe('EscenariosService', () => {
  let service: EscenariosService;

  const tx = {};

  const db = {
    transaction: jest.fn(),
  };

  const repo = {
    find: jest.fn(),
    list: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const localidades = {
    list: jest.fn(),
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

  const escenario = {
    id: 'escenario-1',
    nombre: 'Teatro Principal',
    direccion: 'Calle 23',
    ciudad: 'Manizales',
    capacidad: 1000,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    db.transaction.mockImplementation(
      async (_, callback) => callback(tx),
    );

    repo.find.mockResolvedValue(escenario);
    localidades.list.mockResolvedValue([]);

    service = new EscenariosService(
      db as any,
      repo as any,
      localidades as any,
      audit as any,
    );
  });

  it('debe rechazar un escenario inexistente', async () => {
    repo.find.mockResolvedValue(null);

    await expect(
      service.obtener('inexistente'),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe impedir reducir la capacidad por debajo de la asignada', async () => {
    localidades.list.mockResolvedValue([
      {
        escenarioId: escenario.id,
        capacidad: 800,
      },
    ]);

    await expect(
      service.actualizar(
        escenario.id,
        { capacidad: 500 },
        actor as any,
      ),
    ).rejects.toThrow(ConflictException);

    expect(repo.save).not.toHaveBeenCalled();
  });

  it('debe rechazar escenarios duplicados', async () => {
    repo.save.mockRejectedValue({
      driverError: { code: 'ER_DUP_ENTRY' },
    });

    await expect(
      service.crear(
        {
          nombre: 'Teatro Principal',
          direccion: 'Calle 23',
          ciudad: 'Manizales',
          capacidad: 1000,
        },
        actor as any,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe impedir eliminar escenarios con dependencias', async () => {
    repo.remove.mockRejectedValue({
      driverError: {
        code: 'ER_ROW_IS_REFERENCED_2',
      },
    });

    await expect(
      service.eliminar(
        escenario.id,
        actor as any,
      ),
    ).rejects.toThrow(ConflictException);
  });
});