import api from './api';

export type TipoMoradorAviso = 'OBRA' | 'VAZAMENTO' | 'INFORME' | 'OUTROS';
export type StatusMoradorAviso = 'INICIADO' | 'EM_ANDAMENTO' | 'CONCLUIDO';
export type TipoFotoAviso = 'ANTES' | 'DEPOIS';
export type TipoMoradorMural = 'ACHADOS_PERDIDOS' | 'DOACAO' | 'COMUNIDADE' | 'OUTROS';
export type StatusMoradorMural = 'ATIVO' | 'ENCERRADO';

export interface MoradorAvisoFoto {
  id: string;
  avisoId: string;
  tipo: TipoFotoAviso;
  url: string;
  createdAt: string;
}

export interface MoradorAviso {
  id: string;
  titulo: string;
  descricao: string;
  detalhes?: string;
  tipo: TipoMoradorAviso;
  status: StatusMoradorAviso;
  moradorId: string;
  morador: {
    id: string;
    nome: string;
    apto: string;
    bloco: string;
  };
  fotos: MoradorAvisoFoto[];
  createdAt: string;
  updatedAt: string;
}

export interface MoradorMuralPost {
  id: string;
  titulo: string;
  descricao: string;
  categoria: TipoMoradorMural;
  status: StatusMoradorMural;
  localReferencia?: string | null;
  contato?: string | null;
  imagemUrl?: string | null;
  moradorId: string;
  morador: {
    id: string;
    nome: string;
    apto: string;
    bloco: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ListMoradorAvisosParams {
  page?: number;
  limit?: number;
  status?: StatusMoradorAviso;
  tipo?: TipoMoradorAviso;
  q?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'status' | 'tipo' | 'titulo';
  sortOrder?: 'asc' | 'desc';
}

export interface ListMoradorAvisosResponse {
  items: MoradorAviso[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  };
}

export interface ListMoradorMuralPostsParams {
  page?: number;
  limit?: number;
  status?: StatusMoradorMural;
  categoria?: TipoMoradorMural;
  q?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'categoria' | 'titulo' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface ListMoradorMuralPostsResponse {
  items: MoradorMuralPost[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  };
}

export interface CreateMoradorAvisoInput {
  titulo: string;
  descricao: string;
  detalhes?: string;
  tipo: TipoMoradorAviso;
  status: StatusMoradorAviso;
  fotosAntes?: File[];
  fotosDepois?: File[];
}

export interface CreateMoradorMuralPostInput {
  titulo: string;
  descricao: string;
  categoria: TipoMoradorMural;
  localReferencia?: string;
  contato?: string;
  imagem?: File | null;
}

function toFormData(input: CreateMoradorAvisoInput) {
  const formData = new FormData();
  formData.append('titulo', input.titulo);
  formData.append('descricao', input.descricao);
  formData.append('tipo', input.tipo);
  formData.append('status', input.status);

  if (input.detalhes) {
    formData.append('detalhes', input.detalhes);
  }

  (input.fotosAntes || []).forEach((file) => formData.append('fotosAntes', file));
  (input.fotosDepois || []).forEach((file) => formData.append('fotosDepois', file));

  return formData;
}

function toMuralFormData(input: CreateMoradorMuralPostInput) {
  const formData = new FormData();
  formData.append('titulo', input.titulo);
  formData.append('descricao', input.descricao);
  formData.append('categoria', input.categoria);

  if (input.localReferencia) {
    formData.append('localReferencia', input.localReferencia);
  }

  if (input.contato) {
    formData.append('contato', input.contato);
  }

  if (input.imagem) {
    formData.append('imagem', input.imagem);
  }

  return formData;
}

export const MoradorService = {
  listar: (params: ListMoradorAvisosParams) =>
    api.get<ListMoradorAvisosResponse>('/morador/avisos', { params }),

  criar: (input: CreateMoradorAvisoInput) =>
    api.post<MoradorAviso>('/morador/avisos', toFormData(input), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  atualizar: (id: string, input: Partial<CreateMoradorAvisoInput>) => {
    const formData = new FormData();

    if (input.titulo) formData.append('titulo', input.titulo);
    if (input.descricao) formData.append('descricao', input.descricao);
    if (input.tipo) formData.append('tipo', input.tipo);
    if (input.status) formData.append('status', input.status);
    if (input.detalhes) formData.append('detalhes', input.detalhes);

    (input.fotosAntes || []).forEach((file) => formData.append('fotosAntes', file));
    (input.fotosDepois || []).forEach((file) => formData.append('fotosDepois', file));

    return api.patch<MoradorAviso>(`/morador/avisos/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  atualizarStatus: (id: string, status: StatusMoradorAviso) =>
    api.patch<MoradorAviso>(`/morador/avisos/${id}/status`, { status }),

  listarMural: (params: ListMoradorMuralPostsParams) =>
    api.get<ListMoradorMuralPostsResponse>('/morador/avisos/mural', { params }),

  criarMuralPost: (input: CreateMoradorMuralPostInput) =>
    api.post<MoradorMuralPost>('/morador/avisos/mural', toMuralFormData(input), {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  atualizarStatusMural: (id: string, status: StatusMoradorMural) =>
    api.patch<MoradorMuralPost>(`/morador/avisos/mural/${id}/status`, { status }),
};
