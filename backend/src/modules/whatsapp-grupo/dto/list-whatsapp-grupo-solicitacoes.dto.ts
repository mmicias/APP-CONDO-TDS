import { IsIn, IsOptional, IsString } from 'class-validator';

const STATUS_WHATSAPP_SOLICITACAO = ['PENDENTE', 'APROVADA', 'REJEITADA'] as const;

export class ListWhatsappGrupoSolicitacoesDto {
  @IsOptional()
  @IsString()
  @IsIn(STATUS_WHATSAPP_SOLICITACAO)
  status?: (typeof STATUS_WHATSAPP_SOLICITACAO)[number];
}
