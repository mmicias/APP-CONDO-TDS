import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';
import { PRIORIDADES_TAREFA, STATUS_TAREFA_INPUT } from './create-tarefa.dto';

export class UpdateTarefaDto {
  @IsOptional()
  @IsString()
  titulo?: string;

  @IsOptional()
  @IsString()
  descricao?: string;

  @IsOptional()
  @IsString()
  local?: string;

  @IsOptional()
  @IsString()
  @IsIn(PRIORIDADES_TAREFA)
  prioridade?: 'BAIXA' | 'MEDIA' | 'ALTA';

  @IsOptional()
  @IsString()
  @IsIn(STATUS_TAREFA_INPUT)
  status?: 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CRIADA' | 'RECEBIDA' | 'TRABALHANDO' | 'FINALIZADA' | 'AVALIADA';

  @IsOptional()
  @IsBoolean()
  enviarPush?: boolean;
}
