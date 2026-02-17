import { Module } from '@nestjs/common';
import { OcorrenciasController } from './ocorrencia.controller';
import { OcorrenciasService } from './ocorrencia.service';
import { PrismaService } from '../../database/prisma.service';

@Module({
  controllers: [OcorrenciasController],
  providers: [OcorrenciasService, PrismaService],
  exports: [OcorrenciasService],
})
export class OcorrenciasModule {}