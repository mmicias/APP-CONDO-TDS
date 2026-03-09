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
import { TelefonesUteisModule } from './modules/telefones-uteis/telefones-uteis.module';
import { HealthController } from './health.controller';
import { ServicosAgendadosModule } from './modules/servicos-agendados/servicos-agendados.module';
import { WhatsappGrupoModule } from './modules/whatsapp-grupo/whatsapp-grupo.module';
import { EstoqueModule } from './modules/estoque/estoque.module';
import { CondominiosModule } from './modules/condominios/condominios.module';
import { CamerasModule } from './modules/cameras/cameras.module';
import { LazerModule } from './modules/lazer/lazer.module';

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
    TelefonesUteisModule,
    ServicosAgendadosModule,
    WhatsappGrupoModule,
    EstoqueModule,
    CondominiosModule,
    CamerasModule,
    LazerModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
