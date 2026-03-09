import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { TipoEspacoLazer } from '@prisma/client';
import { sanitizeSlug } from '../../../common/sanitize.util';

export class ListReservasLazerDto {
  @IsOptional()
  @IsEnum(TipoEspacoLazer)
  tipoEspaco?: TipoEspacoLazer;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  ownOnly?: boolean;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeSlug(value))
  tenantId?: string;
}
