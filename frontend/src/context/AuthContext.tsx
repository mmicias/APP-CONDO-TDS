import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { AppRole, getLoginRouteForRole, normalizeRole } from '../utils/access';
import { FEATURE_MORADOR_MODULE } from '../utils/features';
import { getSelectedTenantId, setSelectedTenantId } from '../services/condominios';

const TOKEN_STORAGE_KEY = '@CondoApp:token';
const USER_STORAGE_KEY = '@CondoApp:user';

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
    const storagedUser = localStorage.getItem(USER_STORAGE_KEY);
    const storagedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (storagedUser && storagedToken) {
      const parsedUser = JSON.parse(storagedUser);
      const normalizedUser = normalizeUser(parsedUser);

      if (!FEATURE_MORADOR_MODULE && normalizedUser.role === 'MORADOR') {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
      } else {
        setUser(normalizedUser);
        api.defaults.headers.Authorization = `Bearer ${storagedToken}`;
      }
    }

    setLoading(false);
  }, []);

  const persistSession = (accessToken: string, userData: any): User => {
    if (!accessToken || !userData) {
      throw new Error('Resposta de autenticação inválida');
    }

    const userToSave = normalizeUser(userData);

    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userToSave));
    api.defaults.headers.Authorization = `Bearer ${accessToken}`;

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
    const { access_token, user: userData } = response.data;
    return persistSession(access_token, userData);
  }

  async function switchTenant(tenantId: string): Promise<User> {
    const response = await api.post('/auth/switch-tenant', { tenantId });
    const { access_token, user: userData } = response.data;
    return persistSession(access_token, userData);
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

    const { access_token, user: userData } = response.data;
    return persistSession(access_token, userData);
  }

  function logout() {
    const loginPath = getLoginRouteForRole(user?.role);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    delete api.defaults.headers.Authorization;
    setUser(null);
    window.location.href = loginPath;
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
