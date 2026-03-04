// src/modules/ouvidoria/ouvidoria.module.ts
import { Module } from '@nestjs/common';
import { OuvidoriaController } from './ouvidoria.controller';
import { OuvidoriaService } from './ouvidoria.service';
import { PrismaService } from 'src/database/prisma.service'; // Ajuste conforme seu projeto
import { OuvidoriaGateway } from './gateways/ouvidoria.gateway';
import { NotificacaoOuvidoriaService } from './services/notificacao-ouvidoria.service';

@Module({
  controllers: [OuvidoriaController],
  providers: [OuvidoriaService, OuvidoriaGateway, NotificacaoOuvidoriaService, PrismaService],
})
export class OuvidoriaModule {}
