import { IsNotEmpty, IsString } from 'class-validator';

export class CreateTelefoneUtilDto {
  @IsString()
  @IsNotEmpty()
  categoria: string;

  @IsString()
  @IsNotEmpty()
  nome: string;

  @IsString()
  @IsNotEmpty()
  profissao: string;

  @IsString()
  @IsNotEmpty()
  contato: string;
}
