import { Role } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { sanitizeCode, sanitizeCpf, sanitizeEmail, sanitizeLocation, sanitizePlainText } from '../../../common/sanitize.util';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  nome: string;

  @IsEmail()
  @MaxLength(120)
  @Transform(({ value }) => sanitizeEmail(value))
  email: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^(\d{3}\.?\d{3}\.?\d{3}-?\d{2}|[A-Za-z0-9._-]{3,40})$/, { message: 'CPF ou matrícula inválido' })
  @Transform(({ value }) => {
    const raw = String(value ?? '');
    return /\d/.test(raw) && raw.replace(/\D/g, '').length >= 11 ? sanitizeCpf(raw) : sanitizeCode(raw);
  })
  cpf: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Transform(({ value }) => sanitizeLocation(value))
  apto: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Transform(({ value }) => sanitizeLocation(value))
  bloco: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
  @MaxLength(128)
  @Transform(({ value }) => sanitizePlainText(value))
  password: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
