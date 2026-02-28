import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListTarefasDto {
  @IsOptional()
  @IsString()
  @IsIn(['CRIADA', 'RECEBIDA', 'TRABALHANDO', 'FINALIZADA', 'AVALIADA'])
  status?: 'CRIADA' | 'RECEBIDA' | 'TRABALHANDO' | 'FINALIZADA' | 'AVALIADA';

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
  @IsIn(['createdAt', 'updatedAt', 'titulo', 'status', 'startedAt', 'finishedAt', 'avaliadoAt'])
  sortBy?: 'createdAt' | 'updatedAt' | 'titulo' | 'status' | 'startedAt' | 'finishedAt' | 'avaliadoAt';

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
