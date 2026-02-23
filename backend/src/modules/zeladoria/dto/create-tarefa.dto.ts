import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTarefaDto {
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @IsString()
  @IsNotEmpty()
  descricao: string;

  @IsString()
  @IsOptional()
  local?: string;
}
