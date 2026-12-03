import {
  Injectable,
  Inject,
  Optional,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  UnauthorizedException,
  ServiceUnavailableException,
  BadRequestException,
  Logger,
} from '@nestjs/common';

import { DataSource, EntityManager } from 'typeorm';

import {
  PUBLICADOR_BOLETERIA,
  publicarCambios,
} from '../../../contratos-ticketgo';

import type {
  PublicadorBoleteria,
} from '../../../contratos-ticketgo';

import { Evento, EstadoEvento } from '../entities/evento.entity';
import { Escenario } from '../../escenarios/entities/escenario.entity';

import {
  EVENTO_PRECIOS,
  BOLETA_ANULACION,
  EVENTO_AUDITORIA,
} from '../eventos.tokens';

import {
  IEventoPrecios,
  IBoletaAnulacion,
  IEventoAuditoria,
  EventoActor,
} from '../interfaces/eventos-integraciones.interface';

import { IEventosService } from '../interfaces/eventos-service.interface';
import { EventoInDto } from '../dto/request/evento-in.dto';
import { ActualizarEventoInDto } from '../dto/request/actualizar-evento-in.dto';
import { EventosQueryInDto } from '../dto/request/eventos-query-in.dto';
import { EventoOutDto } from '../dto/response/evento-out.dto';

@Injectable()
export class EventosService implements IEventosService {
  private readonly logger = new Logger(EventosService.name);

  constructor(
    private readonly db: DataSource,

    @Optional()
    @Inject(EVENTO_PRECIOS)
    private readonly precios?: IEventoPrecios,

    @Optional()
    @Inject(BOLETA_ANULACION)
    private readonly boletas?: IBoletaAnulacion,

    @Optional()
    @Inject(EVENTO_AUDITORIA)
    private readonly auditoria?: IEventoAuditoria,

    @Optional()
    @Inject(PUBLICADOR_BOLETERIA)
    private readonly auditoriaBoletas?: PublicadorBoleteria,
  ) {}

  private actor(a: EventoActor) {
    if (!a?.sub) {
      throw new UnauthorizedException();
    }

    if (!['ADMIN', 'ORGANIZADOR', 'CLIENTE'].includes(a.rol)) {
      throw new ForbiddenException();
    }
  }

  private escritura(a: EventoActor, e?: Evento) {
    this.actor(a);

    if (
      a.rol === 'CLIENTE' ||
      (a.rol === 'ORGANIZADOR' &&
        e &&
        e.organizadorId !== a.sub)
    ) {
      throw new ForbiddenException();
    }
  }

  private futura(fecha: Date) {
    if (
      !Number.isFinite(fecha.getTime()) ||
      fecha <= new Date()
    ) {
      throw new ConflictException('La fecha debe ser futura');
    }
  }

  private borrador(evento: Evento) {
    if (evento.estado !== EstadoEvento.BORRADOR) {
      throw new ConflictException('Solo se modifica un borrador');
    }
  }

  private async buscar(id: string, m?: EntityManager) {
    const evento = await (m ?? this.db.manager)
      .getRepository(Evento)
      .findOne({
        where: { id },
        ...(m
          ? { lock: { mode: 'pessimistic_write' as const } }
          : {}),
      });

    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }

    return evento;
  }

  private async escenario(id: string, m?: EntityManager) {
    const escenario = await (m ?? this.db.manager)
      .getRepository(Escenario)
      .findOne({ where: { id } });

    if (!escenario) {
      throw new NotFoundException('Escenario no encontrado');
    }

    return escenario;
  }

  private guardar(evento: Partial<Evento>, m: EntityManager) {
    const repo = m.getRepository(Evento);
    return repo.save(repo.create(evento));
  }

  private async salida(
    evento: Evento,
    m?: EntityManager,
  ): Promise<EventoOutDto> {
    const escenario = await this.escenario(
      evento.escenarioId,
      m,
    );

    return {
      id: evento.id,
      nombre: evento.nombre,
      descripcion: evento.descripcion,
      fechaHora: evento.fechaHora,
      estado: evento.estado,
      escenario: {
        id: escenario.id,
        nombre: escenario.nombre,
      },
      organizadorId: evento.organizadorId,
      publicadoEn: evento.publicadoEn,
      canceladoEn: evento.canceladoEn,
    };
  }

  private auditar(
    actor: EventoActor,
    antes: unknown,
    despues: unknown,
  ) {
    try {
      if (this.auditoria) {
        this.auditoria.publicar(actor, antes, despues);
      } else {
        this.logger.warn('Auditoria pendiente de integracion');
      }
    } catch {
      this.logger.warn('No se pudo publicar auditoria');
    }
  }

  async crear(dto: EventoInDto, actor: EventoActor) {
    this.escritura(actor);

    const fechaHora = new Date(dto.fechaHora);
    this.futura(fechaHora);

    const salida = await this.db.transaction(async m => {
      await this.escenario(dto.escenarioId, m);

      const evento = await this.guardar({
        ...dto,
        fechaHora,
        descripcion: dto.descripcion ?? null,
        organizadorId: actor.sub,
        estado: EstadoEvento.BORRADOR,
        publicadoEn: null,
        canceladoEn: null,
      }, m);

      return this.salida(evento, m);
    });

    this.auditar(actor, null, salida);

    return salida;
  }

  async listar(q: EventosQueryInDto, actor: EventoActor) {
    this.actor(actor);

    if (
      q.desde &&
      q.hasta &&
      new Date(q.desde) > new Date(q.hasta)
    ) {
      throw new BadRequestException('Rango invalido');
    }

    const estado = actor.rol === 'CLIENTE'
      ? EstadoEvento.PUBLICADO
      : q.estado;

    const query = this.db
      .getRepository(Evento)
      .createQueryBuilder('e');

    if (estado) {
      query.andWhere({ estado });
    }

    if (q.escenarioId) {
      query.andWhere({ escenarioId: q.escenarioId });
    }

    if (q.desde) {
      query.andWhere('e.fechaHora >= :desde', {
        desde: new Date(q.desde),
      });
    }

    if (q.hasta) {
      query.andWhere('e.fechaHora <= :hasta', {
        hasta: new Date(q.hasta),
      });
    }

    const [rows, total] = await query
      .orderBy('e.fechaHora', 'ASC')
      .addOrderBy('e.id', 'ASC')
      .skip((q.page - 1) * q.limit)
      .take(q.limit)
      .getManyAndCount();

    return {
      data: await Promise.all(
        rows.map(evento => this.salida(evento)),
      ),
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
    };
  }

  async obtener(id: string, actor: EventoActor) {
    this.actor(actor);

    const evento = await this.buscar(id);

    if (
      actor.rol === 'CLIENTE' &&
      evento.estado !== EstadoEvento.PUBLICADO
    ) {
      throw new NotFoundException();
    }

    if (!this.precios) {
      throw new ServiceUnavailableException(
        'Integracion de precios pendiente',
      );
    }

    return {
      ...await this.salida(evento),
      precios: await this.precios.listar(id),
    };
  }

  async actualizar(
    id: string,
    dto: ActualizarEventoInDto,
    actor: EventoActor,
  ) {
    const [antes, salida] = await this.db.transaction(async m => {
      const evento = await this.buscar(id, m);

      this.escritura(actor, evento);
      this.borrador(evento);

      const anterior = await this.salida(evento, m);

      const fechaHora = dto.fechaHora === undefined
        ? evento.fechaHora
        : new Date(dto.fechaHora);

      this.futura(fechaHora);

      if (
        dto.escenarioId !== undefined &&
        dto.escenarioId !== evento.escenarioId
      ) {
        await this.escenario(dto.escenarioId, m);

        if (!this.precios) {
          throw new ServiceUnavailableException(
            'Integracion de precios pendiente',
          );
        }

        if ((await this.precios.listar(id, m)).length) {
          throw new ConflictException(
            'Retire los precios antes de cambiar escenario',
          );
        }
      }

      const actualizado = await this.guardar({
        ...evento,
        ...dto,
        fechaHora,
      }, m);

      return [
        anterior,
        await this.salida(actualizado, m),
      ] as const;
    });

    this.auditar(actor, antes, salida);

    return salida;
  }

  async publicar(id: string, actor: EventoActor) {
    const [antes, salida] = await this.db.transaction(async m => {
      const evento = await this.buscar(id, m);

      this.escritura(actor, evento);
      this.borrador(evento);
      this.futura(evento.fechaHora);

      if (!this.precios) {
        throw new ServiceUnavailableException(
          'Integracion de precios pendiente',
        );
      }

      if (!(await this.precios.listar(id, m)).length) {
        throw new ConflictException(
          'Se requiere al menos un precio',
        );
      }

      const anterior = await this.salida(evento, m);

      evento.estado = EstadoEvento.PUBLICADO;
      evento.publicadoEn = new Date();

      const guardado = await this.guardar(evento, m);

      return [
        anterior,
        await this.salida(guardado, m),
      ] as const;
    });

    this.auditar(actor, antes, salida);

    return salida;
  }

  async cancelar(id: string, actor: EventoActor) {
    const anulacion = this.boletas;

    if (!anulacion) {
      throw new ServiceUnavailableException(
        'Integracion de boletas pendiente',
      );
    }

    const { antes, respuesta, cambios } =
      await this.db.transaction(async manager => {
        const evento = await this.buscar(id, manager);

        this.escritura(actor, evento);

        if (evento.estado === EstadoEvento.CANCELADO) {
          throw new ConflictException('Evento ya cancelado');
        }

        const antes = await this.salida(evento, manager);

        const cambios = await anulacion.anularPorEvento(
          manager,
          id,
        );

        evento.estado = EstadoEvento.CANCELADO;
        evento.canceladoEn = new Date();

        const guardado = await this.guardar(evento, manager);

        return {
          antes,
          cambios,
          respuesta: {
            evento: await this.salida(guardado, manager),
            boletasAnuladas: cambios.length,
          },
        };
      });

    this.auditar(actor, antes, respuesta.evento);

    if (this.auditoriaBoletas) {
      publicarCambios(
        this.auditoriaBoletas,
        { id: actor.sub, rol: actor.rol },
        cambios,
      );
    }

    return respuesta;
  }

  async obtenerParaVenta(id: string, m: EntityManager) {
    const evento = await this.buscar(id, m);

    if (evento.estado !== EstadoEvento.PUBLICADO) {
      throw new ConflictException('Evento no publicado');
    }

    this.futura(evento.fechaHora);

    return evento;
  }

  async verificarPropietario(id: string, actor: EventoActor) {
    this.escritura(actor, await this.buscar(id));
  }
}