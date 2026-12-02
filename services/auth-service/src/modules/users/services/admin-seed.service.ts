import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '../../../common/enums/role.enum';
import type { IPasswordHasher } from '../../../security/interfaces/password-hasher.interface';
import { PASSWORD_HASHER } from '../../../security/security.tokens';
import type { IUsersRepository } from '../interfaces/users-repository.interface';
import { USERS_REPOSITORY } from '../users.tokens';

// Crea el primer ADMIN al arrancar, porque el registro público solo crea clientes (D4).
@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeedService.name);

  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: IUsersRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: IPasswordHasher,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if ((await this.usersRepository.countByRole(Role.ADMIN)) > 0) return;

    const email = this.config
      .getOrThrow<string>('ADMIN_EMAIL')
      .trim()
      .toLowerCase();
    if (await this.usersRepository.existsByEmail(email)) {
      this.logger.warn(`No se creó el ADMIN: ${email} ya existe con otro rol`);
      return;
    }

    await this.usersRepository.create({
      nombre: 'Administrador',
      email,
      passwordHash: await this.passwordHasher.hash(
        this.config.getOrThrow<string>('ADMIN_PASSWORD'),
      ),
      rol: Role.ADMIN,
    });
    this.logger.log(`ADMIN inicial creado: ${email}`);
  }
}
