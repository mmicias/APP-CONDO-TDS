export const FIELD_LIMITS = {
  nome: 120,
  email: 120,
  telefone: 20,
  cpfMasked: 14,
  apto: 20,
  bloco: 20,
  matricula: 40,
  empresa: 120,
  titulo: 120,
  assunto: 120,
  local: 120,
  descricaoCurta: 300,
  descricaoMedia: 1000,
  descricaoLonga: 2000,
  senha: 128,
  codigoOtp: 6,
  condominioNome: 120,
  slug: 80,
  dominio: 160,
} as const;

export const ALLOWED_MESSAGES = {
  nome: 'Use apenas letras, números, espaços e os caracteres . , \' - ( ).',
  email: 'Use um e-mail válido sem espaços.',
  telefone: 'Use apenas números, espaços e os caracteres + ( ) - .',
  cpf: 'Use apenas números e a máscara opcional do CPF.',
  apto: 'Use apenas letras, números, espaços e os caracteres / - .',
  bloco: 'Use apenas letras, números, espaços e os caracteres / - .',
  matricula: 'Use 3 a 40 caracteres: letras, números, ponto, hífen ou underscore.',
  assunto: 'Use letras, números, espaços e pontuação básica.',
  texto: 'Use letras, números, espaços e pontuação básica. Caracteres especiais perigosos não são permitidos.',
  dominio: 'Use um domínio válido com letras minúsculas, números, pontos e hífens.',
  slug: 'Use letras minúsculas, números e hífen.',
} as const;

const collapseWhitespace = (value: string) => value.replace(/\s+/g, ' ').trimStart();

export const sanitizeName = (value: string) =>
  collapseWhitespace(value).replace(/[^\p{L}\p{N}\s.,'()/-]/gu, '');

export const sanitizeText = (value: string) =>
  collapseWhitespace(value).replace(/[<>`{}[\]\\]/g, '');

export const sanitizeEmail = (value: string) => value.replace(/\s+/g, '').toLowerCase();

export const sanitizePhone = (value: string) => value.replace(/[^+\d()\s.-]/g, '');

export const sanitizeCpf = (value: string) => value.replace(/[^\d.-]/g, '');

export const sanitizeLocation = (value: string) =>
  collapseWhitespace(value).replace(/[^\p{L}\p{N}\s./,()-]/gu, '');

export const sanitizeApartment = sanitizeLocation;
export const sanitizeBlock = sanitizeLocation;

export const sanitizeMatricula = (value: string) => value.toUpperCase().replace(/[^A-Z0-9._-]/g, '');

export const sanitizeSlug = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, '');

export const sanitizeDomain = (value: string) => value.toLowerCase().replace(/[^a-z0-9.-]/g, '');

export const limitValue = (value: string, maxLength: number) => value.slice(0, maxLength);

export function getSanitizationMessage(
  rawValue: string,
  sanitizedValue: string,
  allowedMessage: string,
  maxLength: number,
): string {
  if (rawValue.length > maxLength) {
    return `Máximo de ${maxLength} caracteres.`;
  }
  if (rawValue !== sanitizedValue) {
    return allowedMessage;
  }
  return '';
}

export function normalizeForInput(
  rawValue: string,
  sanitizer: (value: string) => string,
  maxLength: number,
) {
  return limitValue(sanitizer(rawValue), maxLength);
}
