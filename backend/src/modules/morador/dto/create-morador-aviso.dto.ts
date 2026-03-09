import { Transform } from 'class-transformer';
import { StatusMoradorAviso, TipoMoradorAviso } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class CreateMoradorAvisoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(({ value }) => sanitizePlainText(value))
  titulo: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  @Transform(({ value }) => sanitizePlainText(value))
  descricao: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  @Transform(({ value }) => sanitizePlainText(value))
  detalhes?: string;

  @IsOptional()
  @IsEnum(TipoMoradorAviso)
  tipo?: TipoMoradorAviso;

  @IsOptional()
  @IsEnum(StatusMoradorAviso)
  status?: StatusMoradorAviso;
}
