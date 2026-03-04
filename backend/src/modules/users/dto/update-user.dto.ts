import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nome?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(\d{3}\.?\d{3}\.?\d{3}-?\d{2}|[A-Za-z0-9._-]{3,40})$/, { message: 'CPF ou matrícula inválido' })
  cpf?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  apto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  bloco?: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
