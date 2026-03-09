import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Token é obrigatório' })
  @Transform(({ value }) => String(value ?? '').trim())
  token: string;

  @IsString()
  @MinLength(8, { message: 'A nova senha deve ter no mínimo 8 caracteres' })
  @MaxLength(128, { message: 'A nova senha excede o tamanho permitido' })
  @Transform(({ value }) => sanitizePlainText(value))
  novaSenha: string;
}
