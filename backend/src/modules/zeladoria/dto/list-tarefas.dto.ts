import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListTarefasDto {
  @IsOptional()
  @IsString()
  @IsIn(['PENDENTE', 'EM_ANDAMENTO', 'FINALIZADA'])
  status?: 'PENDENTE' | 'EM_ANDAMENTO' | 'FINALIZADA';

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
  @IsIn(['createdAt', 'updatedAt', 'titulo', 'status', 'startedAt', 'finishedAt'])
  sortBy?: 'createdAt' | 'updatedAt' | 'titulo' | 'status' | 'startedAt' | 'finishedAt';

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
