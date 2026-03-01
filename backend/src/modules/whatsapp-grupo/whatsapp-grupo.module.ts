import { Module } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { WhatsappGrupoController } from './whatsapp-grupo.controller';
import { WhatsappGrupoService } from './whatsapp-grupo.service';

@Module({
  controllers: [WhatsappGrupoController],
  providers: [WhatsappGrupoService, PrismaService],
  exports: [WhatsappGrupoService],
})
export class WhatsappGrupoModule {}
