import api from './api';

export type StatusPiscina = 'LIVRE' | 'MANUTENCAO' | 'LIMPEZA';
export type StatusReservaEspacoLazer = 'AGENDADA' | 'CANCELADA';

export interface AreaComumLazerRecord {
  id: string;
  tenantId: string;
  slug: string;
  nome: string;
  descricao?: string | null;
  ativo: boolean;
  ordemExibicao: number;
  createdAt: string;
  updatedAt: string;
}

export interface PiscinaStatusRecord {
  id: string;
  tenantId: string;
  status: StatusPiscina;
  statusLabel: string;
  observacao?: string | null;
  updatedAt: string;
  updatedBy?: {
    id: string;
    nome: string;
    role: string;
  } | null;
}

export interface ReservaEspacoLazerRecord {
  id: string;
  tenantId: string;
  areaComumId: string;
  areaComumSlug: string;
  areaComumNome: string;
  titulo?: string | null;
  observacao?: string | null;
  inicioAt: string;
  fimAt: string;
  status: StatusReservaEspacoLazer;
  meuAgendamento: boolean;
  createdAt: string;
  updatedAt: string;
  morador?: {
    id: string;
    nome: string;
    apto: string;
    bloco: string;
  } | null;
}

export interface ListAreasComunsLazerParams {
  includeInactive?: boolean;
  tenantId?: string;
}

export interface ListReservasLazerParams {
  areaComumId?: string;
  year?: number;
  month?: number;
  ownOnly?: boolean;
  tenantId?: string;
}

export interface CreateReservaLazerInput {
  areaComumId: string;
  titulo?: string;
  observacao?: string;
  inicioAt: string;
  fimAt: string;
}

export interface CreateAreaComumLazerInput {
  nome: string;
  descricao?: string;
}

export interface UpdateAreaComumLazerInput {
  nome?: string;
  descricao?: string;
  ativo?: boolean;
}

export const LazerService = {
  obterStatusPiscina: (tenantId?: string) =>
    api.get<PiscinaStatusRecord>('/lazer/piscina/status', {
      params: tenantId ? { tenantId } : undefined,
    }),

  atualizarStatusPiscina: (status: StatusPiscina, observacao?: string, tenantId?: string) =>
    api.patch<PiscinaStatusRecord>(
      '/lazer/piscina/status',
      { status, observacao },
      { params: tenantId ? { tenantId } : undefined },
    ),

  listarAreasComuns: (params?: ListAreasComunsLazerParams) =>
    api.get<AreaComumLazerRecord[]>('/lazer/areas-comuns', { params }),

  criarAreaComum: (input: CreateAreaComumLazerInput, tenantId?: string) =>
    api.post<AreaComumLazerRecord>('/lazer/areas-comuns', input, {
      params: tenantId ? { tenantId } : undefined,
    }),

  atualizarAreaComum: (id: string, input: UpdateAreaComumLazerInput, tenantId?: string) =>
    api.patch<AreaComumLazerRecord>(`/lazer/areas-comuns/${id}`, input, {
      params: tenantId ? { tenantId } : undefined,
    }),

  listarReservas: (params: ListReservasLazerParams) =>
    api.get<ReservaEspacoLazerRecord[]>('/lazer/reservas', { params }),

  criarReserva: (input: CreateReservaLazerInput) =>
    api.post<ReservaEspacoLazerRecord>('/lazer/reservas', input),

  cancelarReserva: (id: string) => api.patch<ReservaEspacoLazerRecord>(`/lazer/reservas/${id}/cancelar`),
};
