import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  nome: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  cpf: string;

  @IsString()
  @IsNotEmpty()
  apto: string;

  @IsString()
  @IsNotEmpty()
  bloco: string;

  @IsString()
  @MinLength(6)
  password: string;
}
