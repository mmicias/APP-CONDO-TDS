import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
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
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  ativo?: boolean;
}
