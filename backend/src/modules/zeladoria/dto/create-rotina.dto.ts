import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, Max } from 'class-validator';

export class CreateRotinaDto {
  @IsInt()
  @Min(1)
  @Max(7)
  diaSemana!: number;

  @IsString()
  @MaxLength(60)
  categoria!: string;

  @IsString()
  @MaxLength(120)
  titulo!: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  descricao?: string;

  @IsOptional()
  @IsBoolean()
  ativa?: boolean;
}
