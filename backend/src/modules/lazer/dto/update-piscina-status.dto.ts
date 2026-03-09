import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { StatusPiscina } from '@prisma/client';
import { sanitizePlainText } from '../../../common/sanitize.util';

export class UpdatePiscinaStatusDto {
  @IsEnum(StatusPiscina)
  status: StatusPiscina;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Transform(({ value }) => sanitizePlainText(value))
  observacao?: string;
}
