import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from '../eventos/entities/evento.entity';
import { Localidad } from '../localidades/entities/localidad.entity';
import { EVENTO_PRECIOS } from '../eventos/eventos.tokens';
import { PrecioLocalidad } from './entities/precio-localidad.entity';
import { PreciosController } from './controllers/precios.controller';
import { PreciosService } from './services/precios.service';
import { PreciosTypeormRepository } from './repositories/precios.typeorm.repository';
import { PRECIOS_SERVICE, PRECIOS_REPOSITORY, PRECIO_LOOKUP } from './precios.tokens';
@Module({imports:[TypeOrmModule.forFeature([PrecioLocalidad,Evento,Localidad])],controllers:[PreciosController],providers:[{provide:PRECIOS_REPOSITORY,useClass:PreciosTypeormRepository},{provide:PRECIOS_SERVICE,useClass:PreciosService},{provide:EVENTO_PRECIOS,useExisting:PRECIOS_SERVICE},{provide:PRECIO_LOOKUP,useExisting:PRECIOS_SERVICE}],exports:[PRECIOS_SERVICE,EVENTO_PRECIOS,PRECIO_LOOKUP]})
export class PreciosModule {}
