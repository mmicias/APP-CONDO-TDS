import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

// Módulos
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/user.module';
import { OcorrenciasModule } from './modules/ocorrencias/ocorrencia.module';
import { ComunicadosModule } from './modules/comunicados/comunicados.module';
import { PrismaModule } from './database/prisma.module';
import { PrismaService } from './database/prisma.service';
import { OuvidoriaModule } from './modules/ouvidoria/ouvidoria.module';
import { AnunciosModule } from './modules/anuncios/anuncios.module';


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
  ],
  controllers: [],
  providers: [PrismaService], // Remova o RolesGuard daqui
})
export class AppModule {}