import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export const ACOES_SOLICITACAO_ESTOQUE = ['APROVAR', 'REJEITAR', 'CONCLUIR'] as const;

export class UpdateEstoqueSolicitacaoStatusDto {
  @IsEnum(ACOES_SOLICITACAO_ESTOQUE)
  acao: (typeof ACOES_SOLICITACAO_ESTOQUE)[number];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  respostaAdmin?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Quantidade atendida invalida.' })
  @Min(0.01, { message: 'Quantidade atendida deve ser maior que zero.' })
  quantidadeAtendida?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  motivoMovimento?: string;
}
