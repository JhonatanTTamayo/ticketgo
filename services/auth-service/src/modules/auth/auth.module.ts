import { Module } from '@nestjs/common';
import { SecurityModule } from '../../security/security.module';
import { UsersModule } from '../users/users.module';
import { AUTH_SERVICE } from './auth.tokens';
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';

@Module({
  imports: [UsersModule, SecurityModule],
  controllers: [AuthController],
  providers: [{ provide: AUTH_SERVICE, useClass: AuthService }],
})
export class AuthModule {}
