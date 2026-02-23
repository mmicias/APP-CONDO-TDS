import { Module } from '@nestjs/common';
import { ZeladoriaGateway } from './gateways/zeladoria.gateway';
import { NotificacaoService } from './services/notificacao.service';
import { ZeladoriaController } from './zeladoria.controller';
import { ZeladoriaService } from './zeladoria.service';

@Module({
  controllers: [ZeladoriaController],
  providers: [ZeladoriaService, NotificacaoService, ZeladoriaGateway],
  exports: [ZeladoriaService],
})
export class ZeladoriaModule {}
