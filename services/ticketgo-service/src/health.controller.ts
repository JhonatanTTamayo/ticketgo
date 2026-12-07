import { Controller, Get } from '@nestjs/common';
import { Public } from './integrations/local-security/security';

@Controller('health')
export class HealthController {
  @Public()
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'ticketgo-service',
    };
  }
}