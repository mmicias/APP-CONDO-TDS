// src/modules/ouvidoria/ouvidoria.module.ts
import { Module } from '@nestjs/common';
import { OuvidoriaController } from './ouvidoria.controller';
import { OuvidoriaService } from './ouvidoria.service';
import { PrismaService } from 'src/database/prisma.service'; // Ajuste conforme seu projeto

@Module({
  controllers: [OuvidoriaController],
  providers: [OuvidoriaService, PrismaService],
})
export class OuvidoriaModule {}