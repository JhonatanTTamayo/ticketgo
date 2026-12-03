import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { EscenariosService } from './escenarios.service';
import { Escenario } from '../entities/escenario.entity';
import { Localidad } from '../../localidades/entities/localidad.entity';

describe('EscenariosService', () => {
  let service: EscenariosService;

  const repo = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };

  const localidades = {
    find: jest.fn(),
  };

  const tx = {
    getRepository: jest.fn(),
  };

  const db = {
    transaction: jest.fn(),
    getRepository: jest.fn(),
    manager: tx,
  };

  const audit = {
    publishChange: jest.fn(),
  };

  const actor = {
    sub: 'admin-1',
    rol: 'ADMIN',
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

    tx.getRepository.mockImplementation(entity => {
      if (entity === Escenario) return repo;
      if (entity === Localidad) return localidades;

      throw new Error('Entidad desconocida');
    });

    db.getRepository.mockImplementation(
      entity => tx.getRepository(entity),
    );

    db.transaction.mockImplementation(
      async (_, callback) => callback(tx),
    );

    repo.findOne.mockResolvedValue({ ...escenario });
    repo.find.mockResolvedValue([escenario]);
    repo.save.mockResolvedValue(escenario);
    localidades.find.mockResolvedValue([]);

    service = new EscenariosService(
      db as any,
      audit as any,
    );
  });

  it('rechaza un escenario inexistente', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(
      service.obtener('inexistente'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza reducir la capacidad por debajo de la asignada', async () => {
    localidades.find.mockResolvedValue([
      {
        escenarioId: escenario.id,
        capacidad: 800,
      },
    ]);

    await expect(
      service.actualizar(
        escenario.id,
        { capacidad: 500 },
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(repo.save).not.toHaveBeenCalled();
  });

  it('rechaza escenarios duplicados', async () => {
    repo.save.mockRejectedValue({
      driverError: {
        code: 'ER_DUP_ENTRY',
      },
    });

    await expect(
      service.crear(
        {
          nombre: escenario.nombre,
          direccion: escenario.direccion,
          ciudad: escenario.ciudad,
          capacidad: escenario.capacidad,
        },
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza eliminar escenarios con dependencias', async () => {
    repo.delete.mockRejectedValue({
      driverError: {
        code: 'ER_ROW_IS_REFERENCED_2',
      },
    });

    await expect(
      service.eliminar(escenario.id, actor),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('crea un escenario correctamente', async () => {
    const resultado = await service.crear(
      {
        nombre: escenario.nombre,
        direccion: escenario.direccion,
        ciudad: escenario.ciudad,
        capacidad: escenario.capacidad,
      },
      actor,
    );

    expect(resultado.id).toBe(escenario.id);
    expect(resultado.capacidadDisponible).toBe(1000);
    expect(audit.publishChange).toHaveBeenCalled();
  });

  it('lista los escenarios correctamente', async () => {
    const resultado = await service.listar(1, 10);

    expect(resultado.total).toBe(1);
    expect(resultado.data[0].nombre).toBe(
      escenario.nombre,
    );
  });

  it('consulta un escenario con sus localidades', async () => {
    localidades.find.mockResolvedValue([
      {
        id: 'localidad-1',
        nombre: 'VIP',
        escenarioId: escenario.id,
        capacidad: 200,
      },
    ]);

    const resultado = await service.obtener(
      escenario.id,
    );

    expect(resultado.capacidadAsignada).toBe(200);
    expect(resultado.capacidadDisponible).toBe(800);
    expect(resultado.localidades).toHaveLength(1);
  });

  it('actualiza un escenario correctamente', async () => {
    repo.save.mockResolvedValue({
      ...escenario,
      capacidad: 1200,
    });

    const resultado = await service.actualizar(
      escenario.id,
      { capacidad: 1200 },
      actor,
    );

    expect(resultado.capacidad).toBe(1200);
    expect(audit.publishChange).toHaveBeenCalled();
  });

  it('elimina un escenario correctamente', async () => {
    await service.eliminar(escenario.id, actor);

    expect(repo.delete).toHaveBeenCalledWith(
      escenario.id,
    );

    expect(audit.publishChange).toHaveBeenCalled();
  });
});
