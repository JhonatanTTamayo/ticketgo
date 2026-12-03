import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EstadoBoleta } from '../../boletas/entities/boleta.entity';
import { Role } from '../../../integrations/local-security/security';
import { ReportesQueryInDto } from '../dto/request/reportes-query-in.dto';
import {
  AsistenciaEventoOutDto,
  OcupacionEventoOutDto,
  ResumenEventosOutDto,
  VentasEventoOutDto,
} from '../dto/response/reportes-out.dto';
import type {
  ConteoBoletas,
  EventoReporte,
  IReportesRepository,
  LocalidadOfertada,
} from '../interfaces/reportes-repository.interface';
import type { IReportesService, UsuarioReporte } from '../interfaces/reportes-service.interface';
import { REPORTES_REPOSITORY } from '../reportes.tokens';

interface MetricasLocalidad {
  localidadId: string;
  nombre: string;
  capacidad: number;
  vendidas: number;
  usadas: number;
  centavos: number;
}

interface MetricasEvento {
  porLocalidad: MetricasLocalidad[];
  capacidad: number;
  vendidas: number;
  usadas: number;
  centavos: number;
}

const porcentaje = (parte: number, total: number): number =>
  total === 0 ? 0 : Math.round((parte / total) * 10000) / 100;

const aPesos = (centavos: number): number => centavos / 100;

@Injectable()
export class ReportesService implements IReportesService {
  constructor(
    @Inject(REPORTES_REPOSITORY) private readonly repository: IReportesRepository,
  ) {}

  async resumen(query: ReportesQueryInDto, usuario: UsuarioReporte): Promise<ResumenEventosOutDto> {
    const [eventos, total] = await this.repository.findEventos({
      organizadorId: usuario.rol === Role.ORGANIZADOR ? usuario.sub : undefined,
      desde: query.desde ? new Date(query.desde) : undefined,
      hasta: query.hasta ? new Date(query.hasta) : undefined,
      page: query.page,
      limit: query.limit,
    });

    const ids = eventos.map((evento) => evento.id);
    const [localidades, conteos] = await Promise.all([
      this.repository.findLocalidadesOfertadas(ids),
      this.repository.contarBoletas(ids),
    ]);

    return {
      data: eventos.map((evento) => {
        const metricas = this.calcular(evento.id, localidades, conteos);
        return {
          eventoId: evento.id,
          eventoNombre: evento.nombre,
          fechaHora: evento.fechaHora,
          estado: evento.estado,
          boletasVendidas: metricas.vendidas,
          ingresos: aPesos(metricas.centavos),
          porcentajeOcupacion: porcentaje(metricas.vendidas, metricas.capacidad),
          porcentajeAsistencia: porcentaje(metricas.usadas, metricas.vendidas),
        };
      }),
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async ventas(eventoId: string, usuario: UsuarioReporte): Promise<VentasEventoOutDto> {
    const { evento, metricas } = await this.cargar(eventoId, usuario);
    return {
      eventoId: evento.id,
      eventoNombre: evento.nombre,
      estado: evento.estado,
      boletasVendidas: metricas.vendidas,
      ingresos: aPesos(metricas.centavos),
      porLocalidad: metricas.porLocalidad.map((localidad) => ({
        localidadId: localidad.localidadId,
        nombre: localidad.nombre,
        boletasVendidas: localidad.vendidas,
        ingresos: aPesos(localidad.centavos),
      })),
    };
  }

  async ocupacion(eventoId: string, usuario: UsuarioReporte): Promise<OcupacionEventoOutDto> {
    const { evento, metricas } = await this.cargar(eventoId, usuario);
    return {
      eventoId: evento.id,
      eventoNombre: evento.nombre,
      capacidadTotal: metricas.capacidad,
      boletasVendidas: metricas.vendidas,
      porcentajeOcupacion: porcentaje(metricas.vendidas, metricas.capacidad),
      porLocalidad: metricas.porLocalidad.map((localidad) => ({
        localidadId: localidad.localidadId,
        nombre: localidad.nombre,
        capacidad: localidad.capacidad,
        boletasVendidas: localidad.vendidas,
        porcentajeOcupacion: porcentaje(localidad.vendidas, localidad.capacidad),
      })),
    };
  }

  async asistencia(eventoId: string, usuario: UsuarioReporte): Promise<AsistenciaEventoOutDto> {
    const { evento, metricas } = await this.cargar(eventoId, usuario);
    return {
      eventoId: evento.id,
      eventoNombre: evento.nombre,
      boletasVendidas: metricas.vendidas,
      boletasUsadas: metricas.usadas,
      porcentajeAsistencia: porcentaje(metricas.usadas, metricas.vendidas),
      porLocalidad: metricas.porLocalidad.map((localidad) => ({
        localidadId: localidad.localidadId,
        nombre: localidad.nombre,
        boletasVendidas: localidad.vendidas,
        boletasUsadas: localidad.usadas,
        porcentajeAsistencia: porcentaje(localidad.usadas, localidad.vendidas),
      })),
    };
  }

  private async cargar(eventoId: string, usuario: UsuarioReporte) {
    const evento = await this.repository.findEvento(eventoId);
    if (!evento) throw new NotFoundException('Evento no encontrado');
    this.verificarAcceso(evento, usuario);

    const [localidades, conteos] = await Promise.all([
      this.repository.findLocalidadesOfertadas([eventoId]),
      this.repository.contarBoletas([eventoId]),
    ]);
    return { evento, metricas: this.calcular(eventoId, localidades, conteos) };
  }

  // Un organizador solo puede ver los reportes de los eventos que él creó.
  private verificarAcceso(evento: EventoReporte, usuario: UsuarioReporte): void {
    if (usuario.rol === Role.ORGANIZADOR && evento.organizadorId !== usuario.sub) {
      throw new ForbiddenException('El evento pertenece a otro organizador');
    }
  }

  // Vendidas = ACTIVA + USADA. Las anuladas no cuentan como venta, ni como ingreso, ni ocupan cupo.
  // La capacidad es la suma de las localidades que tienen precio en el evento.
  private calcular(
    eventoId: string,
    localidades: LocalidadOfertada[],
    conteos: ConteoBoletas[],
  ): MetricasEvento {
    const porLocalidad = localidades
      .filter((localidad) => localidad.eventoId === eventoId)
      .map((localidad) => {
        const delaLocalidad = conteos.filter(
          (conteo) =>
            conteo.eventoId === eventoId && conteo.localidadId === localidad.localidadId,
        );
        const sumar = (estados: EstadoBoleta[], campo: 'cantidad' | 'centavos') =>
          delaLocalidad
            .filter((conteo) => estados.includes(conteo.estado))
            .reduce((total, conteo) => total + conteo[campo], 0);

        const vendidos = [EstadoBoleta.ACTIVA, EstadoBoleta.USADA];
        return {
          localidadId: localidad.localidadId,
          nombre: localidad.nombre,
          capacidad: localidad.capacidad,
          vendidas: sumar(vendidos, 'cantidad'),
          usadas: sumar([EstadoBoleta.USADA], 'cantidad'),
          centavos: sumar(vendidos, 'centavos'),
        };
      });

    return {
      porLocalidad,
      capacidad: porLocalidad.reduce((total, l) => total + l.capacidad, 0),
      vendidas: porLocalidad.reduce((total, l) => total + l.vendidas, 0),
      usadas: porLocalidad.reduce((total, l) => total + l.usadas, 0),
      centavos: porLocalidad.reduce((total, l) => total + l.centavos, 0),
    };
  }
}
