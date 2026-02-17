import { Module } from '@nestjs/common';
import { ComunicadosController } from './comunicados.controller';
import { ComunicadosService } from './comunicado.service';
import { PrismaService } from '../../database/prisma.service';

@Module({
  controllers: [ComunicadosController],
  providers: [ComunicadosService, PrismaService],
  exports: [ComunicadosService],
})
export class ComunicadosModule {}