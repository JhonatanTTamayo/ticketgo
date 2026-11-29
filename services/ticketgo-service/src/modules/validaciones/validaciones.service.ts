import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BoletaOutDto } from '../boletas/dto/boleta-out.dto';
import { Boleta, EstadoBoleta } from '../boletas/entities/boleta.entity';
import { EVENTOS_BOLETERIA, PUBLICADOR_BOLETERIA, exigirGestor, exigirRol, publicarCambios } from '../../contratos-ticketgo';
import type { Actor, CambioBoleteria, EventosBoleteria, PublicadorBoleteria } from '../../contratos-ticketgo';
import type { ValidacionInDto } from './dto/validacion-in.dto';
import type { ValidacionOutDto } from './dto/validacion-out.dto';
import { Validacion } from './entities/validacion.entity';
import type { ValidacionService } from './interfaces/validacion-service.interface';

@Injectable()
export class ValidacionesService implements ValidacionService {
  constructor(
    private readonly datos: DataSource,
    @Inject(EVENTOS_BOLETERIA) private readonly eventos: EventosBoleteria,
    @Inject(PUBLICADOR_BOLETERIA) private readonly auditoria: PublicadorBoleteria,
  ) {}

  async validar(actor: Actor, { codigo }: ValidacionInDto) {
    exigirRol(actor, 'ADMIN', 'ORGANIZADOR');
    const { salida, cambios } = await this.datos.transaction('READ COMMITTED', async (manager) => {
      const referencia = await manager.findOneBy(Boleta, { codigo });
      if (!referencia) throw new NotFoundException('Código desconocido');
      const evento = await this.eventos.bloquearEvento(manager, referencia.eventoId);
      if (!evento) throw new NotFoundException('Evento inexistente');
      exigirGestor(actor, evento);

      const anterior = await manager.findOneByOrFail(Boleta, { id: referencia.id });
      if (evento.estado !== 'PUBLICADO' || anterior.estado !== EstadoBoleta.ACTIVA) {
        throw new ConflictException('La boleta ya no se puede validar');
      }
      const usada = await manager.save(Boleta, { ...anterior, estado: EstadoBoleta.USADA });
      const registro = await manager.save(Validacion, {
        boletaId: usada.id, eventoId: evento.id, validadaPor: actor.id,
      });
      const salida = this.respuesta(registro);
      const cambios: CambioBoleteria[] = [
        {
          entidad: 'Boleta', entidadId: anterior.id, accion: 'UPDATE',
          estadoAnterior: BoletaOutDto.desde(anterior), estadoNuevo: BoletaOutDto.desde(usada),
        },
        { entidad: 'Validacion', entidadId: registro.id, accion: 'CREATE', estadoAnterior: null, estadoNuevo: salida },
      ];
      return { salida, cambios };
    });
    publicarCambios(this.auditoria, actor, cambios);
    return salida;
  }

  async listarPorEvento(actor: Actor, eventoId: string) {
    exigirRol(actor, 'ADMIN', 'ORGANIZADOR');
    const manager = this.datos.manager;
    const evento = await this.eventos.consultarEvento(manager, eventoId);
    if (!evento) throw new NotFoundException('Evento inexistente');
    exigirGestor(actor, evento);
    return (await manager.findBy(Validacion, { eventoId })).map(this.respuesta);
  }

  private respuesta({ id, boletaId, eventoId, validadaEn }: Validacion): ValidacionOutDto {
    return { id, boletaId, eventoId, validadaEn };
  }
}
