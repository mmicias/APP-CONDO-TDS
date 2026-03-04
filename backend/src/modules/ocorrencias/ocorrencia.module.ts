import { Module } from '@nestjs/common';
import { OcorrenciasController } from './ocorrencia.controller';
import { OcorrenciasService } from './ocorrencia.service';
import { PrismaService } from '../../database/prisma.service';
import { OcorrenciaGateway } from './gateways/ocorrencia.gateway';
import { NotificacaoOcorrenciaService } from './services/notificacao-ocorrencia.service';

@Module({
  controllers: [OcorrenciasController],
  providers: [OcorrenciasService, PrismaService, OcorrenciaGateway, NotificacaoOcorrenciaService],
  exports: [OcorrenciasService],
})
export class OcorrenciasModule {}
