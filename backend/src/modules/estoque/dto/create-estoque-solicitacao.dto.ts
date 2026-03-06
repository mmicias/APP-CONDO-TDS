import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export const PRIORIDADES_SOLICITACAO_ESTOQUE = ['BAIXA', 'MEDIA', 'ALTA'] as const;

export class CreateEstoqueSolicitacaoDto {
  @IsUUID('4', { message: 'Item invalido.' })
  itemId: string;

  @Type(() => Number)
  @IsNumber({}, { message: 'Quantidade solicitada invalida.' })
  @Min(0.01, { message: 'Quantidade solicitada deve ser maior que zero.' })
  quantidadeSolicitada: number;

  @IsOptional()
  @IsEnum(PRIORIDADES_SOLICITACAO_ESTOQUE)
  prioridade?: (typeof PRIORIDADES_SOLICITACAO_ESTOQUE)[number];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  justificativa?: string;
}
