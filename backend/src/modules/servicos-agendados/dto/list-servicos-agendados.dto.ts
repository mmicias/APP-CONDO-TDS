import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

const STATUS_SERVICO_AGENDADO = ['AGENDADO', 'FECHADO'] as const;
const SORT_FIELDS = ['createdAt', 'updatedAt', 'agendadoPara', 'status', 'tipo'] as const;

export class ListServicosAgendadosDto {
  @IsOptional()
  @IsString()
  @IsIn(STATUS_SERVICO_AGENDADO)
  status?: (typeof STATUS_SERVICO_AGENDADO)[number];

  @IsOptional()
  @IsString()
  @IsIn(['MANUTENCAO', 'LIMPEZA', 'DETETIZACAO', 'JARDINAGEM', 'ABASTECIMENTO'])
  tipo?: 'MANUTENCAO' | 'LIMPEZA' | 'DETETIZACAO' | 'JARDINAGEM' | 'ABASTECIMENTO';

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  q?: string;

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
  @IsString()
  @IsIn(SORT_FIELDS)
  sortBy?: (typeof SORT_FIELDS)[number];

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
