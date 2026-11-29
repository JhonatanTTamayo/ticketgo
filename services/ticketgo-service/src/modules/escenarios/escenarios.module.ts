import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Escenario } from './entities/escenario.entity';
import { EscenariosController } from './controllers/escenarios.controller';
import { EscenariosService } from './services/escenarios.service';
import { EscenariosTypeormRepository } from './repositories/escenarios.typeorm.repository';
import { ESCENARIOS_SERVICE, ESCENARIOS_REPOSITORY } from './escenarios.tokens';
import { LocalidadesModule } from '../localidades/localidades.module';
@Module({imports:[TypeOrmModule.forFeature([Escenario]),forwardRef(()=>LocalidadesModule)],controllers:[EscenariosController],providers:[{provide:ESCENARIOS_SERVICE,useClass:EscenariosService},{provide:ESCENARIOS_REPOSITORY,useClass:EscenariosTypeormRepository}],exports:[ESCENARIOS_SERVICE,ESCENARIOS_REPOSITORY]})
export class EscenariosModule {}
