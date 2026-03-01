import { IsOptional, IsString, MaxLength } from 'class-validator';

export class FecharServicoAgendadoDto {
  @IsOptional()
  @IsString()
  @MaxLength(1200)
  observacaoFechamento?: string;
}
