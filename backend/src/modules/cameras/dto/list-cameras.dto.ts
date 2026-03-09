import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { CAMERA_GRUPOS, CAMERA_STATUS } from '../camera.constants';

export class ListCamerasDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  q?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  @IsIn(CAMERA_GRUPOS)
  grupoAcesso?: (typeof CAMERA_GRUPOS)[number];

  @IsOptional()
  @IsString()
  @IsIn(CAMERA_STATUS)
  status?: (typeof CAMERA_STATUS)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  includeInactive?: boolean;

  @IsOptional()
  @IsString()
  @IsIn(['createdAt', 'updatedAt', 'nome', 'grupoAcesso', 'status'])
  sortBy?: 'createdAt' | 'updatedAt' | 'nome' | 'grupoAcesso' | 'status';

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
