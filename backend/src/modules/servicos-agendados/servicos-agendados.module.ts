import { Module } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ServicosAgendadosController } from './servicos-agendados.controller';
import { ServicosAgendadosService } from './servicos-agendados.service';

@Module({
  controllers: [ServicosAgendadosController],
  providers: [ServicosAgendadosService, PrismaService],
  exports: [ServicosAgendadosService],
})
export class ServicosAgendadosModule {}
