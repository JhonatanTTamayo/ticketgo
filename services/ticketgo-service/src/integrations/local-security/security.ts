import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  SetMetadata,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

export enum Role {
  ADMIN = 'ADMIN',
  ORGANIZADOR = 'ORGANIZADOR',
  CLIENTE = 'CLIENTE',
}

export const Roles = (...roles: Role[]) =>
  SetMetadata('ticketgo:roles', roles);

export const Public = () =>
  SetMetadata('ticketgo:public', true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest().user,
);

@Injectable()
export class LocalJwtGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      'ticketgo:public',
      [ctx.getHandler(), ctx.getClass()],
    );

    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest();
    const match = /^Bearer (\S+)$/i.exec(
      req.headers.authorization ?? '',
    );

    if (!match) throw new UnauthorizedException();

    let user: { sub?: string; rol?: Role; exp?: number };

    try {
      user = await this.jwt.verifyAsync(match[1], {
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException();
    }

    if (!user.sub || !Number.isFinite(user.exp))
      throw new UnauthorizedException();

    if (!user.rol || !Object.values(Role).includes(user.rol))
      throw new ForbiddenException();

    const roles = this.reflector.getAllAndOverride<Role[]>(
      'ticketgo:roles',
      [ctx.getHandler(), ctx.getClass()],
    );

    if (roles && !roles.includes(user.rol))
      throw new ForbiddenException();

    req.user = user;

    return true;
  }
}