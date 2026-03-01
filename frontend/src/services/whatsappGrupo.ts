import api from './api';

export type StatusWhatsappGrupoSolicitacao = 'PENDENTE' | 'APROVADA' | 'REJEITADA';

export interface WhatsappGrupoSolicitacao {
  id: string;
  tenantId: string;
  moradorId: string;
  telefoneContato: string;
  observacaoMorador?: string | null;
  status: StatusWhatsappGrupoSolicitacao;
  observacaoAdmin?: string | null;
  respondidoPorId?: string | null;
  respondidoEm?: string | null;
  createdAt: string;
  updatedAt: string;
  morador?: {
    id: string;
    nome: string;
    bloco: string;
    apto: string;
    email: string;
  };
}

export interface CreateWhatsappGrupoSolicitacaoInput {
  telefoneContato: string;
  observacaoMorador?: string;
}

export interface UpdateWhatsappGrupoSolicitacaoStatusInput {
  status: 'APROVADA' | 'REJEITADA';
  observacaoAdmin?: string;
}

export const WhatsappGrupoService = {
  criarSolicitacao: (input: CreateWhatsappGrupoSolicitacaoInput) =>
    api.post<WhatsappGrupoSolicitacao>('/whatsapp-grupo/solicitacoes', input),

  listarSolicitacoes: (params?: { status?: StatusWhatsappGrupoSolicitacao }) =>
    api.get<WhatsappGrupoSolicitacao[]>('/whatsapp-grupo/solicitacoes', { params }),

  listarMinhasSolicitacoes: () =>
    api.get<WhatsappGrupoSolicitacao[]>('/whatsapp-grupo/minhas-solicitacoes'),

  atualizarStatus: (id: string, input: UpdateWhatsappGrupoSolicitacaoStatusInput) =>
    api.patch<WhatsappGrupoSolicitacao>(`/whatsapp-grupo/solicitacoes/${id}/status`, input),
};
