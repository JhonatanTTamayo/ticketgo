import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { LocalidadesService } from './localidades.service';
import { Localidad } from '../entities/localidad.entity';
import { Escenario } from '../../escenarios/entities/escenario.entity';

describe('LocalidadesService', () => {
  let service: LocalidadesService;

  const repo = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };

  const escenarios = {
    findOne: jest.fn(),
  };

  const tx = {
    find: jest.fn(),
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

  const localidad = {
    id: 'localidad-1',
    nombre: 'VIP',
    escenarioId: 'escenario-1',
    capacidad: 200,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    tx.getRepository.mockImplementation(entity => {
      if (entity === Localidad) return repo;
      if (entity === Escenario) return escenarios;

      throw new Error('Entidad desconocida');
    });

    db.getRepository.mockImplementation(
      entity => tx.getRepository(entity),
    );

    db.transaction.mockImplementation(
      async (_, callback) => callback(tx),
    );

    escenarios.findOne.mockResolvedValue({
      id: 'escenario-1',
      capacidad: 1000,
    });

    repo.findOne.mockResolvedValue({ ...localidad });
    repo.find.mockResolvedValue([]);
    repo.save.mockResolvedValue(localidad);
    tx.find.mockResolvedValue([]);

    service = new LocalidadesService(
      db as any,
      audit as any,
    );
  });

  it('rechaza crear una localidad en un escenario inexistente', async () => {
    escenarios.findOne.mockResolvedValue(null);

    await expect(
      service.crear(
        'inexistente',
        { nombre: 'VIP', capacidad: 200 },
        actor,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza superar la capacidad del escenario', async () => {
    repo.find.mockResolvedValue([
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
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(repo.save).not.toHaveBeenCalled();
  });

  it('rechaza localidades duplicadas', async () => {
    repo.save.mockRejectedValue({
      driverError: {
        code: 'ER_DUP_ENTRY',
      },
    });

    await expect(
      service.crear(
        'escenario-1',
        { nombre: 'VIP', capacidad: 200 },
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza actualizar una localidad inexistente', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(
      service.actualizar(
        'inexistente',
        { capacidad: 100 },
        actor,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza reducir la capacidad por debajo de las boletas vendidas', async () => {
    tx.find.mockResolvedValue([
      { eventoId: 'evento-1' },
      { eventoId: 'evento-1' },
      { eventoId: 'evento-1' },
    ]);

    await expect(
      service.actualizar(
        localidad.id,
        { capacidad: 2 },
        actor,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(tx.find).toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('rechaza eliminar localidades con dependencias', async () => {
    repo.delete.mockRejectedValue({
      driverError: {
        code: 'ER_ROW_IS_REFERENCED_2',
      },
    });

    await expect(
      service.eliminar(localidad.id, actor),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('crea una localidad correctamente', async () => {
    const resultado = await service.crear(
      'escenario-1',
      {
        nombre: 'VIP',
        capacidad: 200,
      },
      actor,
    );

    expect(resultado.id).toBe(localidad.id);
    expect(resultado.capacidad).toBe(200);
    expect(audit.publishChange).toHaveBeenCalled();
  });

  it('lista las localidades correctamente', async () => {
    repo.find.mockResolvedValue([localidad]);

    const resultado = await service.listar(
      'escenario-1',
      1,
      10,
    );

    expect(resultado.total).toBe(1);
    expect(resultado.data[0].nombre).toBe('VIP');
  });

  it('actualiza una localidad correctamente', async () => {
    repo.save.mockResolvedValue({
      ...localidad,
      capacidad: 300,
    });

    const resultado = await service.actualizar(
      localidad.id,
      { capacidad: 300 },
      actor,
    );

    expect(resultado.capacidad).toBe(300);
    expect(audit.publishChange).toHaveBeenCalled();
  });

  it('permite reducir la capacidad cuando no supera las ventas', async () => {
    tx.find.mockResolvedValue([
      { eventoId: 'evento-1' },
    ]);

    repo.save.mockResolvedValue({
      ...localidad,
      capacidad: 100,
    });

    const resultado = await service.actualizar(
      localidad.id,
      { capacidad: 100 },
      actor,
    );

    expect(resultado.capacidad).toBe(100);
  });

  it('elimina una localidad correctamente', async () => {
    await service.eliminar(localidad.id, actor);

    expect(repo.delete).toHaveBeenCalledWith(
      localidad.id,
    );

    expect(audit.publishChange).toHaveBeenCalled();
  });
});