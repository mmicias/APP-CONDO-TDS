import { IsNotEmpty, IsString } from 'class-validator';

export class FinalizarTarefaDto {
  @IsString()
  @IsNotEmpty()
  observacaoFinal: string;
}
