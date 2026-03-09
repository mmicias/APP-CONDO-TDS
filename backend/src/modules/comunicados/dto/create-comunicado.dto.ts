import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, Matches } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class CreateComunicadoDto {
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120, { message: 'O título pode ter no máximo 120 caracteres' })
  @Matches(/^[\p{L}\p{N}\s.,;:!?()'"%@#&+_/-]+$/u, {
    message: 'O título contém caracteres não permitidos',
  })
  titulo: string;

  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000, { message: 'O conteúdo pode ter no máximo 2000 caracteres' })
  conteudo: string;

  @Transform(({ value }) => String(value ?? '').trim().toUpperCase())
  @IsString()
  @IsOptional()
  @IsIn(['INFORMATIVO', 'MANUTENCAO', 'URGENTE'], {
    message: 'Tipo de comunicado inválido',
  })
  tipo: string;
}
