import { Module } from '@nestjs/common';
import { ReportesController } from './controllers/reportes.controller';
import { REPORTES_REPOSITORY, REPORTES_SERVICE } from './reportes.tokens';
import { ReportesTypeOrmRepository } from './repositories/reportes.typeorm.repository';
import { ReportesService } from './services/reportes.service';

@Module({
  controllers: [ReportesController],
  providers: [
    { provide: REPORTES_REPOSITORY, useClass: ReportesTypeOrmRepository },
    { provide: REPORTES_SERVICE, useClass: ReportesService },
  ],
})
export class ReportesModule {}
