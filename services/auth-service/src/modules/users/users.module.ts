import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SecurityModule } from '../../security/security.module';
import { UsersController } from './controllers/users.controller';
import { Usuario } from './entities/usuario.entity';
import { UsersTypeOrmRepository } from './repositories/users.typeorm.repository';
import { AdminSeedService } from './services/admin-seed.service';
import { UsersService } from './services/users.service';
import { USERS_REPOSITORY, USERS_SERVICE } from './users.tokens';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario]), SecurityModule],
  controllers: [UsersController],
  providers: [
    { provide: USERS_REPOSITORY, useClass: UsersTypeOrmRepository },
    { provide: USERS_SERVICE, useClass: UsersService },
    AdminSeedService,
  ],
  exports: [USERS_REPOSITORY],
})
export class UsersModule {}
