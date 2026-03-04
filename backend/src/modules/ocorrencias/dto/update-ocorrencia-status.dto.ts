import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateOcorrenciaStatusDto {
  @IsString()
  @IsIn(['ABERTO', 'EM_ANDAMENTO', 'RESOLVIDO'])
  status: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  observacaoAtendimento?: string;
}
