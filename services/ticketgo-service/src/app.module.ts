import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LocalJwtGuard } from './integrations/local-security/security';
import { EscenariosModule } from './modules/escenarios/escenarios.module';
import { LocalidadesModule } from './modules/localidades/localidades.module';
import { EventosModule } from './modules/eventos/eventos.module';
import { PreciosModule } from './modules/precios/precios.module';
@Module({
 imports: [ConfigModule.forRoot({isGlobal:true}),
 JwtModule.registerAsync({inject:[ConfigService],useFactory:(c:ConfigService)=>({secret:c.getOrThrow<string>('JWT_SECRET')})}),
 TypeOrmModule.forRootAsync({inject:[ConfigService],useFactory:(c:ConfigService)=>({type:'mysql',host:c.getOrThrow<string>('DB_HOST'),port:Number(c.get('DB_PORT',3306)),username:c.getOrThrow<string>('DB_USER'),password:c.getOrThrow<string>('DB_PASSWORD'),database:c.getOrThrow<string>('DB_NAME'),autoLoadEntities:true,synchronize:c.get('NODE_ENV')==='development' && c.get('DB_SYNC')==='true'})}),
 EscenariosModule, LocalidadesModule, EventosModule, PreciosModule],
 providers:[{provide:APP_GUARD,useClass:LocalJwtGuard}]
})
export class AppModule {}
