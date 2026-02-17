import { Module } from '@nestjs/common';
import { AnunciosService } from './anuncios.service';
import { AnunciosController } from './anuncios.controller';
import { PrismaService } from 'src/database/prisma.service'; // Ajuste o caminho se necessário

@Module({
  controllers: [AnunciosController],
  providers: [AnunciosService, PrismaService],
  exports: [AnunciosService], // Caso outro módulo precise usar lógica de anúncios no futuro
})
export class AnunciosModule {}