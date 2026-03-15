import { Transform } from 'class-transformer';
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class CreateReservaLazerDto {
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  areaComumId: string;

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
