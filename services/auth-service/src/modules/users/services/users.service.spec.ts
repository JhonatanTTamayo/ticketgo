import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '../../../common/enums/role.enum';
import { Usuario } from '../entities/usuario.entity';
import { USERS_REPOSITORY } from '../users.tokens';
import { UsersService } from './users.service';

const ADMIN_ID = 'a0000000-0000-4000-8000-000000000001';
const CLIENTE_ID = 'c0000000-0000-4000-8000-000000000002';

const buildUsuario = (overrides: Partial<Usuario> = {}): Usuario =>
  Object.assign(new Usuario(), {
    id: CLIENTE_ID,
    nombre: 'Ana Pérez',
    email: 'ana@correo.com',
    passwordHash: 'hash-guardado',
    rol: Role.CLIENTE,
    activo: true,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  });

describe('UsersService', () => {
  let service: UsersService;
  const usersRepository = {
    findPaginated: jest.fn(),
    findById: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    usersRepository.save.mockImplementation((usuario: Usuario) =>
      Promise.resolve(usuario),
    );
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: USERS_REPOSITORY, useValue: usersRepository },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  it('pagina el listado y calcula el total de páginas', async () => {
    usersRepository.findPaginated.mockResolvedValue([[buildUsuario()], 45]);

    const result = await service.findAll({ page: 2, limit: 20 });

    expect(usersRepository.findPaginated).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
    });
    expect(result).toMatchObject({
      total: 45,
      page: 2,
      limit: 20,
      totalPages: 3,
    });
    expect(result.data[0]).not.toHaveProperty('passwordHash');
  });

  it('cambia el rol de otro usuario', async () => {
    usersRepository.findById.mockResolvedValue(buildUsuario());

    const result = await service.changeRole(
      CLIENTE_ID,
      Role.ORGANIZADOR,
      ADMIN_ID,
    );

    expect(result.rol).toBe(Role.ORGANIZADOR);
    expect(usersRepository.save).toHaveBeenCalled();
  });

  it('desactiva a otro usuario', async () => {
    usersRepository.findById.mockResolvedValue(buildUsuario());

    const result = await service.changeStatus(CLIENTE_ID, false, ADMIN_ID);

    expect(result.activo).toBe(false);
  });

  it('impide que un ADMIN cambie su propio rol o estado', async () => {
    await expect(
      service.changeRole(ADMIN_ID, Role.CLIENTE, ADMIN_ID),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(
      service.changeStatus(ADMIN_ID, false, ADMIN_ID),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersRepository.save).not.toHaveBeenCalled();
  });

  it('responde 404 si el usuario no existe', async () => {
    usersRepository.findById.mockResolvedValue(null);

    await expect(service.findOne(CLIENTE_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
