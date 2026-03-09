import { Module } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { LazerController } from './lazer.controller';
import { LazerService } from './lazer.service';

@Module({
  controllers: [LazerController],
  providers: [LazerService, PrismaService],
  exports: [LazerService],
})
export class LazerModule {}
