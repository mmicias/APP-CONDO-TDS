import { Module } from '@nestjs/common';
import { TelefonesUteisController } from './telefones-uteis.controller';
import { TelefonesUteisService } from './telefones-uteis.service';

@Module({
  controllers: [TelefonesUteisController],
  providers: [TelefonesUteisService],
  exports: [TelefonesUteisService],
})
export class TelefonesUteisModule {}
