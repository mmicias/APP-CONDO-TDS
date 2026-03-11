import type { TelefoneUtil } from '../services/telefonesUteis';

export type PortalPhoneItem = {
  id: string;
  label: string;
  value: string;
  subtitle?: string;
};

export type PortalLinkItem = {
  id: string;
  label: string;
  url: string;
  subtitle?: string;
};

export type PortalConfig = {
  whatsappChannels: PortalPhoneItem[];
  reportPhones: PortalPhoneItem[];
  emergencyPhones: PortalPhoneItem[];
  usefulLinks: PortalLinkItem[];
  billingLink: PortalLinkItem | null;
};

type PortalCategory =
  | 'WHATSAPP'
  | 'REPORT_PHONE'
  | 'EMERGENCY_PHONE'
  | 'USEFUL_LINK'
  | 'BILLING_LINK'
  | 'OTHER';

const CATEGORY_ALIASES: Record<PortalCategory, string[]> = {
  WHATSAPP: ['WHATSAPP', 'CANAL_WHATSAPP', 'CONTATO_WHATSAPP'],
  REPORT_PHONE: ['DISQUE_DENUNCIA', 'DISK_DENUNCIA', 'DENUNCIA', 'UTILIDADE_PUBLICA'],
  EMERGENCY_PHONE: ['EMERGENCIA', 'EMERGENCIAS'],
  USEFUL_LINK: ['LINK_UTIL', 'LINKS_UTEIS', 'LINK_UTIL_PUBLICO', 'LINK'],
  BILLING_LINK: ['BOLETO', 'SEGUNDA_VIA_BOLETO', '2_VIA_BOLETO'],
  OTHER: [],
};

function normalizeCategory(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_');
}

function resolveCategory(value: string): PortalCategory {
  const normalized = normalizeCategory(value);
  const entry = Object.entries(CATEGORY_ALIASES).find(([, aliases]) => aliases.includes(normalized));
  return (entry?.[0] as PortalCategory | undefined) || 'OTHER';
}

function readEnvJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw?.trim()) return fallback;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

function mapPhoneItem(item: TelefoneUtil): PortalPhoneItem | null {
  const value = item.contato.trim();
  if (!value) return null;

  return {
    id: item.id,
    label: item.nome.trim(),
    value,
    subtitle: item.profissao.trim() || undefined,
  };
}

function mapLinkItem(item: TelefoneUtil): PortalLinkItem | null {
  const url = item.contato.trim();
  if (!url || !isHttpUrl(url)) return null;

  return {
    id: item.id,
    label: item.nome.trim(),
    url,
    subtitle: item.profissao.trim() || undefined,
  };
}

function dedupeByLabel<T extends { label: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.label.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getPortalConfigFallback(): PortalConfig {
  const env = import.meta.env as Record<string, string | undefined>;

  return {
    whatsappChannels: readEnvJson<PortalPhoneItem[]>(env.VITE_PORTAL_WHATSAPP_CHANNELS_JSON, []),
    reportPhones: readEnvJson<PortalPhoneItem[]>(env.VITE_PORTAL_REPORT_PHONES_JSON, []),
    emergencyPhones: readEnvJson<PortalPhoneItem[]>(env.VITE_PORTAL_EMERGENCY_PHONES_JSON, []),
    usefulLinks: readEnvJson<PortalLinkItem[]>(env.VITE_PORTAL_USEFUL_LINKS_JSON, []),
    billingLink: readEnvJson<PortalLinkItem | null>(env.VITE_PORTAL_BILLING_LINK_JSON, null),
  };
}

export function buildPortalConfig(items: TelefoneUtil[]): PortalConfig {
  const fallback = getPortalConfigFallback();

  const whatsappChannels = dedupeByLabel(
    items
      .filter((item) => resolveCategory(item.categoria) === 'WHATSAPP')
      .map(mapPhoneItem)
      .filter((item): item is PortalPhoneItem => Boolean(item)),
  );

  const reportPhones = dedupeByLabel(
    items
      .filter((item) => resolveCategory(item.categoria) === 'REPORT_PHONE')
      .map(mapPhoneItem)
      .filter((item): item is PortalPhoneItem => Boolean(item)),
  );

  const emergencyPhones = dedupeByLabel(
    items
      .filter((item) => resolveCategory(item.categoria) === 'EMERGENCY_PHONE')
      .map(mapPhoneItem)
      .filter((item): item is PortalPhoneItem => Boolean(item)),
  );

  const usefulLinks = dedupeByLabel(
    items
      .filter((item) => resolveCategory(item.categoria) === 'USEFUL_LINK')
      .map(mapLinkItem)
      .filter((item): item is PortalLinkItem => Boolean(item)),
  );

  const billingLink =
    items
      .filter((item) => resolveCategory(item.categoria) === 'BILLING_LINK')
      .map(mapLinkItem)
      .find((item): item is PortalLinkItem => Boolean(item)) || fallback.billingLink;

  return {
    whatsappChannels: whatsappChannels.length ? whatsappChannels : fallback.whatsappChannels,
    reportPhones: reportPhones.length ? reportPhones : fallback.reportPhones,
    emergencyPhones: emergencyPhones.length ? emergencyPhones : fallback.emergencyPhones,
    usefulLinks: usefulLinks.length ? usefulLinks : fallback.usefulLinks,
    billingLink,
  };
}
