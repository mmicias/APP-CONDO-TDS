import { IsArray, IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateProfissionalDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nome!: string;

  @IsEmail({}, { message: 'E-mail inválido' })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'CPF é obrigatório' })
  cpf!: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
  @MaxLength(128)
  password!: string;

  @IsArray()
  @IsString({ each: true })
  tenantIds!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  cargo?: string;
}
