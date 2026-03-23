import { Transform } from 'class-transformer';
import { TipoMoradorMural } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class CreateMoradorMuralPostDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  titulo: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  @Transform(({ value }) => sanitizePlainText(value))
  descricao: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @Transform(({ value }) => sanitizePlainText(value))
  localReferencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @Transform(({ value }) => sanitizePlainText(value))
  contato?: string;

  @IsOptional()
  @IsEnum(TipoMoradorMural)
  categoria?: TipoMoradorMural;
}
