import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { IngestKeyGuard } from '../src/common/guards/ingest-key.guard';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import { RolesGuard } from '../src/common/guards/roles.guard';
import { EventsController } from '../src/modules/events/controllers/events.controller';
import { EVENTS_SERVICE } from '../src/modules/events/events.tokens';
import { SecurityModule } from '../src/security/security.module';

const SECRET = 'x'.repeat(40);
const INGEST_KEY = 'k'.repeat(40);

describe('Auditoría (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const service = {
    record: jest.fn().mockResolvedValue({ id: 'e1' }),
    list: jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
    history: jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET: SECRET, AUDIT_INGEST_KEY: INGEST_KEY })],
        }),
        SecurityModule,
      ],
      controllers: [EventsController],
      providers: [
        IngestKeyGuard,
        { provide: EVENTS_SERVICE, useValue: service },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
    jwt = app.get(JwtService);
  });

  afterAll(() => app.close());

  const tokenFor = (rol: string) =>
    jwt.signAsync({ sub: 'u1', email: 'a@b.co', rol });

  it('GET sin token responde 401', () =>
    request(app.getHttpServer()).get('/events').expect(401));

  it('GET con rol CLIENTE responde 403', async () => {
    const token = await tokenFor('CLIENTE');
    await request(app.getHttpServer())
      .get('/events')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('GET con rol ADMIN responde 200', async () => {
    const token = await tokenFor('ADMIN');
    await request(app.getHttpServer())
      .get('/events?usuarioId=u1')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it('POST sin clave de ingesta responde 401', () =>
    request(app.getHttpServer()).post('/events').send({}).expect(401));

  it('POST con clave pero cuerpo inválido responde 400', () =>
    request(app.getHttpServer())
      .post('/events')
      .set('x-audit-key', INGEST_KEY)
      .send({ tipo: 'REQUEST' })
      .expect(400));

  it('POST con clave y un evento de petición válido responde 201', () =>
    request(app.getHttpServer())
      .post('/events')
      .set('x-audit-key', INGEST_KEY)
      .send({
        tipo: 'REQUEST',
        servicioOrigen: 'gateway',
        accion: 'REQUEST',
        metodo: 'GET',
        ruta: '/api/ticketgo/eventos',
        codigoRespuesta: 200,
        ocurridoEn: new Date().toISOString(),
      })
      .expect(201));

  it('no existen endpoints para editar ni borrar', async () => {
    const token = await tokenFor('ADMIN');
    const auth = { Authorization: `Bearer ${token}` };
    await request(app.getHttpServer()).put('/events/e1').set(auth).expect(404);
    await request(app.getHttpServer()).patch('/events/e1').set(auth).expect(404);
    await request(app.getHttpServer()).delete('/events/e1').set(auth).expect(404);
  });
});
