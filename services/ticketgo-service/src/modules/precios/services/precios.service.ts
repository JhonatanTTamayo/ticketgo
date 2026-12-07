import {
  Injectable,
  Inject,
  Optional,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
  BadRequestException,
  Logger,
} from '@nestjs/common';

import { DataSource, EntityManager, In } from 'typeorm';

import { EstadoEvento, Evento } from '../../eventos/entities/evento.entity';
import { Localidad } from '../../localidades/entities/localidad.entity';
import { PrecioLocalidad } from '../entities/precio-localidad.entity';

import {
  EventoActor,
  IEventoPrecios,
} from '../../eventos/interfaces/eventos-integraciones.interface';

import { BOLETA_CONTEO } from '../precios.tokens';

import {
  IPreciosService,
  IPrecioLookup,
  IBoletaConteo,
} from '../interfaces/precios-service.interface';

import { DefinirPreciosInDto } from '../dto/request/definir-precios-in.dto';
import { PrecioLocalidadOutDto } from '../dto/response/precio-localidad-out.dto';
import {
  AUDIT_PUBLISHER,
  Cambio,
  IAuditPublisher,
} from '../../escenarios/interfaces/operacion.interface';

@Injectable()
export class PreciosService
  implements IPreciosService, IPrecioLookup, IEventoPrecios {
  private readonly logger = new Logger(PreciosService.name);

  constructor(
    private readonly db: DataSource,

    @Optional()
    @Inject(BOLETA_CONTEO)
    private readonly conteo?: IBoletaConteo,

    @Optional()
    @Inject(AUDIT_PUBLISHER)
    private readonly audit?: IAuditPublisher,
  ) {}

  private cambio(
    actor: EventoActor,
    precio: PrecioLocalidad,
    accion: Cambio['accion'],
    anterior: number | null,
    nuevo: number | null,
  ): Cambio {
    const referencia = { id: precio.id, eventoId: precio.eventoId, localidadId: precio.localidadId };
    return {
      tipo: 'CHANGE',
      servicioOrigen: 'ticketgo',
      usuarioId: actor.sub,
      usuarioEmail: actor.email,
      ip: actor.ip,
      rol: actor.rol,
      accion,
      entidad: 'PrecioLocalidad',
      entidadId: precio.id,
      estadoAnterior: anterior === null ? null : { ...referencia, precio: anterior },
      estadoNuevo: nuevo === null ? null : { ...referencia, precio: nuevo },
      ocurridoEn: new Date().toISOString(),
    };
  }

  private publicar(cambio: Cambio): void {
    try {
      this.audit?.publishChange(cambio);
    } catch {
      this.logger.warn('No se pudo publicar el cambio de precio en Auditoría');
    }
  }

  private actor(a: EventoActor) {
    if (!a?.sub) {
      throw new UnauthorizedException();
    }

    if (!['ADMIN', 'ORGANIZADOR', 'CLIENTE'].includes(a.rol)) {
      throw new ForbiddenException();
    }
  }

  private async evento(id: string, m?: EntityManager) {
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

  private localidad(id: string, m: EntityManager) {
    return m.getRepository(Localidad).findOneBy({ id });
  }

  private registros(eventoId: string, m?: EntityManager) {
    return (m ?? this.db.manager)
      .getRepository(PrecioLocalidad)
      .find({
        where: { eventoId },
        relations: { localidad: true },
      });
  }

  private salida(
    precio: PrecioLocalidad,
    vendidas: number,
  ): PrecioLocalidadOutDto {
    return {
      localidadId: precio.localidadId,
      localidadNombre: precio.localidad.nombre,
      precio: Number(precio.precio),
      capacidad: precio.localidad.capacidad,
      vendidas,
      disponibles: precio.localidad.capacidad - vendidas,
    };
  }

  private editar(evento: Evento, actor: EventoActor) {
    this.actor(actor);

    if (
      actor.rol === 'CLIENTE' ||
      (
        actor.rol === 'ORGANIZADOR' &&
        actor.sub !== evento.organizadorId
      )
    ) {
      throw new ForbiddenException();
    }

    if (evento.estado !== EstadoEvento.BORRADOR) {
      throw new ConflictException(
        'Evento no esta en borrador',
      );
    }
  }

  async listar(id: string, m?: EntityManager) {
    const evento = await this.evento(id, m);
    const precios = await this.registros(id, m);

    if (!precios.length) {
      return [];
    }

    if (
      evento.estado !== EstadoEvento.BORRADOR &&
      !this.conteo
    ) {
      throw new ServiceUnavailableException(
        'Conteo de boletas pendiente',
      );
    }

    const cantidades: Record<string, number> =
      evento.estado === EstadoEvento.BORRADOR
        ? {}
        : await this.conteo!.contarVendidasPorLocalidad(id, m);

    return precios.map(precio =>
      this.salida(
        precio,
        cantidades[precio.localidadId] ?? 0,
      ),
    );
  }

  async consultar(id: string, actor: EventoActor) {
    this.actor(actor);

    const evento = await this.evento(id);

    if (
      actor.rol === 'CLIENTE' &&
      evento.estado !== EstadoEvento.PUBLICADO
    ) {
      throw new NotFoundException();
    }

    return this.listar(id);
  }

  async definir(
    id: string,
    dto: DefinirPreciosInDto,
    actor: EventoActor,
  ) {
    const { respuesta, cambios } = await this.db.transaction(async m => {
      const evento = await this.evento(id, m);

      this.editar(evento, actor);

      if (
        !dto.precios?.length ||
        new Set(
          dto.precios.map(p => p.localidadId),
        ).size !== dto.precios.length
      ) {
        throw new BadRequestException(
          'Precios vacios o repetidos',
        );
      }

      const repo = m.getRepository(PrecioLocalidad);
      const actuales = await this.registros(id, m);
      const cambios: Cambio[] = [];

      for (const precio of dto.precios) {
        const localidad = await this.localidad(
          precio.localidadId,
          m,
        );

        if (
          !localidad ||
          localidad.escenarioId !== evento.escenarioId
        ) {
          throw new ConflictException(
            'Localidad no pertenece al escenario',
          );
        }

        if (
          !Number.isFinite(precio.precio) ||
          precio.precio <= 0 ||
          precio.precio > 9999999999.99 ||
          Number(precio.precio.toFixed(2)) !== precio.precio
        ) {
          throw new BadRequestException('Precio invalido');
        }

        const previo = actuales.find(
          p => p.localidadId === precio.localidadId,
        );

        const anterior = previo ? Number(previo.precio) : null;
        if (anterior === precio.precio) continue;

        const guardado = await repo.save({
          id: previo?.id,
          eventoId: id,
          localidadId: precio.localidadId,
          precio: precio.precio.toFixed(2),
        });
        cambios.push(this.cambio(
          actor, guardado, previo ? 'UPDATE' : 'CREATE', anterior, precio.precio,
        ));
      }

      for (const precio of actuales) {
        if (
          !dto.precios.some(
            p => p.localidadId === precio.localidadId,
          )
        ) {
          await repo.delete(precio.id);
          cambios.push(this.cambio(actor, precio, 'DELETE', Number(precio.precio), null));
        }
      }

      const respuesta = await this.listar(id, m);
      return { respuesta, cambios };
    });
    cambios.forEach(cambio => this.publicar(cambio));
    return respuesta;
  }

  async quitar(
    id: string,
    localidadId: string,
    actor: EventoActor,
  ) {
    const cambio = await this.db.transaction(async m => {
      const evento = await this.evento(id, m);

      this.editar(evento, actor);

      const precio = (await this.registros(id, m))
        .find(p => p.localidadId === localidadId);

      if (!precio) {
        throw new NotFoundException('Precio no encontrado');
      }

      await m.getRepository(PrecioLocalidad)
        .delete(precio.id);
      return this.cambio(actor, precio, 'DELETE', Number(precio.precio), null);
    });
    this.publicar(cambio);
  }

  async obtenerConBloqueo(
    id: string,
    ids: string[],
    m: EntityManager,
  ) {
    const precios = await m
      .getRepository(PrecioLocalidad)
      .find({
        where: {
          eventoId: id,
          localidadId: In(ids),
        },
        lock: { mode: 'pessimistic_write' },
      });

    if (precios.length !== new Set(ids).size) {
      throw new ConflictException('Localidad sin precio');
    }

    return Promise.all(
      precios.map(async precio => {
        const localidad = await this.localidad(
          precio.localidadId,
          m,
        );

        if (!localidad) {
          throw new ConflictException(
            'Localidad inexistente',
          );
        }

        return {
          localidadId: precio.localidadId,
          precio: Number(precio.precio),
          capacidad: localidad.capacidad,
        };
      }),
    );
  }
}
