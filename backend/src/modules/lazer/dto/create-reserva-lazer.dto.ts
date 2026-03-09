import { Transform } from 'class-transformer';
import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { TipoEspacoLazer } from '@prisma/client';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class CreateReservaLazerDto {
  @IsEnum(TipoEspacoLazer)
  tipoEspaco: TipoEspacoLazer;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  titulo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => sanitizePlainText(value))
  observacao?: string;

  @IsDateString()
  inicioAt: string;

  @IsDateString()
  fimAt: string;
}
