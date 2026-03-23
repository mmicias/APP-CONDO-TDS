import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { AppRole, getLoginRouteForRole, normalizeRole } from '../utils/access';
import { FEATURE_MORADOR_MODULE } from '../utils/features';
import { getSelectedTenantId, setSelectedTenantId } from '../services/condominios';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

export type OtpChannel = 'SMS' | 'WHATSAPP';

interface User {
  id: string;
  nome: string;
  role: AppRole;
  tenantId?: string;
  apto?: string;
  bloco?: string;
}

interface OtpRequestResult {
  challengeId: string;
  expiresInSec: number;
  retryAfterSec: number;
}

interface AuthContextData {
  signed: boolean;
  user: User | null;
  login(identifier: string, password: string, portal?: AppRole, tenantId?: string): Promise<User>;
  switchTenant(tenantId: string): Promise<User>;
  requestLoginOtp(phone: string, channel?: OtpChannel, portal?: 'MORADOR', tenantId?: string): Promise<OtpRequestResult>;
  verifyLoginOtp(challengeId: string, code: string, portal?: 'MORADOR'): Promise<User>;
  logout(): void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

function isPublicEntryPath(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '' ||
    pathname === '/login' ||
    pathname === '/login/' ||
    pathname === '/operacional/login' ||
    pathname === '/operacional/login/' ||
    pathname === '/administrativo/login' ||
    pathname === '/administrativo/login/' ||
    pathname === '/plataforma/login' ||
    pathname === '/plataforma/login/' ||
    pathname === '/morador/login' ||
    pathname === '/morador/login/' ||
    pathname === '/register' ||
    pathname === '/register/' ||
    pathname === '/recuperar-senha' ||
    pathname === '/recuperar-senha/' ||
    pathname === '/reset-password' ||
    pathname === '/reset-password/'
  );
}

function normalizeUser(userData: any): User {
  return {
    ...userData,
    role: normalizeRole(userData?.role),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrapSession = async () => {
      const storagedUser = readStorage(STORAGE_KEYS.user);
      const storagedToken = readStorage(STORAGE_KEYS.token);
      const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
      const shouldUnblockPublicRoute = !storagedUser && !storagedToken && isPublicEntryPath(currentPath);
      let timeoutId: number | null = null;

      if (shouldUnblockPublicRoute) {
        setLoading(false);
        return;
      }

      try {
        if (storagedUser) {
          const parsedUser = JSON.parse(storagedUser);
          const normalizedStoredUser = normalizeUser(parsedUser);

          if (!FEATURE_MORADOR_MODULE && normalizedStoredUser.role === 'MORADOR') {
            removeStorage(STORAGE_KEYS.token);
            removeStorage(STORAGE_KEYS.user);
            setLoading(false);
            return;
          }
        }

        const controller = new AbortController();
        timeoutId = window.setTimeout(() => controller.abort(), 5000);

        const sessionResponse = await api.post(
          '/auth/session',
          undefined,
          {
            ...(storagedToken
              ? {
                  headers: {
                    Authorization: `Bearer ${storagedToken}`,
                  },
                }
              : undefined),
            signal: controller.signal,
          },
        );

        persistSession(sessionResponse.data);
      } catch (error) {
        if ((error as { name?: string })?.name === 'CanceledError') {
          console.warn('Bootstrap de sessão expirou no frontend; limpando estado local para destravar a navegação.');
        }
        removeStorage(STORAGE_KEYS.token);
        removeStorage(STORAGE_KEYS.user);
        setUser(null);
      } finally {
        if (typeof window !== 'undefined' && timeoutId !== null) {
          window.clearTimeout(timeoutId);
        }
        setLoading(false);
      }
    };

    void bootstrapSession();
  }, []);

  const persistSession = (userData: any): User => {
    if (!userData) {
      throw new Error('Resposta de autenticação inválida');
    }

    const userToSave = normalizeUser(userData);

    removeStorage(STORAGE_KEYS.token);
    writeStorage(STORAGE_KEYS.user, JSON.stringify(userToSave));

    setUser(userToSave);
    if (userToSave.tenantId) {
      setSelectedTenantId(userToSave.tenantId);
    }
    return userToSave;
  };

  async function login(identifier: string, password: string, portal?: AppRole, tenantId?: string): Promise<User> {
    const resolvedTenantId = portal === 'SUPER_ADMIN' ? '' : (tenantId || getSelectedTenantId()).trim();
    const payload =
      portal === 'ZELADOR'
        ? { matricula: identifier, password, portal, tenantId: resolvedTenantId || undefined }
        : { email: identifier, password, portal, tenantId: resolvedTenantId || undefined };

    const response = await api.post('/auth/login', payload);
    return persistSession(response.data?.user);
  }

  async function switchTenant(tenantId: string): Promise<User> {
    const response = await api.post('/auth/switch-tenant', { tenantId });
    return persistSession(response.data?.user);
  }

  async function requestLoginOtp(
    phone: string,
    channel: OtpChannel = 'WHATSAPP',
    portal: 'MORADOR' = 'MORADOR',
    tenantId?: string,
  ): Promise<OtpRequestResult> {
    const resolvedTenantId = (tenantId || getSelectedTenantId()).trim();
    const response = await api.post('/auth/login/otp/request', {
      phone,
      channel,
      portal,
      tenantId: resolvedTenantId || undefined,
    });

    return {
      challengeId: String(response.data?.challengeId || ''),
      expiresInSec: Number(response.data?.expiresInSec || 0),
      retryAfterSec: Number(response.data?.retryAfterSec || 0),
    };
  }

  async function verifyLoginOtp(
    challengeId: string,
    code: string,
    portal: 'MORADOR' = 'MORADOR',
  ): Promise<User> {
    const response = await api.post('/auth/login/otp/verify', {
      challengeId,
      code,
      portal,
    });

    return persistSession(response.data?.user);
  }

  function logout() {
    const loginPath = getLoginRouteForRole(user?.role);
    void api.post('/auth/logout').catch(() => undefined).finally(() => {
      removeStorage(STORAGE_KEYS.token);
      removeStorage(STORAGE_KEYS.user);
      setUser(null);
      window.location.href = loginPath;
    });
  }

  return (
    <AuthContext.Provider
      value={{
        signed: !!user,
        user,
        login,
        switchTenant,
        requestLoginOtp,
        verifyLoginOtp,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
