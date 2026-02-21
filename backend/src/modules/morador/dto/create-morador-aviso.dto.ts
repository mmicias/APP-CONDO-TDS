import { StatusMoradorAviso, TipoMoradorAviso } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateMoradorAvisoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  titulo: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  descricao: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  detalhes?: string;

  @IsOptional()
  @IsEnum(TipoMoradorAviso)
  tipo?: TipoMoradorAviso;

  @IsOptional()
  @IsEnum(StatusMoradorAviso)
  status?: StatusMoradorAviso;
}
