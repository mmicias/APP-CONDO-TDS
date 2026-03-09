import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsString, MaxLength, Matches } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class CreateOuvidoriaDto {
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty({ message: 'O assunto é obrigatório' })
  @MaxLength(120, { message: 'O assunto pode ter no máximo 120 caracteres' })
  @Matches(/^[\p{L}\p{N}\s.,;:!?()'"%@#&+_/-]+$/u, {
    message: 'O assunto contém caracteres não permitidos',
  })
  assunto: string;

  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty({ message: 'A mensagem não pode estar vazia' })
  @MaxLength(1500, { message: 'A mensagem pode ter no máximo 1500 caracteres' })
  mensagem: string;

  @Transform(({ value }) => String(value ?? '').trim().toUpperCase())
  @IsString()
  @IsNotEmpty()
  @IsIn(['SUGESTAO', 'RECLAMACAO', 'SOLICITACAO_ZELADOR'], {
    message: 'Tipo de solicitação inválido',
  })
  tipo: string;
}
