import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateWhatsappGrupoSolicitacaoStatusDto {
  @IsString()
  @IsIn(['APROVADA', 'REJEITADA'])
  status: 'APROVADA' | 'REJEITADA';

  @IsOptional()
  @IsString()
  @MaxLength(600)
  observacaoAdmin?: string;
}
