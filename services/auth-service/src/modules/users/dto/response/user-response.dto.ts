import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../../../common/enums/role.enum';

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Ana Pérez' })
  nombre: string;

  @ApiProperty({ example: 'ana@correo.com' })
  email: string;

  @ApiProperty({ enum: Role, example: Role.CLIENTE })
  rol: Role;

  @ApiProperty()
  activo: boolean;

  @ApiProperty()
  createdAt: Date;
}
