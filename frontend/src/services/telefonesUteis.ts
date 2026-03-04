import api from './api';

export interface TelefoneUtil {
  id: string;
  categoria: string;
  nome: string;
  profissao: string;
  contato: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTelefoneUtilInput {
  categoria: string;
  nome: string;
  profissao: string;
  contato: string;
}

export interface UpdateTelefoneUtilInput {
  categoria?: string;
  nome?: string;
  profissao?: string;
  contato?: string;
}

export const TelefonesUteisService = {
  listar: () => api.get<TelefoneUtil[]>('/telefones-uteis'),
  criar: (data: CreateTelefoneUtilInput) => api.post<TelefoneUtil>('/telefones-uteis', data),
  atualizar: (id: string, data: UpdateTelefoneUtilInput) =>
    api.patch<TelefoneUtil>(`/telefones-uteis/${id}`, data),
  remover: (id: string) => api.delete(`/telefones-uteis/${id}`),
};
