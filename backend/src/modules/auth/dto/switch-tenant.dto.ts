import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';
import { sanitizeSlug } from '../../../common/sanitize.util';

export class SwitchTenantDto {
  @IsString()
  @IsNotEmpty({ message: 'O tenantId é obrigatório' })
  @Transform(({ value }) => sanitizeSlug(value))
  tenantId!: string;
}
