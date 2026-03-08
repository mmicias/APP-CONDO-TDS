import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';

export class ForgotPasswordDto {
  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['EMAIL', 'WHATSAPP'], { message: 'Canal inválido para recuperação de senha' })
  channel?: 'EMAIL' | 'WHATSAPP';

  @ValidateIf((obj) => (obj.channel || 'EMAIL') === 'EMAIL')
  @IsNotEmpty({ message: 'O e-mail é obrigatório para recuperação por e-mail' })
  @IsEmail({}, { message: 'E-mail inválido' })
  email?: string;

  @ValidateIf((obj) => obj.channel === 'WHATSAPP')
  @IsNotEmpty({ message: 'O telefone é obrigatório para recuperação por WhatsApp' })
  @IsString()
  @Matches(/^[+\d()\s.-]{10,20}$/, { message: 'Telefone inválido' })
  phone?: string;
}
