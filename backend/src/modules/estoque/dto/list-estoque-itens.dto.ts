import { Type } from 'class-transformer';
import { IsBooleanString, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class ListEstoqueItensDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsBooleanString()
  ativo?: string;

  @IsOptional()
  @IsBooleanString()
  baixoEstoque?: string;

  @IsOptional()
  @IsIn(['nome', 'categoria', 'updatedAt', 'createdAt', 'saldoAtual'])
  sortBy?: 'nome' | 'categoria' | 'updatedAt' | 'createdAt' | 'saldoAtual';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
