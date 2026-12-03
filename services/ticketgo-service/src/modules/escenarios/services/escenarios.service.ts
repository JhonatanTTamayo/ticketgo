import {
  Injectable,
  Inject,
  Optional,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';

import { DataSource, EntityManager } from 'typeorm';
import { Escenario } from '../entities/escenario.entity';
import { Localidad } from '../../localidades/entities/localidad.entity';
import { IEscenariosService } from '../interfaces/escenarios-service.interface';
import { EscenarioInDto } from '../dto/request/escenario-in.dto';
import { ActualizarEscenarioInDto } from '../dto/request/actualizar-escenario-in.dto';
import { EscenarioOutDto } from '../dto/response/escenario-out.dto';
import { LocalidadOutDto } from '../../localidades/dto/response/localidad-out.dto';
import {
  Actor,
  AUDIT_PUBLISHER,
  IAuditPublisher,
} from '../interfaces/operacion.interface';
import { paginar } from '../dto/request/paginacion-in.dto';

@Injectable()
export class EscenariosService implements IEscenariosService {
  private readonly logger = new Logger(EscenariosService.name);

  constructor(
    private readonly db: DataSource,

    @Optional()
    @Inject(AUDIT_PUBLISHER)
    private readonly audit?: IAuditPublisher,
  ) {}

  private salida(
    escenario: Escenario,
    suma = 0,
  ): EscenarioOutDto {
    return {
      id: escenario.id,
      nombre: escenario.nombre,
      direccion: escenario.direccion,
      ciudad: escenario.ciudad,
      capacidad: escenario.capacidad,
      capacidadAsignada: suma,
      capacidadDisponible: escenario.capacidad - suma,
    };
  }

  private salidaLocalidad(
    localidad: Localidad,
  ): LocalidadOutDto {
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
    entidad = 'Escenario',
  ): void {
    try {
      if (!this.audit) {
        this.logger.warn('Auditoria pendiente de integracion');
        return;
      }

      this.audit.publishChange({
        tipo: 'CHANGE',
        servicioOrigen: 'ticketgo',
        usuarioId: actor.sub,
        usuarioEmail: actor.email,
        rol: actor.rol,
        ip: actor.ip,
        accion,
        entidad,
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

  private async locales(
    escenarioId: string,
    tx?: EntityManager,
  ) {
    return (tx ?? this.db.manager)
      .getRepository(Localidad)
      .find({
        where: { escenarioId },
        order: { nombre: 'ASC', id: 'ASC' },
      });
  }

  private async suma(
    id: string,
    tx?: EntityManager,
  ) {
    const localidades = await this.locales(id, tx);

    return localidades.reduce(
      (total, localidad) => total + localidad.capacidad,
      0,
    );
  }

  async crear(dto: EscenarioInDto, actor: Actor) {
    const escenario = await this.run(tx =>
      tx.getRepository(Escenario).save(dto),
    );

    const salida = this.salida(escenario);

    this.emit(actor, 'CREATE', escenario.id, null, salida);

    return salida;
  }

  async listar(page: number, limit: number) {
    const escenarios = await this.db
      .getRepository(Escenario)
      .find({
        order: { nombre: 'ASC', id: 'ASC' },
      });

    const salida = await Promise.all(
      escenarios.map(async escenario =>
        this.salida(
          escenario,
          await this.suma(escenario.id),
        ),
      ),
    );

    return paginar(salida, page, limit);
  }

  async obtener(id: string) {
    const escenario = await this.get(id);
    const localidades = await this.locales(id);

    const suma = localidades.reduce(
      (total, localidad) => total + localidad.capacidad,
      0,
    );

    return {
      ...this.salida(escenario, suma),
      localidades: localidades.map(
        localidad => this.salidaLocalidad(localidad),
      ),
    };
  }

  async actualizar(
    id: string,
    dto: ActualizarEscenarioInDto,
    actor: Actor,
  ) {
    const [antes, salida] = await this.run(async tx => {
      const escenario = await this.get(id, tx, true);
      const suma = await this.suma(id, tx);

      if ((dto.capacidad ?? escenario.capacidad) < suma) {
        throw new ConflictException(
          'Capacidad inferior a la asignada',
        );
      }

      const anterior = this.salida(escenario, suma);

      const actualizado = await tx
        .getRepository(Escenario)
        .save({ ...escenario, ...dto });

      return [
        anterior,
        this.salida(actualizado, suma),
      ];
    });

    this.emit(actor, 'UPDATE', id, antes, salida);

    return salida;
  }

  async eliminar(id: string, actor: Actor) {
    const resultado = await this.run(async tx => {
      const escenario = await this.get(id, tx, true);
      const localidades = await this.locales(id, tx);

      const suma = localidades.reduce(
        (total, localidad) => total + localidad.capacidad,
        0,
      );

      const antes = this.salida(escenario, suma);

      await tx.getRepository(Escenario).delete(id);

      return { antes, localidades };
    });

    for (const localidad of resultado.localidades) {
      this.emit(
        actor,
        'DELETE',
        localidad.id,
        this.salidaLocalidad(localidad),
        null,
        'Localidad',
      );
    }

    this.emit(
      actor,
      'DELETE',
      id,
      resultado.antes,
      null,
    );
  }
}