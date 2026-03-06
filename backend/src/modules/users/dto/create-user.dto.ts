import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nome: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^(\d{3}\.?\d{3}\.?\d{3}-?\d{2}|[A-Za-z0-9._-]{3,40})$/, { message: 'CPF ou matrícula inválido' })
  cpf: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  apto: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  bloco: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
  @MaxLength(128)
  password: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
