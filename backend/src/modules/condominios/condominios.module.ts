import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module';
import { CondominiosController } from './condominios.controller';
import { CondominiosService } from './condominios.service';

@Module({
  imports: [PrismaModule],
  controllers: [CondominiosController],
  providers: [CondominiosService],
  exports: [CondominiosService],
})
export class CondominiosModule {}
