import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListMoradorAvisosDto {
  @IsOptional()
  @IsString()
  @IsIn(['INICIADO', 'EM_ANDAMENTO', 'CONCLUIDO'])
  status?: 'INICIADO' | 'EM_ANDAMENTO' | 'CONCLUIDO';

  @IsOptional()
  @IsString()
  @IsIn(['OBRA', 'VAZAMENTO', 'INFORME', 'OUTROS'])
  tipo?: 'OBRA' | 'VAZAMENTO' | 'INFORME' | 'OUTROS';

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
  @IsIn(['createdAt', 'updatedAt', 'status', 'tipo', 'titulo'])
  sortBy?: 'createdAt' | 'updatedAt' | 'status' | 'tipo' | 'titulo';

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
