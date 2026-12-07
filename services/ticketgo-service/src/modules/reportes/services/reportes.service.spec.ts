import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EstadoBoleta } from '../../boletas/entities/boleta.entity';
import { EstadoEvento } from '../../eventos/entities/evento.entity';
import { Role } from '../../../integrations/local-security/security';
import { REPORTES_REPOSITORY } from '../reportes.tokens';
import { ReportesService } from './reportes.service';

const EVENTO_ID = '11111111-1111-4111-8111-111111111111';
const ORGANIZADOR_ID = 'org-1';
const VIP = 'vip-1';
const GENERAL = 'gen-1';

const evento = {
  id: EVENTO_ID,
  nombre: 'Concierto',
  organizadorId: ORGANIZADOR_ID,
  estado: EstadoEvento.PUBLICADO,
  fechaHora: new Date('2026-12-20T20:00:00Z'),
};

const localidades = [
  { eventoId: EVENTO_ID, localidadId: VIP, nombre: 'VIP', capacidad: 100 },
  { eventoId: EVENTO_ID, localidadId: GENERAL, nombre: 'General', capacidad: 300 },
];

// VIP: 40 activas + 10 usadas + 5 anuladas. General: 60 usadas.
const conteos = [
  { eventoId: EVENTO_ID, localidadId: VIP, estado: EstadoBoleta.ACTIVA, cantidad: 40, centavos: 40 * 25000000 },
  { eventoId: EVENTO_ID, localidadId: VIP, estado: EstadoBoleta.USADA, cantidad: 10, centavos: 10 * 25000000 },
  { eventoId: EVENTO_ID, localidadId: VIP, estado: EstadoBoleta.ANULADA, cantidad: 5, centavos: 5 * 25000000 },
  { eventoId: EVENTO_ID, localidadId: GENERAL, estado: EstadoBoleta.USADA, cantidad: 60, centavos: 60 * 8000000 },
];

const admin = { sub: 'admin-1', rol: Role.ADMIN };
const organizador = { sub: ORGANIZADOR_ID, rol: Role.ORGANIZADOR };

describe('ReportesService', () => {
  let service: ReportesService;
  const repository = {
    findEvento: jest.fn(),
    findEventos: jest.fn(),
    findLocalidadesOfertadas: jest.fn(),
    contarBoletas: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    repository.findEvento.mockResolvedValue(evento);
    repository.findLocalidadesOfertadas.mockResolvedValue(localidades);
    repository.contarBoletas.mockResolvedValue(conteos);
    const moduleRef = await Test.createTestingModule({
      providers: [ReportesService, { provide: REPORTES_REPOSITORY, useValue: repository }],
    }).compile();
    service = moduleRef.get(ReportesService);
  });

  it('cuenta como vendidas las activas y usadas, sin las anuladas', async () => {
    const result = await service.ventas(EVENTO_ID, admin);

    expect(result.boletasVendidas).toBe(110);
    expect(result.ingresos).toBe(50 * 250000 + 60 * 80000);
    expect(result.porLocalidad).toEqual([
      { localidadId: VIP, nombre: 'VIP', boletasVendidas: 50, ingresos: 12500000 },
      { localidadId: GENERAL, nombre: 'General', boletasVendidas: 60, ingresos: 4800000 },
    ]);
  });

  it('calcula la ocupación sobre la capacidad de las localidades con precio', async () => {
    const result = await service.ocupacion(EVENTO_ID, admin);

    expect(result.capacidadTotal).toBe(400);
    expect(result.porcentajeOcupacion).toBe(27.5);
    expect(result.porLocalidad[0].porcentajeOcupacion).toBe(50);
    expect(result.porLocalidad[1].porcentajeOcupacion).toBe(20);
  });

  it('calcula la asistencia como usadas sobre vendidas', async () => {
    const result = await service.asistencia(EVENTO_ID, organizador);

    expect(result.boletasUsadas).toBe(70);
    expect(result.porcentajeAsistencia).toBe(63.64);
    expect(result.porLocalidad[1].porcentajeAsistencia).toBe(100);
  });

  it('devuelve 0 % cuando no hay boletas en lugar de dividir por cero', async () => {
    repository.contarBoletas.mockResolvedValue([]);

    const result = await service.asistencia(EVENTO_ID, admin);

    expect(result.boletasVendidas).toBe(0);
    expect(result.porcentajeAsistencia).toBe(0);
  });

  it('responde 404 si el evento no existe', async () => {
    repository.findEvento.mockResolvedValue(null);

    await expect(service.ventas(EVENTO_ID, admin)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('impide que un organizador vea reportes de un evento ajeno', async () => {
    await expect(
      service.ventas(EVENTO_ID, { sub: 'otro-organizador', rol: Role.ORGANIZADOR }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.contarBoletas).not.toHaveBeenCalled();
  });

  it('en el resumen, un organizador solo consulta sus propios eventos', async () => {
    repository.findEventos.mockResolvedValue([[evento], 1]);

    const result = await service.resumen({ page: 1, limit: 20 }, organizador);

    expect(repository.findEventos).toHaveBeenCalledWith(
      expect.objectContaining({ organizadorId: ORGANIZADOR_ID }),
    );
    expect(result.data[0]).toMatchObject({
      boletasVendidas: 110,
      porcentajeOcupacion: 27.5,
      porcentajeAsistencia: 63.64,
    });
    expect(result.totalPages).toBe(1);
  });

  it('en el resumen, el ADMIN consulta todos los eventos', async () => {
    repository.findEventos.mockResolvedValue([[], 0]);

    await service.resumen({ page: 1, limit: 20 }, admin);

    expect(repository.findEventos).toHaveBeenCalledWith(
      expect.objectContaining({ organizadorId: undefined }),
    );
  });
});
