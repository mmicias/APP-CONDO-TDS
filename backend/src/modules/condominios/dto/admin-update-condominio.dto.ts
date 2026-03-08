import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class AdminUpdateCondominioDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug inválido. Use apenas letras minúsculas, números e hífen.',
  })
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  @Matches(/^(|[a-z0-9.-]+\.[a-z]{2,})$/, {
    message: 'Domínio inválido.',
  })
  dominio?: string;

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
