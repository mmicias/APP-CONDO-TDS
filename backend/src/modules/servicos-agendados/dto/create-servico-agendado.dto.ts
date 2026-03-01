import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export const TIPOS_SERVICO_AGENDADO = [
  'MANUTENCAO',
  'LIMPEZA',
  'DETETIZACAO',
  'JARDINAGEM',
  'ABASTECIMENTO',
] as const;

export type TipoServicoAgendadoInput = (typeof TIPOS_SERVICO_AGENDADO)[number];

export class CreateServicoAgendadoDto {
  @IsString()
  @IsIn(TIPOS_SERVICO_AGENDADO)
  tipo: TipoServicoAgendadoInput;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  areas: string[];

  @IsDateString()
  agendadoPara: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  fornecedorNome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  descricao?: string;
}
