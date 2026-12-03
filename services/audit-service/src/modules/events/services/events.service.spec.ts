import { BadRequestException } from '@nestjs/common';
import { MoreThanOrEqual } from 'typeorm';
import type { Repository } from 'typeorm';
import {
  AuditAction,
  AuditEvent,
  AuditEventType,
} from '../entities/audit-event.entity';
import { EventsService } from './events.service';

function storedEvent(overrides: Partial<AuditEvent> = {}): AuditEvent {
  return {
    id: 'e1',
    tipo: AuditEventType.CHANGE,
    servicioOrigen: 'ticketgo',
    usuarioId: 'u1',
    usuarioEmail: null,
    rol: 'ADMIN',
    ip: null,
    accion: AuditAction.UPDATE,
    metodo: null,
    ruta: null,
    codigoRespuesta: null,
    entidad: 'Evento',
    entidadId: 'ev1',
    estadoAnterior: { estado: 'BORRADOR' },
    estadoNuevo: { estado: 'PUBLICADO' },
    ocurridoEn: new Date('2026-12-02T10:00:00Z'),
    registradoEn: new Date('2026-12-02T10:00:01Z'),
    ...overrides,
  } as AuditEvent;
}

describe('EventsService', () => {
  let repository: {
    create: jest.Mock;
    save: jest.Mock;
    findAndCount: jest.Mock;
  };
  let service: EventsService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      save: jest.fn(),
      findAndCount: jest.fn(),
    };
    service = new EventsService(repository as unknown as Repository<AuditEvent>);
  });

  it('guarda un cambio con estado anterior y nuevo', async () => {
    repository.create.mockImplementation((data) => storedEvent(data));
    repository.save.mockResolvedValue(storedEvent());

    const result = await service.record({
      tipo: AuditEventType.CHANGE,
      servicioOrigen: 'ticketgo',
      accion: AuditAction.UPDATE,
      entidad: 'Evento',
      entidadId: 'ev1',
      estadoAnterior: { estado: 'BORRADOR' },
      estadoNuevo: { estado: 'PUBLICADO' },
      ocurridoEn: '2026-12-02T10:00:00.000Z',
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ usuarioId: null, metodo: null }),
    );
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({ entidadId: 'ev1' }),
    );
    expect(result.estadoAnterior).toEqual({ estado: 'BORRADOR' });
    expect(result.estadoNuevo).toEqual({ estado: 'PUBLICADO' });
    expect(result.ocurridoEn).toBe('2026-12-02T10:00:00.000Z');
  });

  it('rechaza un rango de fechas invertido', () => {
    expect(() =>
      service.list({
        page: 1,
        limit: 20,
        desde: '2026-12-31T00:00:00Z',
        hasta: '2026-12-01T00:00:00Z',
      }),
    ).toThrow(BadRequestException);
  });

  it('lista los más recientes primero y aplica filtros', async () => {
    repository.findAndCount.mockResolvedValue([[storedEvent()], 1]);

    const page = await service.list({
      page: 2,
      limit: 10,
      usuarioId: 'u1',
      desde: '2026-12-01T00:00:00Z',
    });

    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: {
        usuarioId: 'u1',
        ocurridoEn: MoreThanOrEqual(new Date('2026-12-01T00:00:00Z')),
      },
      order: { ocurridoEn: 'DESC', registradoEn: 'DESC' },
      skip: 10,
      take: 10,
    });
    expect(page).toMatchObject({ total: 1, page: 2, limit: 10 });
  });

  it('ordena el historial de un registro de más antiguo a más reciente', async () => {
    repository.findAndCount.mockResolvedValue([[], 0]);

    await service.history('Evento', 'ev1', { page: 1, limit: 20 });

    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: { entidad: 'Evento', entidadId: 'ev1' },
      order: { ocurridoEn: 'ASC', registradoEn: 'ASC' },
      skip: 0,
      take: 20,
    });
  });
});