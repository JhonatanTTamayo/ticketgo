import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../../../common/enums/role.enum';
import { UsersQueryDto } from '../dto/request/users-query.dto';
import { UserResponseDto } from '../dto/response/user-response.dto';
import { UsersPageResponseDto } from '../dto/response/users-page-response.dto';
import { Usuario } from '../entities/usuario.entity';
import type { IUsersRepository } from '../interfaces/users-repository.interface';
import { IUsersService } from '../interfaces/users-service.interface';
import { toUserResponse } from '../mappers/users.mapper';
import { USERS_REPOSITORY } from '../users.tokens';

@Injectable()
export class UsersService implements IUsersService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: IUsersRepository,
  ) {}

  async findAll(query: UsersQueryDto): Promise<UsersPageResponseDto> {
    const [usuarios, total] = await this.usersRepository.findPaginated(query);
    return {
      data: usuarios.map(toUserResponse),
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async findOne(id: string): Promise<UserResponseDto> {
    return toUserResponse(await this.getUsuario(id));
  }

  async changeRole(
    id: string,
    rol: Role,
    adminId: string,
  ): Promise<UserResponseDto> {
    this.preventSelfChange(id, adminId);
    const usuario = await this.getUsuario(id);
    usuario.rol = rol;
    return toUserResponse(await this.usersRepository.save(usuario));
  }

  async changeStatus(
    id: string,
    activo: boolean,
    adminId: string,
  ): Promise<UserResponseDto> {
    this.preventSelfChange(id, adminId);
    const usuario = await this.getUsuario(id);
    usuario.activo = activo;
    return toUserResponse(await this.usersRepository.save(usuario));
  }

  private async getUsuario(id: string): Promise<Usuario> {
    const usuario = await this.usersRepository.findById(id);
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    return usuario;
  }

  // Evita que un ADMIN se quite su propio rol o se desactive y el sistema quede sin administrador.
  private preventSelfChange(id: string, adminId: string): void {
    if (id === adminId) {
      throw new ConflictException(
        'Un administrador no puede modificar su propio rol o estado',
      );
    }
  }
}
