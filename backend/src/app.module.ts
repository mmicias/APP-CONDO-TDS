import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

// Módulos
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/user.module';
import { OcorrenciasModule } from './modules/ocorrencias/ocorrencia.module';
import { ComunicadosModule } from './modules/comunicados/comunicados.module';
import { PrismaModule } from './database/prisma.module';
import { OuvidoriaModule } from './modules/ouvidoria/ouvidoria.module';
import { AnunciosModule } from './modules/anuncios/anuncios.module';
import { ZeladoriaModule } from './modules/zeladoria/zeladoria.module';
import { AreasModule } from './modules/areas/areas.module';
import { TransparenciaModule } from './modules/tranparencia/transparencia.module';
import { MoradorModule } from './modules/morador/morador.module';

// app.module.ts - REMOVA o bloco de providers que contém o APP_GUARD
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    OcorrenciasModule,
    ComunicadosModule,
    OuvidoriaModule,
    AnunciosModule,
    ZeladoriaModule,
    AreasModule,
    TransparenciaModule,
    MoradorModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
