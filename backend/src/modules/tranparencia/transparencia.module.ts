import { Module } from '@nestjs/common';
import { TransparenciaController } from './transparencia.controller';
import { TransparenciasService } from './transparencias.service';

@Module({
  controllers: [TransparenciaController],
  providers: [TransparenciasService],
  exports: [TransparenciasService],
})
export class TransparenciaModule {}
