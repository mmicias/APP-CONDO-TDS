export type AppRole = 'ADMIN' | 'MORADOR' | 'SUPER_ADMIN' | 'ZELADOR';

const ALLOWED_ROLES: AppRole[] = ['ADMIN', 'MORADOR', 'SUPER_ADMIN', 'ZELADOR'];

export function normalizeRole(role: unknown): AppRole {
  const normalized = String(role || '').toUpperCase();
  return ALLOWED_ROLES.includes(normalized as AppRole)
    ? (normalized as AppRole)
    : 'MORADOR';
}

export function getHomeRouteForRole(role: unknown): string {
  const normalizedRole = normalizeRole(role);

  if (normalizedRole === 'SUPER_ADMIN') return '/plataforma/condominios';
  if (normalizedRole === 'ADMIN') return '/admin/dashboard';
  if (normalizedRole === 'ZELADOR') return '/zelador/dashboard';
  return '/dashboard';
}
