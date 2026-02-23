import api from './api';

export type StatusTarefa = 'PENDENTE' | 'EM_ANDAMENTO' | 'FINALIZADA';

export interface ZeladoriaTarefa {
  id: string;
  titulo: string;
  descricao: string;
  local?: string;
  status: StatusTarefa;
  funcionarioId?: string;
  observacaoFinal?: string;
  startedAt?: string;
  finishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListTarefasParams {
  page?: number;
  limit?: number;
  status?: StatusTarefa;
  funcionarioId?: string;
  q?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'titulo' | 'status' | 'startedAt' | 'finishedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ListTarefasResponse {
  items: ZeladoriaTarefa[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  };
}

export const ZeladoriaService = {
  listar: (params: ListTarefasParams) =>
    api.get<ListTarefasResponse>('/zeladoria/tarefas', { params }),

  criar: (data: { titulo: string; descricao: string; local?: string }) =>
    api.post<ZeladoriaTarefa>('/zeladoria/tarefas', data),

  atualizar: (
    id: string,
    data: {
      titulo?: string;
      descricao?: string;
      local?: string;
      status?: StatusTarefa;
    },
  ) => api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}`, data),

  iniciar: (id: string, funcionarioId: string) =>
    api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}/iniciar`, { funcionarioId }),

  finalizar: (id: string, observacaoFinal: string) =>
    api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}/finalizar`, { observacaoFinal }),
};
