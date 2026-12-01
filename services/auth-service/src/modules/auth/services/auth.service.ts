import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '../../../common/enums/role.enum';
import type { IPasswordHasher } from '../../../security/interfaces/password-hasher.interface';
import type { ITokenService } from '../../../security/interfaces/token-service.interface';
import {
  PASSWORD_HASHER,
  TOKEN_SERVICE,
} from '../../../security/security.tokens';
import { UserResponseDto } from '../../users/dto/response/user-response.dto';
import type { IUsersRepository } from '../../users/interfaces/users-repository.interface';
import { toUserResponse } from '../../users/mappers/users.mapper';
import { USERS_REPOSITORY } from '../../users/users.tokens';
import { LoginDto } from '../dto/request/login.dto';
import { RegisterDto } from '../dto/request/register.dto';
import { AuthResponseDto } from '../dto/response/auth-response.dto';
import { IAuthService } from '../interfaces/auth-service.interface';

@Injectable()
export class AuthService implements IAuthService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: IUsersRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: IPasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokenService: ITokenService,
  ) {}

  async register(dto: RegisterDto): Promise<UserResponseDto> {
    if (await this.usersRepository.existsByEmail(dto.email)) {
      throw new ConflictException('El email ya está registrado');
    }

    // El registro público siempre crea clientes; solo un ADMIN puede cambiar roles (D4).
    const usuario = await this.usersRepository.create({
      nombre: dto.nombre,
      email: dto.email,
      passwordHash: await this.passwordHasher.hash(dto.password),
      rol: Role.CLIENTE,
    });
    return toUserResponse(usuario);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const usuario = await this.usersRepository.findByEmail(dto.email);
    const passwordOk =
      usuario !== null &&
      (await this.passwordHasher.compare(dto.password, usuario.passwordHash));

    // Mismo mensaje si el email no existe o la contraseña falla: no se revela qué cuentas existen.
    if (!usuario || !passwordOk)
      throw new UnauthorizedException('Credenciales inválidas');
    if (!usuario.activo) throw new UnauthorizedException('Usuario inactivo');

    const { accessToken, expiresIn } = await this.tokenService.sign({
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
      user: toUserResponse(usuario),
    };
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    const usuario = await this.usersRepository.findById(userId);
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return toUserResponse(usuario);
  }
}
