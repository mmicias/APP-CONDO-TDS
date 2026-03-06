import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEstoqueItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Nome do item e obrigatorio.' })
  @MaxLength(120)
  nome: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  descricao?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  categoria?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  unidade?: string;

  @Type(() => Number)
  @IsNumber({}, { message: 'Saldo inicial invalido.' })
  @Min(0, { message: 'Saldo inicial nao pode ser negativo.' })
  saldoInicial: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'Estoque minimo invalido.' })
  @Min(0, { message: 'Estoque minimo nao pode ser negativo.' })
  estoqueMinimo: number;

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
