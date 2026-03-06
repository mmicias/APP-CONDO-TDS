import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export const STATUS_SOLICITACAO_ESTOQUE = ['PENDENTE', 'APROVADA', 'REJEITADA', 'CONCLUIDA'] as const;

export class ListEstoqueSolicitacoesDto {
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
  @IsEnum(STATUS_SOLICITACAO_ESTOQUE)
  status?: (typeof STATUS_SOLICITACAO_ESTOQUE)[number];

  @IsOptional()
  @IsUUID('4')
  itemId?: string;
}
