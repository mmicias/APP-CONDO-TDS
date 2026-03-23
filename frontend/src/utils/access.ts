export type AppRole = 'ADMIN' | 'MORADOR' | 'SINDICO_PROFISSIONAL' | 'SUPER_ADMIN' | 'ZELADOR';

const ALLOWED_ROLES: AppRole[] = ['ADMIN', 'MORADOR', 'SINDICO_PROFISSIONAL', 'SUPER_ADMIN', 'ZELADOR'];

export function normalizeRole(role: unknown): AppRole {
  const normalized = String(role || '').toUpperCase();
  return ALLOWED_ROLES.includes(normalized as AppRole)
    ? (normalized as AppRole)
    : 'MORADOR';
}

export function getHomeRouteForRole(role: unknown): string {
  const normalizedRole = normalizeRole(role);

  if (normalizedRole === 'SUPER_ADMIN') return '/plataforma/condominios';
  if (normalizedRole === 'SINDICO_PROFISSIONAL') return '/profissional/dashboard';
  if (normalizedRole === 'ADMIN') return '/admin/dashboard';
  if (normalizedRole === 'ZELADOR') return '/zelador/dashboard';
  return '/meu-condominio';
}

export function getLoginRouteForRole(role: unknown): string {
  const normalizedRole = normalizeRole(role);

  if (normalizedRole === 'MORADOR') return '/';
  if (normalizedRole === 'SUPER_ADMIN') return '/plataforma/login';
  if (normalizedRole === 'SINDICO_PROFISSIONAL') return '/administrativo/login';
  return '/operacional/login';
}

export function isAdminLikeRole(role: unknown): boolean {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === 'ADMIN' || normalizedRole === 'SINDICO_PROFISSIONAL';
}
