import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateOcorrenciaDto {
  @IsString()
  @IsNotEmpty({ message: 'O título é obrigatório' })
  titulo: string;

  @IsString()
  @IsNotEmpty({ message: 'A descrição é obrigatória' })
  descricao: string;

  @IsString()
  @IsOptional()
  local?: string;

  @IsString()
  @IsOptional()
  localizacao?: string;
}
