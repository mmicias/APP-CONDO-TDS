import api from './api';

export type StatusPiscina = 'LIVRE' | 'MANUTENCAO' | 'LIMPEZA';
export type TipoEspacoLazer = 'CHURRASQUEIRA' | 'SALAO_FESTAS';
export type StatusReservaEspacoLazer = 'AGENDADA' | 'CANCELADA';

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
  tipoEspaco: TipoEspacoLazer;
  tipoEspacoLabel: string;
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

export interface ListReservasLazerParams {
  tipoEspaco?: TipoEspacoLazer;
  year?: number;
  month?: number;
  ownOnly?: boolean;
  tenantId?: string;
}

export interface CreateReservaLazerInput {
  tipoEspaco: TipoEspacoLazer;
  titulo?: string;
  observacao?: string;
  inicioAt: string;
  fimAt: string;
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

  listarReservas: (params: ListReservasLazerParams) =>
    api.get<ReservaEspacoLazerRecord[]>('/lazer/reservas', { params }),

  criarReserva: (input: CreateReservaLazerInput) =>
    api.post<ReservaEspacoLazerRecord>('/lazer/reservas', input),

  cancelarReserva: (id: string) => api.patch<ReservaEspacoLazerRecord>(`/lazer/reservas/${id}/cancelar`),
};
