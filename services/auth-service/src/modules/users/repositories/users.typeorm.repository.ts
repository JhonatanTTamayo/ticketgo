import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Like, Repository } from 'typeorm';
import { Role } from '../../../common/enums/role.enum';
import { Usuario } from '../entities/usuario.entity';
import type {
  IUsersRepository,
  NewUserData,
  UsersFilter,
} from '../interfaces/users-repository.interface';

@Injectable()
export class UsersTypeOrmRepository implements IUsersRepository {
  constructor(
    @InjectRepository(Usuario)
    private readonly repository: Repository<Usuario>,
  ) {}

  findById(id: string): Promise<Usuario | null> {
    return this.repository.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<Usuario | null> {
    return this.repository.findOne({ where: { email } });
  }

  async existsByEmail(email: string): Promise<boolean> {
    const total = await this.repository.count({ where: { email } });
    return total > 0;
  }

  findPaginated(filter: UsersFilter): Promise<[Usuario[], number]> {
    const where: FindOptionsWhere<Usuario> = {};
    if (filter.rol) where.rol = filter.rol;
    if (filter.activo !== undefined) where.activo = filter.activo;
    if (filter.email) where.email = Like(`%${filter.email}%`);

    return this.repository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (filter.page - 1) * filter.limit,
      take: filter.limit,
    });
  }

  countByRole(rol: Role): Promise<number> {
    return this.repository.count({ where: { rol } });
  }

  create(data: NewUserData): Promise<Usuario> {
    const usuario = this.repository.create(data);
    return this.repository.save(usuario);
  }

  save(usuario: Usuario): Promise<Usuario> {
    return this.repository.save(usuario);
  }
}
