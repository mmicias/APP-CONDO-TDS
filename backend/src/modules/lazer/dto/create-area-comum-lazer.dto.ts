import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class CreateAreaComumLazerDto {
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  nome: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(({ value }) => sanitizePlainText(value))
  descricao?: string;
}
