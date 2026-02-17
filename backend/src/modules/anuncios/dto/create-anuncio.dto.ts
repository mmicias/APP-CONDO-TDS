import { IsString, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class CreateAnuncioDto {
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @IsString()
  @IsNotEmpty()
  descricao: string;
  
  @IsString()
  @IsOptional()
  whatsapp?: string;

  @IsString()
  @IsOptional()
  categoria?: string;
}

 