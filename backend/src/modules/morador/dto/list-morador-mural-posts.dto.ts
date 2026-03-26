import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListMoradorMuralPostsDto {
  @IsOptional()
  @IsString()
  @IsIn(['ATIVO', 'ENCERRADO'])
  status?: 'ATIVO' | 'ENCERRADO';

  @IsOptional()
  @IsString()
  @IsIn(['ACHADOS_PERDIDOS', 'DOACAO', 'COMUNIDADE', 'OUTROS'])
  categoria?: 'ACHADOS_PERDIDOS' | 'DOACAO' | 'COMUNIDADE' | 'OUTROS';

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
  @IsIn(['createdAt', 'updatedAt', 'categoria', 'titulo', 'status'])
  sortBy?: 'createdAt' | 'updatedAt' | 'categoria' | 'titulo' | 'status';

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
