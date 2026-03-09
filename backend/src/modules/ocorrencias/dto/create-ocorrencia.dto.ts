import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, MaxLength, Matches } from 'class-validator';
import { sanitizeLocation, sanitizePlainText } from '../../../common/sanitize.util';

export class CreateOcorrenciaDto {
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty({ message: 'O título é obrigatório' })
  @MaxLength(120, { message: 'O título pode ter no máximo 120 caracteres' })
  @Matches(/^[\p{L}\p{N}\s.,;:!?()'"%@#&+_/-]+$/u, {
    message: 'O título contém caracteres não permitidos',
  })
  titulo: string;

  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty({ message: 'A descrição é obrigatória' })
  @MaxLength(1500, { message: 'A descrição pode ter no máximo 1500 caracteres' })
  descricao: string;

  @Transform(({ value }) => sanitizeLocation(value))
  @IsString()
  @IsOptional()
  @MaxLength(120, { message: 'O local pode ter no máximo 120 caracteres' })
  local?: string;

  @Transform(({ value }) => sanitizeLocation(value))
  @IsString()
  @IsOptional()
  @MaxLength(120, { message: 'A localização pode ter no máximo 120 caracteres' })
  localizacao?: string;
}
