import api from './api';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

export type CondominioPublico = {
  id: string;
  slug: string;
  nome: string;
  dominio?: string | null;
};

export type CondominioAcessivel = CondominioPublico & {
  ativo?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export const SELECTED_TENANT_STORAGE_KEY = STORAGE_KEYS.selectedTenantId.current;

export async function listarCondominiosPublicos(): Promise<CondominioPublico[]> {
  const response = await api.get('/condominios/public');
  return Array.isArray(response.data) ? response.data : [];
}

export async function listarCondominiosAcessiveis(): Promise<CondominioAcessivel[]> {
  const response = await api.get('/condominios/accessible');
  return Array.isArray(response.data) ? response.data : [];
}

function normalizeHost(host: string): string {
  return (host || '').trim().toLowerCase().replace(/:\d+$/, '');
}

export function getCurrentHost(): string {
  if (typeof window === 'undefined') return '';
  return normalizeHost(window.location.host);
}

export function resolveTenantIdFromHost(condominios: CondominioPublico[], host = getCurrentHost()): string {
  const normalizedHost = normalizeHost(host);
  if (!normalizedHost) return '';

  const matchedByDomain = condominios.find((item) => normalizeHost(item.dominio || '') === normalizedHost);
  if (matchedByDomain) {
    return matchedByDomain.id;
  }

  const rootSuffix = '.techuser.com.br';
  if (normalizedHost.endsWith(rootSuffix)) {
    const subdomain = normalizedHost.slice(0, -rootSuffix.length);
    if (subdomain && subdomain !== 'app' && !subdomain.includes('.')) {
      const matchedBySlug = condominios.find((item) => (item.slug || '').trim().toLowerCase() === subdomain);
      if (matchedBySlug) {
        return matchedBySlug.id;
      }
    }
  }

  return '';
}

export function resolvePreferredTenantId(condominios: CondominioPublico[]): string {
  const fromHost = resolveTenantIdFromHost(condominios);
  if (fromHost) return fromHost;

  const storedTenantId = getSelectedTenantId();
  const matchedStored = condominios.find((item) => item.id === storedTenantId);
  if (matchedStored) return matchedStored.id;

  return condominios[0]?.id || '';
}

export function getSelectedTenantId(): string {
  return (readStorage(STORAGE_KEYS.selectedTenantId) || '').trim();
}

export function setSelectedTenantId(tenantId: string) {
  writeStorage(STORAGE_KEYS.selectedTenantId, tenantId.trim());
}
