import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity';
import { UsersTypeOrmRepository } from './repositories/users.typeorm.repository';
import { USERS_REPOSITORY } from './users.tokens';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario])],
  providers: [{ provide: USERS_REPOSITORY, useClass: UsersTypeOrmRepository }],
  exports: [USERS_REPOSITORY],
})
export class UsersModule {}