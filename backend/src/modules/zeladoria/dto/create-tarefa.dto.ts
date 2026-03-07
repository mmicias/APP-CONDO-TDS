import { IsBoolean, IsDateString, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const TIPOS_TAREFA = ['GERAL', 'ACOMPANHAMENTO_PRESTADOR'] as const;
export type TipoTarefa = (typeof TIPOS_TAREFA)[number];
export const PRIORIDADES_TAREFA = ['BAIXA', 'MEDIA', 'ALTA'] as const;
export type PrioridadeTarefa = (typeof PRIORIDADES_TAREFA)[number];
export const STATUS_FLUXO_TAREFA = ['ABERTA', 'EM_ANDAMENTO', 'CONCLUIDO'] as const;
export type StatusFluxoTarefa = (typeof STATUS_FLUXO_TAREFA)[number];
export const STATUS_TAREFA_LEGADO = ['CRIADA', 'RECEBIDA', 'TRABALHANDO', 'FINALIZADA', 'AVALIADA'] as const;
export type StatusTarefaLegado = (typeof STATUS_TAREFA_LEGADO)[number];
export const STATUS_TAREFA_INPUT = [...STATUS_FLUXO_TAREFA, ...STATUS_TAREFA_LEGADO] as const;
export type StatusTarefaInput = (typeof STATUS_TAREFA_INPUT)[number];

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
  @IsIn(PRIORIDADES_TAREFA)
  prioridade?: PrioridadeTarefa;

  @IsOptional()
  @IsString()
  @IsIn(STATUS_TAREFA_INPUT)
  status?: StatusTarefaInput;

  @IsOptional()
  @IsBoolean()
  enviarPush?: boolean;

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
