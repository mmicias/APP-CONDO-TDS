import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { sanitizeSlug } from '../../../common/sanitize.util';

export class ListAreasComunsLazerDto {
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  includeInactive?: boolean;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeSlug(value))
  tenantId?: string;
}
