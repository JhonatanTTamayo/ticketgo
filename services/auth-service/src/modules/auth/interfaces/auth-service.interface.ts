import { UserResponseDto } from '../../users/dto/response/user-response.dto';
import { LoginDto } from '../dto/request/login.dto';
import { RegisterDto } from '../dto/request/register.dto';
import { AuthResponseDto } from '../dto/response/auth-response.dto';

export interface IAuthService {
  register(dto: RegisterDto): Promise<UserResponseDto>;
  login(dto: LoginDto): Promise<AuthResponseDto>;
  getProfile(userId: string): Promise<UserResponseDto>;
}
