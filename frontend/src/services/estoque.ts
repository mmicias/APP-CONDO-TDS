import api from './api';

export type TipoMovimentoEstoque = 'ENTRADA' | 'SAIDA' | 'AJUSTE';
export type PrioridadeSolicitacaoEstoque = 'BAIXA' | 'MEDIA' | 'ALTA';
export type StatusSolicitacaoEstoque = 'PENDENTE' | 'APROVADA' | 'REJEITADA' | 'CONCLUIDA';

export interface EstoqueItem {
  id: string;
  nome: string;
  descricao?: string | null;
  categoria?: string | null;
  unidade: string;
  saldoAtual: string;
  estoqueMinimo: string;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EstoqueMovimento {
  id: string;
  itemId: string;
  tipo: TipoMovimentoEstoque;
  quantidade: string;
  saldoAnterior: string;
  saldoPosterior: string;
  motivo?: string | null;
  origem?: string | null;
  origemRefId?: string | null;
  actorId: string;
  actorNome?: string | null;
  createdAt: string;
  item?: {
    id: string;
    nome: string;
    unidade: string;
  };
}

export interface EstoqueSolicitacao {
  id: string;
  itemId: string;
  quantidadeSolicitada: string;
  prioridade: PrioridadeSolicitacaoEstoque;
  justificativa?: string | null;
  status: StatusSolicitacaoEstoque;
  respostaAdmin?: string | null;
  solicitadoPorId: string;
  solicitadoPorNome?: string | null;
  respondidoPorId?: string | null;
  respondidoPorNome?: string | null;
  respondidoEm?: string | null;
  createdAt: string;
  updatedAt: string;
  item?: {
    id: string;
    nome: string;
    unidade: string;
    saldoAtual?: string;
    estoqueMinimo?: string;
  };
}

export interface ListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const EstoqueService = {
  listarItens: (params?: Record<string, any>) =>
    api.get<{ items: EstoqueItem[]; meta: ListMeta }>('/estoque/itens', { params }),

  listarBaixoEstoque: () => api.get<EstoqueItem[]>('/estoque/alertas/baixo-estoque'),

  criarItem: (payload: {
    nome: string;
    descricao?: string;
    categoria?: string;
    unidade?: string;
    saldoInicial: number;
    estoqueMinimo: number;
    ativo?: boolean;
  }) => api.post<EstoqueItem>('/estoque/itens', payload),

  atualizarItem: (id: string, payload: Record<string, any>) =>
    api.patch<EstoqueItem>(`/estoque/itens/${id}`, payload),

  listarMovimentos: (params?: Record<string, any>) =>
    api.get<{ items: EstoqueMovimento[]; meta: ListMeta }>('/estoque/movimentos', { params }),

  criarMovimento: (payload: {
    itemId: string;
    tipo: TipoMovimentoEstoque;
    quantidade?: number;
    saldoAjustado?: number;
    motivo?: string;
    origem?: string;
    origemRefId?: string;
  }) => api.post('/estoque/movimentos', payload),

  listarSolicitacoes: (params?: Record<string, any>) =>
    api.get<{ items: EstoqueSolicitacao[]; meta: ListMeta }>('/estoque/solicitacoes', { params }),

  criarSolicitacao: (payload: {
    itemId: string;
    quantidadeSolicitada: number;
    prioridade?: PrioridadeSolicitacaoEstoque;
    justificativa?: string;
  }) => api.post<EstoqueSolicitacao>('/estoque/solicitacoes', payload),

  atualizarSolicitacaoStatus: (
    id: string,
    payload: {
      acao: 'APROVAR' | 'REJEITAR' | 'CONCLUIR';
      respostaAdmin?: string;
      quantidadeAtendida?: number;
      motivoMovimento?: string;
    },
  ) => api.patch(`/estoque/solicitacoes/${id}/status`, payload),
};
