import api from './api';

export type CondominioPublico = {
  id: string;
  slug: string;
  nome: string;
  dominio?: string | null;
};

export const SELECTED_TENANT_STORAGE_KEY = '@CondoApp:selectedTenantId';

export async function listarCondominiosPublicos(): Promise<CondominioPublico[]> {
  const response = await api.get('/condominios/public');
  return Array.isArray(response.data) ? response.data : [];
}

export function getSelectedTenantId(): string {
  return (localStorage.getItem(SELECTED_TENANT_STORAGE_KEY) || '').trim();
}

export function setSelectedTenantId(tenantId: string) {
  localStorage.setItem(SELECTED_TENANT_STORAGE_KEY, tenantId.trim());
}
