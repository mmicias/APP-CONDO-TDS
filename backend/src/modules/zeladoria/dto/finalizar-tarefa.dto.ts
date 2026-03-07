import { IsOptional, IsString } from 'class-validator';

export class FinalizarTarefaDto {
  @IsOptional()
  @IsString()
  observacaoFinal?: string;
}
