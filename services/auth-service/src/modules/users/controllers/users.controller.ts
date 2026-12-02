import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { ErrorResponseDto } from '../../../common/dto/error-response.dto';
import { Role } from '../../../common/enums/role.enum';
import type { JwtPayload } from '../../../common/interfaces/jwt-payload.interface';
import { UpdateUserRoleDto } from '../dto/request/update-user-role.dto';
import { UpdateUserStatusDto } from '../dto/request/update-user-status.dto';
import { UsersQueryDto } from '../dto/request/users-query.dto';
import { UserResponseDto } from '../dto/response/user-response.dto';
import { UsersPageResponseDto } from '../dto/response/users-page-response.dto';
import type { IUsersService } from '../interfaces/users-service.interface';
import { USERS_SERVICE } from '../users.tokens';

@ApiTags('users')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiForbiddenResponse({ type: ErrorResponseDto })
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(
    @Inject(USERS_SERVICE) private readonly usersService: IUsersService,
  ) {}

  @Get()
  @ApiOkResponse({ type: UsersPageResponseDto })
  findAll(@Query() query: UsersQueryDto): Promise<UsersPageResponseDto> {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<UserResponseDto> {
    return this.usersService.findOne(id);
  }

  @Patch(':id/role')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  changeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() admin: JwtPayload,
  ): Promise<UserResponseDto> {
    return this.usersService.changeRole(id, dto.rol, admin.sub);
  }

  @Patch(':id/status')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() admin: JwtPayload,
  ): Promise<UserResponseDto> {
    return this.usersService.changeStatus(id, dto.activo, admin.sub);
  }
}
