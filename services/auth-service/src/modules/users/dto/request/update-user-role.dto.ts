import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { Role } from '../../../../common/enums/role.enum';

export class UpdateUserRoleDto {
  @ApiProperty({ enum: Role, example: Role.ORGANIZADOR })
  @IsEnum(Role)
  rol: Role;
}
