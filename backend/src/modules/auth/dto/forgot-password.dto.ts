import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';
import { sanitizeEmail, sanitizePhone, sanitizeSlug } from '../../../common/sanitize.util';

export class ForgotPasswordDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(({ value }) => sanitizeSlug(value))
  tenantId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['EMAIL', 'WHATSAPP'], { message: 'Canal inválido para recuperação de senha' })
  channel?: 'EMAIL' | 'WHATSAPP';

  @ValidateIf((obj) => (obj.channel || 'EMAIL') === 'EMAIL')
  @IsNotEmpty({ message: 'O e-mail é obrigatório para recuperação por e-mail' })
  @IsEmail({}, { message: 'E-mail inválido' })
  @MaxLength(120)
  @Transform(({ value }) => sanitizeEmail(value))
  email?: string;

  @ValidateIf((obj) => obj.channel === 'WHATSAPP')
  @IsNotEmpty({ message: 'O telefone é obrigatório para recuperação por WhatsApp' })
  @IsString()
  @Matches(/^[+\d()\s.-]{10,20}$/, { message: 'Telefone inválido' })
  @Transform(({ value }) => sanitizePhone(value))
  phone?: string;
}
