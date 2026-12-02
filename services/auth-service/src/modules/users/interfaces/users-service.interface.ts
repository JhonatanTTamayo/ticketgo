import { Role } from '../../../common/enums/role.enum';
import { UsersQueryDto } from '../dto/request/users-query.dto';
import { UserResponseDto } from '../dto/response/user-response.dto';
import { UsersPageResponseDto } from '../dto/response/users-page-response.dto';

export interface IUsersService {
  findAll(query: UsersQueryDto): Promise<UsersPageResponseDto>;
  findOne(id: string): Promise<UserResponseDto>;
  changeRole(id: string, rol: Role, adminId: string): Promise<UserResponseDto>;
  changeStatus(
    id: string,
    activo: boolean,
    adminId: string,
  ): Promise<UserResponseDto>;
}
