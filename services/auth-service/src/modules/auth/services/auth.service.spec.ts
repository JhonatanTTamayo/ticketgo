import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '../../../common/enums/role.enum';
import {
  PASSWORD_HASHER,
  TOKEN_SERVICE,
} from '../../../security/security.tokens';
import { Usuario } from '../../users/entities/usuario.entity';
import { USERS_REPOSITORY } from '../../users/users.tokens';
import { AuthService } from './auth.service';

const buildUsuario = (overrides: Partial<Usuario> = {}): Usuario =>
  Object.assign(new Usuario(), {
    id: 'b6f1c1a2-1111-4c2d-9e3f-000000000001',
    nombre: 'Ana Pérez',
    email: 'ana@correo.com',
    passwordHash: 'hash-guardado',
    rol: Role.CLIENTE,
    activo: true,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  });

describe('AuthService', () => {
  let service: AuthService;
  const usersRepository = {
    existsByEmail: jest.fn(),
    create: jest.fn(),
    findByEmail: jest.fn(),
    findById: jest.fn(),
  };
  const passwordHasher = { hash: jest.fn(), compare: jest.fn() };
  const tokenService = { sign: jest.fn(), verify: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: USERS_REPOSITORY, useValue: usersRepository },
        { provide: PASSWORD_HASHER, useValue: passwordHasher },
        { provide: TOKEN_SERVICE, useValue: tokenService },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  describe('register', () => {
    const dto = {
      nombre: 'Ana Pérez',
      email: 'ana@correo.com',
      password: 'MiClave2026',
    };

    it('crea un CLIENTE con la contraseña hasheada y no devuelve el hash', async () => {
      usersRepository.existsByEmail.mockResolvedValue(false);
      passwordHasher.hash.mockResolvedValue('hash-nuevo');
      usersRepository.create.mockResolvedValue(
        buildUsuario({ passwordHash: 'hash-nuevo' }),
      );

      const result = await service.register(dto);

      expect(passwordHasher.hash).toHaveBeenCalledWith('MiClave2026');
      expect(usersRepository.create).toHaveBeenCalledWith({
        nombre: 'Ana Pérez',
        email: 'ana@correo.com',
        passwordHash: 'hash-nuevo',
        rol: Role.CLIENTE,
      });
      expect(result.rol).toBe(Role.CLIENTE);
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('rechaza con 409 un email ya registrado', async () => {
      usersRepository.existsByEmail.mockResolvedValue(true);

      await expect(service.register(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(usersRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const dto = { email: 'ana@correo.com', password: 'MiClave2026' };

    it('devuelve el token y los datos del usuario', async () => {
      const usuario = buildUsuario();
      usersRepository.findByEmail.mockResolvedValue(usuario);
      passwordHasher.compare.mockResolvedValue(true);
      tokenService.sign.mockResolvedValue({
        accessToken: 'token-firmado',
        expiresIn: 3600,
      });

      const result = await service.login(dto);

      expect(tokenService.sign).toHaveBeenCalledWith({
        sub: usuario.id,
        email: usuario.email,
        rol: Role.CLIENTE,
      });
      expect(result).toMatchObject({
        accessToken: 'token-firmado',
        tokenType: 'Bearer',
        expiresIn: 3600,
      });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('responde 401 si el email no existe', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);

      await expect(service.login(dto)).rejects.toThrow(
        'Credenciales inválidas',
      );
      expect(tokenService.sign).not.toHaveBeenCalled();
    });

    it('responde 401 con el mismo mensaje si la contraseña es incorrecta', async () => {
      usersRepository.findByEmail.mockResolvedValue(buildUsuario());
      passwordHasher.compare.mockResolvedValue(false);

      await expect(service.login(dto)).rejects.toThrow(
        'Credenciales inválidas',
      );
    });

    it('responde 401 si el usuario está inactivo', async () => {
      usersRepository.findByEmail.mockResolvedValue(
        buildUsuario({ activo: false }),
      );
      passwordHasher.compare.mockResolvedValue(true);

      await expect(service.login(dto)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(tokenService.sign).not.toHaveBeenCalled();
    });
  });

  describe('getProfile', () => {
    it('responde 404 si el usuario ya no existe', async () => {
      usersRepository.findById.mockResolvedValue(null);

      await expect(service.getProfile('id-inexistente')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
