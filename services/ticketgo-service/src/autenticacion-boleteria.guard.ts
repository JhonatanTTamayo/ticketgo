import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Actor, Rol } from './contratos-ticketgo';

const CLAVE_ROLES = 'ticketgo:roles-boleteria';
export const RolesBoleteria = (...roles: Rol[]) => SetMetadata(CLAVE_ROLES, roles);

@Injectable()
export class AutenticacionBoleteriaGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const solicitud = contexto.switchToHttp().getRequest();
    const cabecera = solicitud.headers.authorization;
    const token = typeof cabecera === 'string' ? /^Bearer (\S+)$/i.exec(cabecera)?.[1] : undefined;
    if (!token) throw new UnauthorizedException('Se requiere un JWT Bearer');

    let actor: Actor;
    try {
      const { sub, rol, exp } = await this.jwt.verifyAsync(token, { algorithms: ['HS256'] });
      const roles: Rol[] = ['ADMIN', 'ORGANIZADOR', 'CLIENTE'];
      if (typeof sub !== 'string' || !sub || sub.length > 64 || !roles.includes(rol) || !Number.isFinite(exp)) {
        throw new Error('Claims inválidos');
      }
      actor = { id: sub, rol, ip: solicitud.ip };
    } catch {
      throw new UnauthorizedException('Token inválido o vencido');
    }

    const roles = this.reflector.get<Rol[]>(CLAVE_ROLES, contexto.getHandler());
    if (!roles?.includes(actor.rol)) throw new ForbiddenException('Rol sin permiso');
    solicitud.actor = actor;
    return true;
  }
}
