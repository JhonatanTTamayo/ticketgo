import {ConflictException, Inject, Injectable, Logger, NotFoundException, Optional,} from '@nestjs/common';
import {DataSource, EntityManager, Not,} from 'typeorm';
import { Localidad } from '../entities/localidad.entity';
import { Escenario } from '../../escenarios/entities/escenario.entity';
import { Boleta, EstadoBoleta } from '../../boletas/entities/boleta.entity';
import { paginar } from '../../escenarios/dto/request/paginacion-in.dto';
import {
  Actor,
  IAuditPublisher,
  AUDIT_PUBLISHER,
} from '../../escenarios/interfaces/operacion.interface';

import { ActualizarLocalidadInDto } from '../dto/request/actualizar-localidad-in.dto';
import { LocalidadInDto } from '../dto/request/localidad-in.dto';
import { LocalidadOutDto } from '../dto/response/localidad-out.dto';
import { ILocalidadesService } from '../interfaces/localidades-service.interface';

@Injectable()
export class LocalidadesService implements ILocalidadesService {
  private readonly logger = new Logger(LocalidadesService.name);

  constructor(
    private readonly db: DataSource,

    @Optional()
    @Inject(AUDIT_PUBLISHER)
    private readonly audit?: IAuditPublisher,
  ) {}

  private salida(localidad: Localidad): LocalidadOutDto {
    return {
      id: localidad.id,
      nombre: localidad.nombre,
      escenarioId: localidad.escenarioId,
      capacidad: localidad.capacidad,
    };
  }

  private emit(
    actor: Actor,
    accion: 'CREATE' | 'UPDATE' | 'DELETE',
    id: string,
    antes: unknown,
    despues: unknown,
  ): void {
    if (!this.audit) {
      this.logger.warn('Auditoria pendiente de integracion');
      return;
    }

    try {
      this.audit.publishChange({
        tipo: 'CHANGE',
        servicioOrigen: 'ticketgo',
        usuarioId: actor.sub,
        usuarioEmail: actor.email,
        rol: actor.rol,
        ip: actor.ip,
        accion,
        entidad: 'Localidad',
        entidadId: id,
        estadoAnterior: antes,
        estadoNuevo: despues,
        ocurridoEn: new Date().toISOString(),
      });
    } catch (error) {
      this.logger.warn(String(error));
    }
  }

  private async run<T>(
    fn: (tx: EntityManager) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.db.transaction('READ COMMITTED', fn);
    } catch (error) {
      const code = (
        error as { driverError?: { code?: string } }
      ).driverError?.code;

      if (
        code === 'ER_DUP_ENTRY' ||
        code === 'ER_ROW_IS_REFERENCED_2'
      ) {
        throw new ConflictException(
          'Registro duplicado o con dependencias',
        );
      }

      throw error;
    }
  }

  private async get(
    id: string,
    tx?: EntityManager,
    lock = false,
  ) {
    const localidad = await (tx ?? this.db.manager)
      .getRepository(Localidad)
      .findOne({
        where: { id },
        ...(lock
          ? { lock: { mode: 'pessimistic_write' as const } }
          : {}),
      });

    if (!localidad) {
      throw new NotFoundException('Localidad no existe');
    }

    return localidad;
  }

  private async escenario(
    id: string,
    tx?: EntityManager,
    lock = false,
  ) {
    const escenario = await (tx ?? this.db.manager)
      .getRepository(Escenario)
      .findOne({
        where: { id },
        ...(lock
          ? { lock: { mode: 'pessimistic_write' as const } }
          : {}),
      });

    if (!escenario) {
      throw new NotFoundException('Escenario no existe');
    }

    return escenario;
  }

  private async validar(
    escenarioId: string,
    capacidad: number,
    tx: EntityManager,
    excluir?: string,
  ): Promise<void> {
    const escenario = await this.escenario(
      escenarioId,
      tx,
      true,
    );

    const localidades = await tx
      .getRepository(Localidad)
      .find({
        where: { escenarioId },
      });

    const suma = localidades
      .filter(localidad => localidad.id !== excluir)
      .reduce(
        (total, localidad) => total + localidad.capacidad,
        0,
      );

    if (suma + capacidad > escenario.capacidad) {
      throw new ConflictException(
        'Capacidad del escenario excedida',
      );
    }
  }

  async crear(
    escenarioId: string,
    dto: LocalidadInDto,
    actor: Actor,
  ) {
    const salida = await this.run(async tx => {
      await this.validar(
        escenarioId,
        dto.capacidad,
        tx,
      );

      const localidad = await tx
        .getRepository(Localidad)
        .save({ ...dto, escenarioId });

      return this.salida(localidad);
    });

    this.emit(actor, 'CREATE', salida.id, null, salida);

    return salida;
  }

  async listar(
    escenarioId: string,
    page: number,
    limit: number,
  ) {
    await this.escenario(escenarioId);

    const localidades = await this.db
      .getRepository(Localidad)
      .find({
        where: { escenarioId },
        order: { nombre: 'ASC', id: 'ASC' },
      });

    return paginar(
      localidades.map(localidad => this.salida(localidad)),
      page,
      limit,
    );
  }

  async actualizar(
    id: string,
    dto: ActualizarLocalidadInDto,
    actor: Actor,
  ) {
    const inicial = await this.get(id);

    const [antes, salida] = await this.run(async tx => {
      await this.escenario(
        inicial.escenarioId,
        tx,
        true,
      );

      const localidad = await this.get(id, tx, true);

      const capacidad = dto.capacidad ?? localidad.capacidad;

      await this.validar(
        localidad.escenarioId,
        capacidad,
        tx,
        id,
      );

      await this.validarVentas(
        id,
        localidad.capacidad,
        capacidad,
        tx,
      );

      const anterior = this.salida(localidad);

      const actualizada = await tx
        .getRepository(Localidad)
        .save({ ...localidad, ...dto });

      return [
        anterior,
        this.salida(actualizada),
      ];
    });

    this.emit(actor, 'UPDATE', id, antes, salida);

    return salida;
  }

  private async validarVentas(
    localidadId: string,
    capacidadActual: number,
    nuevaCapacidad: number,
    tx: EntityManager,
  ): Promise<void> {
    if (nuevaCapacidad >= capacidadActual) {
      return;
    }

    const boletas = await tx.find(Boleta, {
      select: { eventoId: true },
      where: {
        localidadId,
        estado: Not(EstadoBoleta.ANULADA),
      },
    });

    const ventasPorEvento = new Map<string, number>();

    for (const { eventoId } of boletas) {
      const cantidad =
        (ventasPorEvento.get(eventoId) ?? 0) + 1;

      if (cantidad > nuevaCapacidad) {
        throw new ConflictException(
          'La capacidad es menor que las boletas vendidas',
        );
      }

      ventasPorEvento.set(eventoId, cantidad);
    }
  }

  async eliminar(id: string, actor: Actor) {
    const inicial = await this.get(id);

    const antes = await this.run(async tx => {
      await this.escenario(
        inicial.escenarioId,
        tx,
        true,
      );

      const localidad = await this.get(id, tx, true);

      await tx.getRepository(Localidad).delete(id);

      return this.salida(localidad);
    });

    this.emit(actor, 'DELETE', id, antes, null);
  }
}