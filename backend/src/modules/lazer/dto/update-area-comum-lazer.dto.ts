import { TipoAreaComumLazer } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, MaxLength, Max, Min } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class UpdateAreaComumLazerDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  nome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(({ value }) => sanitizePlainText(value))
  descricao?: string;

  @IsOptional()
  @IsEnum(TipoAreaComumLazer)
  tipo?: TipoAreaComumLazer;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  localizacao?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  horarioFuncionamento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @Transform(({ value }) => sanitizePlainText(value))
  orientacoesUso?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return undefined;
    return Number(value);
  })
  @IsInt()
  @Min(1)
  @Max(5000)
  capacidadeMaxima?: number;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  permiteReserva?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  ativo?: boolean;
}
