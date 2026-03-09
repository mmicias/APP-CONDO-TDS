import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, Matches } from 'class-validator';
import { sanitizeLocation, sanitizePlainText } from '../../../common/sanitize.util';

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
  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120, { message: 'O título pode ter no máximo 120 caracteres' })
  @Matches(/^[\p{L}\p{N}\s.,;:!?()'"%@#&+_/-]+$/u, {
    message: 'O título contém caracteres não permitidos',
  })
  titulo: string;

  @Transform(({ value }) => sanitizePlainText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(1500, { message: 'A descrição pode ter no máximo 1500 caracteres' })
  descricao: string;

  @Transform(({ value }) => sanitizeLocation(value))
  @IsString()
  @IsOptional()
  @MaxLength(120, { message: 'O local pode ter no máximo 120 caracteres' })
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

  @Transform(({ value }) => sanitizePlainText(value))
  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'O nome da empresa pode ter no máximo 120 caracteres' })
  empresaNome?: string;

  @Transform(({ value }) => sanitizePlainText(value))
  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'O nome do responsável pode ter no máximo 120 caracteres' })
  responsavelNome?: string;

  @Transform(({ value }) => sanitizePlainText(value))
  @IsOptional()
  @IsString()
  @MaxLength(120, { message: 'O nome do serviço pode ter no máximo 120 caracteres' })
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
