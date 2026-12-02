import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { DataSource, Not } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { Boleta, EstadoBoleta } from '../../boletas/entities/boleta.entity';
import { paginar } from '../../escenarios/dto/request/paginacion-in.dto';
import { ESCENARIOS_REPOSITORY } from '../../escenarios/escenarios.tokens';
import type { IEscenariosRepository } from '../../escenarios/interfaces/escenarios-repository.interface';
import { AUDIT_PUBLISHER } from '../../escenarios/interfaces/operacion.interface';
import type {
  Actor,
  IAuditPublisher,
} from '../../escenarios/interfaces/operacion.interface';
import type { ActualizarLocalidadInDto } from '../dto/request/actualizar-localidad-in.dto';
import type { LocalidadInDto } from '../dto/request/localidad-in.dto';
import type { ILocalidadesRepository } from '../interfaces/localidades-repository.interface';
import type { ILocalidadesService } from '../interfaces/localidades-service.interface';
import { LOCALIDADES_REPOSITORY } from '../localidades.tokens';
import { mapLocalidad } from '../mappers/localidades.mapper';

@Injectable()
export class LocalidadesService implements ILocalidadesService {
  private readonly logger = new Logger(LocalidadesService.name);

  constructor(
    private readonly db: DataSource,
    @Inject(LOCALIDADES_REPOSITORY)
    private readonly repo: ILocalidadesRepository,
    @Inject(ESCENARIOS_REPOSITORY)
    private readonly other: IEscenariosRepository,
    @Optional()
    @Inject(AUDIT_PUBLISHER)
    private readonly audit?: IAuditPublisher,
  ) {}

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

  private async get(id: string, tx?: EntityManager, lock = false) {
    const localidad = await this.repo.find(id, tx, lock);
    if (!localidad) throw new NotFoundException('Localidad no existe');
    return localidad;
  }

  private async run<T>(fn: (tx: EntityManager) => Promise<T>): Promise<T> {
    try {
      return await this.db.transaction('READ COMMITTED', fn);
    } catch (error) {
      const code = (error as { driverError?: { code?: string } })
        .driverError?.code;

      if (code === 'ER_DUP_ENTRY' || code === 'ER_ROW_IS_REFERENCED_2') {
        throw new ConflictException('Registro duplicado o con dependencias');
      }

      throw error;
    }
  }

  private async escenario(id: string, tx?: EntityManager, lock = false) {
    const escenario = await this.other.find(id, tx, lock);
    if (!escenario) throw new NotFoundException('Escenario no existe');
    return escenario;
  }

  private async validar(
    escenarioId: string,
    capacidad: number,
    tx: EntityManager,
    excluir?: string,
  ): Promise<void> {
    const escenario = await this.escenario(escenarioId, tx, true);
    const suma = (await this.repo.list(tx))
      .filter(localidad =>
        localidad.escenarioId === escenarioId && localidad.id !== excluir,
      )
      .reduce((total, localidad) => total + localidad.capacidad, 0);

    if (suma + capacidad > escenario.capacidad) {
      throw new ConflictException('Capacidad del escenario excedida');
    }
  }

  async crear(escenarioId: string, dto: LocalidadInDto, actor: Actor) {
    const salida = await this.run(async tx => {
      await this.validar(escenarioId, dto.capacidad, tx);
      return mapLocalidad(await this.repo.save({ ...dto, escenarioId }, tx));
    });

    this.emit(actor, 'CREATE', salida.id, null, salida);
    return salida;
  }

  async listar(escenarioId: string, page: number, limit: number) {
    await this.escenario(escenarioId);
    const localidades = (await this.repo.list())
      .filter(localidad => localidad.escenarioId === escenarioId)
      .map(mapLocalidad);

    return paginar(localidades, page, limit);
  }

  async actualizar(id: string, dto: ActualizarLocalidadInDto, actor: Actor) {
    const inicial = await this.get(id);

    const [antes, salida] = await this.run(async tx => {
      await this.escenario(inicial.escenarioId, tx, true);
      const localidad = await this.get(id, tx, true);
      const capacidad = dto.capacidad ?? localidad.capacidad;

      await this.validar(localidad.escenarioId, capacidad, tx, id);
      await this.validarVentas(id, localidad.capacidad, capacidad, tx);

      const anterior = mapLocalidad(localidad);
      const actualizada = await this.repo.save({ ...localidad, ...dto }, tx);
      return [anterior, mapLocalidad(actualizada)];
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
    if (nuevaCapacidad >= capacidadActual) return;

    const boletas = await tx.find(Boleta, {
      select: { eventoId: true },
      where: {
        localidadId,
        estado: Not(EstadoBoleta.ANULADA),
      },
    });

    const ventasPorEvento = new Map<string, number>();

    for (const { eventoId } of boletas) {
      const cantidad = (ventasPorEvento.get(eventoId) ?? 0) + 1;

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
      await this.escenario(inicial.escenarioId, tx, true);
      const localidad = await this.get(id, tx, true);
      await this.repo.remove(id, tx);
      return mapLocalidad(localidad);
    });

    this.emit(actor, 'DELETE', id, antes, null);
  }
}