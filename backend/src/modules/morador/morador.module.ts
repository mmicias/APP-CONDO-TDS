import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { MoradorController } from './morador.controller';
import { MoradorService } from './morador.service';
import { MoradorGateway } from './gateways/morador.gateway';
import { NotificacaoMoradorService } from './services/notificacao-morador.service';

@Module({
  imports: [ConfigModule, JwtModule],
  controllers: [MoradorController],
  providers: [MoradorService, MoradorGateway, NotificacaoMoradorService, PrismaService],
  exports: [MoradorService],
})
export class MoradorModule {}
