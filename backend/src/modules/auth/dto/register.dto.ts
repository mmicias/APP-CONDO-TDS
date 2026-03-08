import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  tenantId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nome: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @Matches(/^[+\d()\s.-]{10,20}$/, { message: 'Telefone inválido' })
  phone?: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, { message: 'CPF inválido' })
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
}
