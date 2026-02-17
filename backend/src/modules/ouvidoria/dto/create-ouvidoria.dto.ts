import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export class CreateOuvidoriaDto {
  @IsString()
  @IsNotEmpty({ message: 'O assunto é obrigatório' })
  assunto: string;

  @IsString()
  @IsNotEmpty({ message: 'A mensagem não pode estar vazia' })
  mensagem: string;

  @IsString()
  @IsNotEmpty()
  tipo: string; // Ex: 'SUGESTAO' ou 'RECLAMACAO'
}