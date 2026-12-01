import { Role } from '../../../common/enums/role.enum';
import { Usuario } from '../entities/usuario.entity';

export interface UsersFilter {
  rol?: Role;
  activo?: boolean;
  email?: string;
  page: number;
  limit: number;
}

export interface NewUserData {
  nombre: string;
  email: string;
  passwordHash: string;
  rol: Role;
}

export interface IUsersRepository {
  findById(id: string): Promise<Usuario | null>;
  findByEmail(email: string): Promise<Usuario | null>;
  existsByEmail(email: string): Promise<boolean>;
  findPaginated(filter: UsersFilter): Promise<[Usuario[], number]>;
  countByRole(rol: Role): Promise<number>;
  create(data: NewUserData): Promise<Usuario>;
  save(usuario: Usuario): Promise<Usuario>;
}
