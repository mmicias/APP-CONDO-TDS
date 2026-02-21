import { StatusMoradorAviso, TipoMoradorAviso } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateMoradorAvisoDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  titulo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descricao?: string;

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
