import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export const TIPOS_MOVIMENTO_ESTOQUE = ['ENTRADA', 'SAIDA', 'AJUSTE'] as const;

export class CreateEstoqueMovimentoDto {
  @IsUUID('4', { message: 'Item invalido.' })
  itemId: string;

  @IsEnum(TIPOS_MOVIMENTO_ESTOQUE)
  tipo: (typeof TIPOS_MOVIMENTO_ESTOQUE)[number];

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Quantidade invalida.' })
  @Min(0.01, { message: 'Quantidade deve ser maior que zero.' })
  quantidade?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Saldo ajustado invalido.' })
  @Min(0, { message: 'Saldo ajustado nao pode ser negativo.' })
  saldoAjustado?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  motivo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  origem?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  origemRefId?: string;
}
