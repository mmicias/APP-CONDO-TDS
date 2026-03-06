import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsUUID, Min } from 'class-validator';
import { TIPOS_MOVIMENTO_ESTOQUE } from './create-estoque-movimento.dto';

export class ListEstoqueMovimentosDto {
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
  @IsUUID('4')
  itemId?: string;

  @IsOptional()
  @IsEnum(TIPOS_MOVIMENTO_ESTOQUE)
  tipo?: (typeof TIPOS_MOVIMENTO_ESTOQUE)[number];
}
