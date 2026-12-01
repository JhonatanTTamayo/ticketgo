import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ErrorResponseDto } from '../dto/error-response.dto';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Un error no controlado se registra completo, pero al cliente solo le llega un mensaje genérico.
    if (statusCode >= 500) this.logger.error(exception);

    const body: ErrorResponseDto = {
      statusCode,
      error: HttpStatus[statusCode] ?? 'ERROR',
      message: this.extractMessage(exception),
      timestamp: new Date().toISOString(),
      path: request.url,
    };
    response.status(statusCode).json(body);
  }

  private extractMessage(exception: unknown): string | string[] {
    if (!(exception instanceof HttpException))
      return 'Error interno del servidor';
    const payload = exception.getResponse();
    if (typeof payload === 'string') return payload;
    return (
      (payload as { message?: string | string[] }).message ?? exception.message
    );
  }
}
