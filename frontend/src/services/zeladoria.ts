import api from './api';

export type StatusTarefa = 'CRIADA' | 'RECEBIDA' | 'TRABALHANDO' | 'FINALIZADA' | 'AVALIADA';
export type StatusFluxoTarefa = 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDO';
export type TipoTarefa = 'GERAL' | 'ACOMPANHAMENTO_PRESTADOR';
export type NotaAvaliacao = 'EXCELENTE' | 'BOM';
export type ChecklistCategoria = 'ZELADORIA' | 'LIMPEZA';
export type PrioridadeTarefa = 'BAIXA' | 'MEDIA' | 'ALTA';

export interface ZeladoriaTarefa {
  id: string;
  titulo: string;
  descricao: string;
  local?: string;
  tipo: TipoTarefa;
  prioridade: PrioridadeTarefa;
  empresaNome?: string;
  responsavelNome?: string;
  servicoNome?: string;
  previstoInicioAt?: string;
  previstoFimAt?: string;
  anexosAntes: string[];
  anexosDepois: string[];
  status: StatusTarefa;
  funcionarioId?: string;
  observacaoFinal?: string;
  avaliacaoNota?: NotaAvaliacao;
  avaliacaoComentario?: string;
  avaliadoAt?: string;
  startedAt?: string;
  finishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListTarefasParams {
  page?: number;
  limit?: number;
  status?: StatusTarefa | StatusFluxoTarefa;
  funcionarioId?: string;
  q?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'titulo' | 'status' | 'prioridade' | 'startedAt' | 'finishedAt' | 'avaliadoAt';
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

export interface CreateTarefaInput {
  titulo: string;
  descricao: string;
  local?: string;
  tipo?: TipoTarefa;
  prioridade?: PrioridadeTarefa;
  status?: StatusFluxoTarefa;
  enviarPush?: boolean;
  empresaNome?: string;
  responsavelNome?: string;
  servicoNome?: string;
  servicoAgendadoAt?: string;
}

export interface IniciarTarefaInput {
  anexosAntes?: File[];
}

export interface FinalizarTarefaInput {
  observacaoFinal?: string;
  anexosDepois?: File[];
}

export interface ChecklistEvidenciasInput {
  anexosConclusao?: File[];
}

export interface ZeladoriaRotina {
  id: string;
  diaSemana: number;
  categoria: ChecklistCategoria | string;
  titulo: string;
  descricao?: string | null;
  ativa: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRotinaInput {
  diaSemana: number;
  categoria: ChecklistCategoria | string;
  titulo: string;
  descricao?: string;
  ativa?: boolean;
}

export interface AvaliarTarefaInput {
  nota: NotaAvaliacao;
  comentario?: string;
}

export interface ZeladoriaChecklistItem {
  id: string;
  rotinaId?: string | null;
  weekStartAt: string;
  diaSemana: number;
  categoria: ChecklistCategoria | string;
  titulo: string;
  descricao?: string | null;
  concluida: boolean;
  concluidaAt?: string | null;
  concluidaPorId?: string | null;
  concluidaPorNome?: string | null;
  anexosConclusao: string[];
  updatedAt: string;
}

export interface ZeladoriaChecklistSemanalResponse {
  weekStartAt: string;
  weekEndAt: string;
  items: ZeladoriaChecklistItem[];
  summary: {
    total: number;
    concluidas: number;
    pendentes: number;
    categorias: Array<{
      categoria: ChecklistCategoria | string;
      total: number;
      concluidas: number;
      pendentes: number;
    }>;
  };
}

export const ZeladoriaService = {
  listar: (params: ListTarefasParams) =>
    api.get<ListTarefasResponse>('/zeladoria/tarefas', { params }),

  criar: (data: CreateTarefaInput) => api.post<ZeladoriaTarefa>('/zeladoria/tarefas', data),

  atualizar: (
    id: string,
    data: {
      titulo?: string;
      descricao?: string;
      local?: string;
      prioridade?: PrioridadeTarefa;
      status?: StatusFluxoTarefa;
      enviarPush?: boolean;
    },
  ) => api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}`, data),

  receber: (id: string) => api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}/receber`),

  iniciar: (id: string, data?: IniciarTarefaInput) => {
    const hasFiles = (data?.anexosAntes || []).length > 0;
    if (!hasFiles) {
      return api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}/iniciar`);
    }

    const formData = new FormData();
    (data?.anexosAntes || []).forEach((file) => formData.append('anexosAntes', file));

    return api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}/iniciar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  finalizar: (id: string, data: FinalizarTarefaInput) => {
    const formData = new FormData();
    if (data.observacaoFinal?.trim()) {
      formData.append('observacaoFinal', data.observacaoFinal.trim());
    }
    (data.anexosDepois || []).forEach((file) => formData.append('anexosDepois', file));

    return api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}/finalizar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  avaliar: (id: string, data: AvaliarTarefaInput) => api.patch<ZeladoriaTarefa>(`/zeladoria/tarefas/${id}/avaliar`, data),

  listarChecklistSemanal: (weekStart?: string) =>
    api.get<ZeladoriaChecklistSemanalResponse>('/zeladoria/checklist/semana', {
      params: weekStart ? { weekStart } : undefined,
    }),

  listarRotinas: () => api.get<ZeladoriaRotina[]>('/zeladoria/rotinas'),

  criarRotina: (data: CreateRotinaInput) => api.post<ZeladoriaRotina>('/zeladoria/rotinas', data),

  atualizarRotina: (id: string, data: Partial<CreateRotinaInput>) => api.patch<ZeladoriaRotina>(`/zeladoria/rotinas/${id}`, data),

  alternarChecklistItem: (id: string) =>
    api.patch<ZeladoriaChecklistItem>(`/zeladoria/checklist/items/${id}/toggle`),

  atualizarChecklistEvidencias: (id: string, data: ChecklistEvidenciasInput) => {
    const formData = new FormData();
    (data.anexosConclusao || []).forEach((file) => formData.append('anexosConclusao', file));

    return api.patch<ZeladoriaChecklistItem>(`/zeladoria/checklist/items/${id}/evidencias`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
