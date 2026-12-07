import { ArgumentsHost, HttpException, Logger } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [400, 'BAD_REQUEST', new HttpException({ message: ['Campo inválido'] }, 400), ['Campo inválido']],
    [401, 'UNAUTHORIZED', new HttpException('Token inválido', 401), 'Token inválido'],
    [403, 'FORBIDDEN', new HttpException('Acceso denegado', 403), 'Acceso denegado'],
    [404, 'NOT_FOUND', new HttpException('No encontrado', 404), 'No encontrado'],
    [409, 'CONFLICT', new HttpException('Conflicto', 409), 'Conflicto'],
    [500, 'INTERNAL_SERVER_ERROR', new Error('Detalle interno'), 'Error interno del servidor'],
  ])('responde con el formato común para %i', (statusCode, error, exception, message) => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const url = '/api/ticketgo/eventos?page=1';
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ url }),
        getResponse: () => ({ status }),
      }),
    } as unknown as ArgumentsHost;

    new AllExceptionsFilter().catch(exception, host);

    expect(status).toHaveBeenCalledWith(statusCode);
    expect(json).toHaveBeenCalledWith({
      statusCode,
      error,
      message,
      timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
      path: url,
    });
    expect(log).toHaveBeenCalledTimes(statusCode === 500 ? 1 : 0);
  });
});
