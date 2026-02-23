import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTransparenciaDto {
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @IsString()
  @IsNotEmpty()
  categoria: string;

  @IsString()
  @IsOptional()
  descricao?: string;

  @IsString()
  @IsOptional()
  referencia?: string;
}
