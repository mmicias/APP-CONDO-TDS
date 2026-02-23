import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateTarefaDto {
  @IsOptional()
  @IsString()
  titulo?: string;

  @IsOptional()
  @IsString()
  descricao?: string;

  @IsOptional()
  @IsString()
  local?: string;

  @IsOptional()
  @IsString()
  @IsIn(['PENDENTE', 'EM_ANDAMENTO', 'FINALIZADA'])
  status?: 'PENDENTE' | 'EM_ANDAMENTO' | 'FINALIZADA';
}
