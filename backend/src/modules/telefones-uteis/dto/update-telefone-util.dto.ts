import { IsOptional, IsString } from 'class-validator';

export class UpdateTelefoneUtilDto {
  @IsString()
  @IsOptional()
  categoria?: string;

  @IsString()
  @IsOptional()
  nome?: string;

  @IsString()
  @IsOptional()
  profissao?: string;

  @IsString()
  @IsOptional()
  contato?: string;
}
