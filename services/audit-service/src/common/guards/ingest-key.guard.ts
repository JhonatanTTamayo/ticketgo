import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

export const INGEST_KEY_HEADER = 'x-audit-key';

/** Protege el POST de eventos: solo los servicios internos conocen la clave. */
@Injectable()
export class IngestKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const received = request.headers[INGEST_KEY_HEADER];
    const expected = this.config.getOrThrow<string>('AUDIT_INGEST_KEY');
    if (typeof received !== 'string' || !this.sameKey(received, expected)) {
      throw new UnauthorizedException('Clave de auditoría inválida');
    }
    return true;
  }

  // Comparación en tiempo constante para no filtrar la clave por diferencias de tiempo.
  private sameKey(received: string, expected: string): boolean {
    const a = Buffer.from(received);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
