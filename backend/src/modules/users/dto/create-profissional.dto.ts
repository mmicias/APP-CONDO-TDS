import { Transform } from 'class-transformer';
import { IsArray, IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { sanitizeCpf, sanitizeEmail, sanitizePlainText, sanitizeSlug } from '../../../common/sanitize.util';

export class CreateProfissionalDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  nome!: string;

  @IsEmail({}, { message: 'E-mail inválido' })
  @MaxLength(120)
  @Transform(({ value }) => sanitizeEmail(value))
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'CPF é obrigatório' })
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF inválido' })
  @Transform(({ value }) => sanitizeCpf(value))
  cpf!: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
  @MaxLength(128)
  @Transform(({ value }) => sanitizePlainText(value))
  password!: string;

  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => Array.isArray(value) ? value.map((item) => sanitizeSlug(item)) : [])
  tenantIds!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(({ value }) => sanitizePlainText(value))
  cargo?: string;
}
