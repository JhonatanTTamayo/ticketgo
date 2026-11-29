import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Localidad } from './entities/localidad.entity';
import { LocalidadesController } from './controllers/localidades.controller';
import { LocalidadesService } from './services/localidades.service';
import { LocalidadesTypeormRepository } from './repositories/localidades.typeorm.repository';
import { LOCALIDADES_SERVICE, LOCALIDADES_REPOSITORY } from './localidades.tokens';
import { EscenariosModule } from '../escenarios/escenarios.module';
@Module({imports:[TypeOrmModule.forFeature([Localidad]),forwardRef(()=>EscenariosModule)],controllers:[LocalidadesController],providers:[{provide:LOCALIDADES_SERVICE,useClass:LocalidadesService},{provide:LOCALIDADES_REPOSITORY,useClass:LocalidadesTypeormRepository}],exports:[LOCALIDADES_SERVICE,LOCALIDADES_REPOSITORY]})
export class LocalidadesModule {}
