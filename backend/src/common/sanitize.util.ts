export const trimAndCollapse = (value: unknown) =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();

export const sanitizePlainText = (value: unknown) =>
  trimAndCollapse(value).replace(/[<>`{}[\]\\]/g, '');

export const sanitizeEmail = (value: unknown) =>
  String(value ?? '')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();

export const sanitizePhone = (value: unknown) =>
  String(value ?? '').replace(/[^+\d()\s.-]/g, '').trim();

export const sanitizeCpf = (value: unknown) =>
  String(value ?? '').replace(/[^\d.-]/g, '').trim();

export const sanitizeLocation = (value: unknown) =>
  trimAndCollapse(value).replace(/[^\p{L}\p{N}\s./,()-]/gu, '');

export const sanitizeCode = (value: unknown) =>
  String(value ?? '').toUpperCase().replace(/[^A-Z0-9._-]/g, '').trim();

export const sanitizeSlug = (value: unknown) =>
  String(value ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '').trim();

export const sanitizeDomain = (value: unknown) =>
  String(value ?? '').toLowerCase().replace(/[^a-z0-9.-]/g, '').trim();
