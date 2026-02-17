import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateComunicadoDto {
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @IsString()
  @IsNotEmpty()
  conteudo: string;

  @IsString()
  @IsOptional()
  tipo: string;
}