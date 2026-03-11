import { ConfigService } from '@nestjs/config';
import { CookieOptions, Request, Response } from 'express';

type AuthCookieSameSite = 'lax' | 'strict' | 'none';

const DEFAULT_AUTH_COOKIE_NAME = 'condo_tds_session';
const DEFAULT_AUTH_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function normalizeSameSite(value: string | undefined): AuthCookieSameSite {
  const normalized = String(value || 'lax').trim().toLowerCase();
  if (normalized === 'strict' || normalized === 'none') {
    return normalized;
  }
  return 'lax';
}

function resolveSecureFlag(configService: ConfigService, sameSite: AuthCookieSameSite): boolean {
  const rawValue = String(configService.get<string>('AUTH_COOKIE_SECURE') || '').trim().toLowerCase();
  if (rawValue === 'true') return true;
  if (rawValue === 'false') return sameSite === 'none';
  return (configService.get<string>('NODE_ENV') || 'development') === 'production' || sameSite === 'none';
}

export function getAuthCookieName(configService: ConfigService): string {
  return (configService.get<string>('AUTH_COOKIE_NAME') || DEFAULT_AUTH_COOKIE_NAME).trim() || DEFAULT_AUTH_COOKIE_NAME;
}

export function buildAuthCookieOptions(configService: ConfigService): CookieOptions {
  const sameSite = normalizeSameSite(configService.get<string>('AUTH_COOKIE_SAME_SITE'));
  const secure = resolveSecureFlag(configService, sameSite);
  const domain = (configService.get<string>('AUTH_COOKIE_DOMAIN') || '').trim() || undefined;
  const maxAgeRaw = Number(configService.get<string>('AUTH_COOKIE_MAX_AGE_MS'));
  const maxAge = Number.isFinite(maxAgeRaw) && maxAgeRaw > 0 ? maxAgeRaw : DEFAULT_AUTH_COOKIE_MAX_AGE_MS;

  return {
    httpOnly: true,
    sameSite,
    secure,
    domain,
    path: '/',
    maxAge,
  };
}

export function setAuthCookie(response: Response, token: string, configService: ConfigService) {
  response.cookie(getAuthCookieName(configService), token, buildAuthCookieOptions(configService));
}

export function clearAuthCookie(response: Response, configService: ConfigService) {
  const options = buildAuthCookieOptions(configService);
  response.clearCookie(getAuthCookieName(configService), {
    httpOnly: true,
    sameSite: options.sameSite,
    secure: options.secure,
    domain: options.domain,
    path: options.path,
  });
}

export function extractAuthTokenFromCookie(request: Request, configService: ConfigService): string | undefined {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return undefined;

  const cookieName = getAuthCookieName(configService);
  const cookies = cookieHeader.split(';');

  for (const entry of cookies) {
    const [rawName, ...rawValue] = entry.trim().split('=');
    if (rawName !== cookieName) continue;
    const value = rawValue.join('=').trim();
    if (!value) return undefined;

    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  return undefined;
}
