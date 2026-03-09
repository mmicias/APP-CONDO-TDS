import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import {
  sanitizeCode,
  sanitizeCpf,
  sanitizeEmail,
  sanitizeLocation,
  sanitizePlainText,
  sanitizePhone,
  sanitizeSlug,
} from '../../../common/sanitize.util';

export class RegisterDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(({ value }) => sanitizeSlug(value))
  tenantId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  nome: string;

  @IsEmail()
  @MaxLength(120)
  @Transform(({ value }) => sanitizeEmail(value))
  email: string;

  @IsOptional()
  @IsString()
  @Matches(/^[+\d()\s.-]{10,20}$/, { message: 'Telefone inválido' })
  @Transform(({ value }) => sanitizePhone(value))
  phone?: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF inválido' })
  @Transform(({ value }) => sanitizeCpf(value))
  cpf: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Transform(({ value }) => sanitizeLocation(value))
  apto: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Transform(({ value }) => sanitizeCode(value))
  bloco: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
  @MaxLength(128)
  @Transform(({ value }) => sanitizePlainText(value))
  password: string;
}
