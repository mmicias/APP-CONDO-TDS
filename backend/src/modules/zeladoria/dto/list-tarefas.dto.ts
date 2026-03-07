import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListTarefasDto {
  @IsOptional()
  @IsString()
  @IsIn(['ABERTA', 'EM_ANDAMENTO', 'CONCLUIDO', 'CRIADA', 'RECEBIDA', 'TRABALHANDO', 'FINALIZADA', 'AVALIADA'])
  status?: 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CRIADA' | 'RECEBIDA' | 'TRABALHANDO' | 'FINALIZADA' | 'AVALIADA';

  @IsOptional()
  @IsString()
  funcionarioId?: string;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  @IsIn(['createdAt', 'updatedAt', 'titulo', 'status', 'prioridade', 'startedAt', 'finishedAt', 'avaliadoAt'])
  sortBy?: 'createdAt' | 'updatedAt' | 'titulo' | 'status' | 'prioridade' | 'startedAt' | 'finishedAt' | 'avaliadoAt';

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
