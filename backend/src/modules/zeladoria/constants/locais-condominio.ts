import { sanitizeSlug } from '../../../common/sanitize.util';

export const LOCAIS_CONDOMINIO = [
  'Salão de festas',
  'Churrasqueira',
  'Piscina',
  'Playground',
  'Academia',
  'Quadra esportiva',
  'Estacionamento',
  'Portaria social',
  'Portaria de veículos',
  'Casa de bombas',
  'Reservatório superior',
  'Central de gás',
  'Lixeira central',
  'Jardim interno',
  'Bloco A',
  'Bloco B',
  'Bloco C',
  'Bloco D',
  'Bloco E',
  'Bloco F',
  'Bloco G',
] as const;

export const LOCAIS_CONDOMINIO_SET = new Set<string>(LOCAIS_CONDOMINIO);

export function mergeCondominioLocations(...groups: Array<readonly string[] | string[]>) {
  const seen = new Set<string>();
  const merged: string[] = [];

  groups.flat().forEach((value) => {
    const label = String(value || '').trim();
    if (!label) return;

    const key = sanitizeSlug(label);
    if (!key || seen.has(key)) return;

    seen.add(key);
    merged.push(label);
  });

  return merged;
}

export function isKnownCondominioLocation(value: string, knownLocations: readonly string[]) {
  const normalizedValue = sanitizeSlug(String(value || ''));
  if (!normalizedValue) return false;

  return knownLocations.some((location) => sanitizeSlug(location) === normalizedValue);
}
