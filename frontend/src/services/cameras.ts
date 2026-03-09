import api from './api';

export type CameraGrupoAcesso = 'PRINCIPAL' | 'SECUNDARIA';
export type CameraStatus = 'ATIVA' | 'INATIVA' | 'MANUTENCAO';
export type CameraIntegracaoTipo = 'INTELBRAS' | 'RTSP_CUSTOM';
export type CameraStreamProtocolo = 'HLS' | 'WEBRTC' | 'RTSP';

export interface CameraRecord {
  id: string;
  tenantId: string;
  cameraIdExterno?: string | null;
  nome: string;
  descricao?: string | null;
  grupoAcesso: CameraGrupoAcesso;
  status: CameraStatus;
  integracaoTipo: CameraIntegracaoTipo;
  streamProtocolo: CameraStreamProtocolo;
  dvrNome?: string | null;
  canalDvr?: number | null;
  localInstalacao?: string | null;
  possuiInfravermelho: boolean;
  exibirTimestamp: boolean;
  permiteMorador: boolean;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListCamerasParams {
  q?: string;
  tenantId?: string;
  grupoAcesso?: CameraGrupoAcesso;
  status?: CameraStatus;
  page?: number;
  limit?: number;
  includeInactive?: boolean;
  sortBy?: 'createdAt' | 'updatedAt' | 'nome' | 'grupoAcesso' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateCameraInput {
  cameraIdExterno?: string;
  nome: string;
  descricao?: string;
  grupoAcesso?: CameraGrupoAcesso;
  status?: CameraStatus;
  integracaoTipo?: CameraIntegracaoTipo;
  streamProtocolo?: CameraStreamProtocolo;
  dvrNome?: string;
  canalDvr?: number;
  localInstalacao?: string;
  rtspHost?: string;
  rtspPort?: number;
  rtspPath?: string;
  rtspUrl?: string;
  usuarioAcesso?: string;
  senhaAcesso?: string;
  possuiInfravermelho?: boolean;
  exibirTimestamp?: boolean;
  permiteMorador?: boolean;
  ativo?: boolean;
}

export interface IssueCameraStreamAccessInput {
  preferredProtocol?: CameraStreamProtocolo;
}

export interface CameraStreamAccessResponse {
  camera: CameraRecord;
  access: {
    gatewayConfigured: boolean;
    protocol: CameraStreamProtocolo;
    streamUrl: string | null;
    token: string;
    expiresInSec: number;
    exibirTimestamp: boolean;
    possuiInfravermelho: boolean;
    localDatacenter: boolean;
  };
}

export const CamerasService = {
  listar: async (params: ListCamerasParams = {}) => {
    const response = await api.get<CameraRecord[]>('/cameras', { params });
    return Array.isArray(response.data) ? response.data : [];
  },

  obter: async (id: string) => {
    const response = await api.get<CameraRecord>(`/cameras/${id}`);
    return response.data;
  },

  criar: async (payload: CreateCameraInput) => {
    const response = await api.post<CameraRecord>('/cameras', payload);
    return response.data;
  },

  atualizar: async (id: string, payload: Partial<CreateCameraInput>) => {
    const response = await api.patch<CameraRecord>(`/cameras/${id}`, payload);
    return response.data;
  },

  atualizarStatus: async (id: string, status: CameraStatus) => {
    const response = await api.patch<CameraRecord>(`/cameras/${id}/status`, { status });
    return response.data;
  },

  emitirAcessoStream: async (id: string, payload: IssueCameraStreamAccessInput = {}) => {
    const response = await api.post<CameraStreamAccessResponse>(`/cameras/${id}/stream-access`, payload);
    return response.data;
  },
};
