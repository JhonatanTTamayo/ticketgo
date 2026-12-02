import { createParamDecorator, ExecutionContext, ForbiddenException, Logger } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

export type Rol = 'ADMIN' | 'ORGANIZADOR' | 'CLIENTE';
export type Actor = { id: string; rol: Rol; ip?: string };

export const UsuarioActual = createParamDecorator(
  (_, context: ExecutionContext): Actor => {
    const solicitud = context.switchToHttp().getRequest();
    return {
      id: solicitud.user.sub,
      rol: solicitud.user.rol,
      ip: solicitud.ip,
    };
  },
);
export function exigirRol(actor: Actor, ...roles: Rol[]): void {
  if (!roles.includes(actor.rol)) throw new ForbiddenException('Rol sin permiso');
}

export const EVENTOS_BOLETERIA = Symbol('EVENTOS_BOLETERIA');

export interface EventoBoleteria {
  id: string;
  organizadorId: string;
  estado: 'BORRADOR' | 'PUBLICADO' | 'CANCELADO';
  fechaHora: Date;
}

export interface EventosBoleteria {
  // Adquiere un bloqueo de escritura de la fila del evento con este mismo manager.
  bloquearEvento(manager: EntityManager, eventoId: string): Promise<EventoBoleteria | null>;
  consultarEvento(manager: EntityManager, eventoId: string): Promise<EventoBoleteria | null>;
  consultarOferta(
    manager: EntityManager, eventoId: string, localidadId: string,
  ): Promise<{ capacidad: number; centavos: number } | null>;
}

export function exigirGestor(actor: Actor, evento: EventoBoleteria): void {
  exigirRol(actor, 'ADMIN', 'ORGANIZADOR');
  if (actor.rol === 'ORGANIZADOR' && evento.organizadorId !== actor.id) {
    throw new ForbiddenException('El evento pertenece a otro organizador');
  }
}

export const PUBLICADOR_BOLETERIA = Symbol('PUBLICADOR_BOLETERIA');

export type CambioBoleteria = {
  entidad: 'Compra' | 'Boleta' | 'Validacion';
  entidadId: string;
  accion: 'CREATE' | 'UPDATE';
  estadoAnterior: object | null;
  estadoNuevo: object;
};

export interface PublicadorBoleteria {
  publicar(actor: Actor, cambios: CambioBoleteria[]): Promise<void>;
}

export function publicarCambios(publicador: PublicadorBoleteria, actor: Actor, cambios: CambioBoleteria[]) {
  if (cambios.length) {
    void Promise.resolve().then(() => publicador.publicar(actor, cambios)).catch(() => {
      Logger.warn('No se pudo enviar la auditoría', 'Boleteria');
    });
  }
}