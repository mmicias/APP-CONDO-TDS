import api from './api';

export type TipoServicoAgendado =
  | 'MANUTENCAO'
  | 'LIMPEZA'
  | 'DETETIZACAO'
  | 'JARDINAGEM'
  | 'ABASTECIMENTO';
export type StatusServicoAgendado = 'AGENDADO' | 'FECHADO';

export interface ServicoAgendado {
  id: string;
  tipo: TipoServicoAgendado;
  tipoLabel: string;
  descricao?: string | null;
  areas: string[];
  fornecedorNome?: string | null;
  agendadoPara: string;
  status: StatusServicoAgendado;
  fechadoEm?: string | null;
  observacaoFechamento?: string | null;
  comunicadoId: string;
  criadoPorId: string;
  fechadoPorId?: string | null;
  createdAt: string;
  updatedAt: string;
  comunicado?: {
    id: string;
    titulo: string;
    status: 'ATIVO' | 'FECHADO';
    createdAt: string;
    closedAt?: string | null;
    removeAfterAt?: string | null;
  } | null;
}

export interface ListServicosAgendadosParams {
  status?: StatusServicoAgendado;
  tipo?: TipoServicoAgendado;
  q?: string;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'agendadoPara' | 'status' | 'tipo';
  sortOrder?: 'asc' | 'desc';
}

export interface ListServicosAgendadosResponse {
  items: ServicoAgendado[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  };
}

export interface CreateServicoAgendadoInput {
  tipo: TipoServicoAgendado;
  areas: string[];
  agendadoPara: string;
  fornecedorNome?: string;
  descricao?: string;
}

export interface FecharServicoAgendadoInput {
  observacaoFechamento?: string;
}

export const ServicosAgendadosService = {
  listar: (params: ListServicosAgendadosParams) =>
    api.get<ListServicosAgendadosResponse>('/servicos-agendados', { params }),

  criar: (data: CreateServicoAgendadoInput) =>
    api.post('/servicos-agendados', data),

  fechar: (id: string, data: FecharServicoAgendadoInput) =>
    api.patch(`/servicos-agendados/${id}/fechar`, data),
};
