import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const TIPOS_TAREFA = ['GERAL', 'ACOMPANHAMENTO_PRESTADOR'] as const;
export type TipoTarefa = (typeof TIPOS_TAREFA)[number];

export class CreateTarefaDto {
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @IsString()
  @IsNotEmpty()
  descricao: string;

  @IsString()
  @IsOptional()
  local?: string;

  @IsOptional()
  @IsString()
  @IsIn(TIPOS_TAREFA)
  tipo?: TipoTarefa;

  @IsOptional()
  @IsString()
  empresaNome?: string;

  @IsOptional()
  @IsString()
  responsavelNome?: string;

  @IsOptional()
  @IsString()
  servicoNome?: string;

  @IsOptional()
  @IsDateString()
  previstoInicioAt?: string;

  @IsOptional()
  @IsDateString()
  servicoAgendadoAt?: string;

  @IsOptional()
  @IsDateString()
  previstoFimAt?: string;
}
