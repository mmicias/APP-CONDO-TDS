import { FormEvent, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Building2, Eye, EyeOff, Globe2, Loader2, Lock, Mail, ShieldCheck, User, Wrench } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { OtpChannel, useAuth } from '../context/AuthContext';
import { AppRole, getHomeRouteForRole } from '../utils/access';
import {
  FEATURE_LOGIN_PHONE_OTP,
  FEATURE_LOGIN_PHONE_OTP_SMS,
  FEATURE_LOGIN_PHONE_OTP_WHATSAPP,
  FEATURE_MORADOR_MODULE,
  FEATURE_MORADOR_PORTAL,
} from '../utils/features';
import {
  CondominioPublico,
  listarCondominiosPublicos,
  resolvePreferredTenantId,
  setSelectedTenantId,
} from '../services/condominios';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeEmail,
  sanitizeMatricula,
  sanitizePhone,
} from '../utils/formRules';

const loginSchema = z.object({
  identifier: z.string().min(3, 'Informe um identificador válido').max(FIELD_LIMITS.email, 'Identificador muito longo'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres').max(FIELD_LIMITS.senha, 'Senha muito longa'),
});

type LoginForm = z.infer<typeof loginSchema>;
type MoradorLoginMethod = 'PHONE_OTP' | 'EMAIL';
type OtpStep = 'REQUEST' | 'VERIFY';

const allPortalOptions: Array<{
  role: AppRole;
  label: string;
  visibility: string;
  helper: string;
}> = [
  ...(FEATURE_MORADOR_PORTAL && FEATURE_MORADOR_MODULE
    ? [
        {
          role: 'MORADOR' as AppRole,
          label: 'Módulo Morador',
          visibility: 'Perfil MORADOR',
          helper:
            'Acesso a mural de avisos, informações da cidade, contatos administrativos, publicidade, ouvidoria, sugestões e central de ocorrências.',
        },
      ]
    : []),
  {
    role: 'ZELADOR',
    label: 'Módulo Zelador',
    visibility: 'Perfil ZELADOR',
    helper: 'Acesse a execução diária da zeladoria, checklists e atendimento das solicitações.',
  },
  {
    role: 'ADMIN',
    label: 'Módulo Síndico',
    visibility: 'Perfil SÍNDICO',
    helper: 'Centralize ocorrências, comunicação, serviços e decisões do condomínio.',
  },
  {
    role: 'SINDICO_PROFISSIONAL',
    label: 'Módulo Administrativo',
    visibility: 'Perfil ADMINISTRATIVO',
    helper: 'Acompanhe a carteira, comunicação interna e fluxos administrativos com visão consolidada.',
  },
  {
    role: 'SUPER_ADMIN',
    label: 'Módulo Plataforma',
    visibility: 'Perfil PLATAFORMA',
    helper: 'Gerencie condomínios, tenants e governança operacional da plataforma.',
  },
];

const portalVisuals: Record<AppRole, { accent: string; icon: typeof User }> = {
  MORADOR: { accent: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: User },
  ZELADOR: { accent: 'text-amber-700 bg-amber-50 border-amber-200', icon: Wrench },
  ADMIN: { accent: 'text-blue-700 bg-blue-50 border-blue-200', icon: ShieldCheck },
  SINDICO_PROFISSIONAL: { accent: 'text-violet-700 bg-violet-50 border-violet-200', icon: Building2 as typeof User },
  SUPER_ADMIN: { accent: 'text-slate-700 bg-slate-50 border-slate-200', icon: Globe2 as typeof User },
};

const moradorPortalOptions = allPortalOptions.filter((option) => option.role === 'MORADOR');
const operationalPortalOptions = allPortalOptions.filter((option) => ['ADMIN', 'ZELADOR'].includes(option.role));
const administrativePortalOptions = allPortalOptions.filter((option) => option.role === 'SINDICO_PROFISSIONAL');
const platformPortalOptions = allPortalOptions.filter((option) => option.role === 'SUPER_ADMIN');

type PortalLoginCardProps = {
  role: AppRole;
  label: string;
  visibility: string;
  helper: string;
  tenantId: string;
  tenantName?: string;
  active: boolean;
  isCollapsible: boolean;
  onActivate: () => void;
  onSuccess: (role: AppRole) => void;
};

function extractErrorMessage(error: unknown, fallback: string): string {
  const responseData = (error as any)?.response?.data;
  const responseMessage = responseData?.message;

  if (Array.isArray(responseMessage) && responseMessage.length) {
    return String(responseMessage[0]);
  }

  if (responseMessage && typeof responseMessage === 'object' && typeof responseMessage.message === 'string') {
    const nestedMessage = responseMessage.message.trim();
    if (nestedMessage) return nestedMessage;
  }

  if (typeof responseMessage === 'string' && responseMessage.trim()) {
    return responseMessage;
  }

  if (typeof responseData?.error === 'string' && responseData.error.trim()) {
    return responseData.error;
  }

  return fallback;
}

function extractRetryAfterSec(error: unknown): number {
  const responseData = (error as any)?.response?.data;
  const retryAfterRaw = responseData?.retryAfterSec ?? responseData?.message?.retryAfterSec;
  const retryAfterBody = Number(retryAfterRaw);

  if (Number.isFinite(retryAfterBody) && retryAfterBody > 0) {
    return Math.floor(retryAfterBody);
  }

  const retryAfterHeaderValue = (error as any)?.response?.headers?.['retry-after'];
  const retryAfterHeader = Number(Array.isArray(retryAfterHeaderValue) ? retryAfterHeaderValue[0] : retryAfterHeaderValue);

  if (Number.isFinite(retryAfterHeader) && retryAfterHeader > 0) {
    return Math.floor(retryAfterHeader);
  }

  return 0;
}

function formatTimer(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const restSeconds = safeSeconds % 60;
  return `${minutes}:${restSeconds.toString().padStart(2, '0')}`;
}

const PortalLoginCard = ({
  role,
  label,
  visibility,
  helper,
  tenantId,
  tenantName,
  active,
  isCollapsible,
  onActivate,
  onSuccess,
}: PortalLoginCardProps) => {
  const { login, requestLoginOtp, verifyLoginOtp } = useAuth();
  const portalVisual = portalVisuals[role] ?? portalVisuals.ADMIN;
  const PortalIcon = portalVisual.icon;

  const isMoradorPortal = role === 'MORADOR';
  const requiresTenant = role !== 'SUPER_ADMIN';
  const phoneOtpAvailable =
    isMoradorPortal && FEATURE_LOGIN_PHONE_OTP && (FEATURE_LOGIN_PHONE_OTP_SMS || FEATURE_LOGIN_PHONE_OTP_WHATSAPP);

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [moradorMethod, setMoradorMethod] = useState<MoradorLoginMethod>(
    phoneOtpAvailable ? 'PHONE_OTP' : 'EMAIL',
  );

  const [otpStep, setOtpStep] = useState<OtpStep>('REQUEST');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpChallengeId, setOtpChallengeId] = useState('');
  const [otpInfo, setOtpInfo] = useState('');
  const [otpExpiresInSec, setOtpExpiresInSec] = useState(0);
  const [otpRetryAfterSec, setOtpRetryAfterSec] = useState(0);
  const [isOtpRequestLoading, setIsOtpRequestLoading] = useState(false);
  const [isOtpVerifyLoading, setIsOtpVerifyLoading] = useState(false);

  const [otpChannel, setOtpChannel] = useState<OtpChannel>(
    FEATURE_LOGIN_PHONE_OTP_WHATSAPP ? 'WHATSAPP' : 'SMS',
  );

  const portalKey = role.toLowerCase();
  const triggerId = `portal-trigger-${portalKey}`;
  const panelId = `portal-panel-${portalKey}`;

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const identifierRegister = register('identifier');
  const passwordRegister = register('password');

  const otpChannels: OtpChannel[] = [
    ...(FEATURE_LOGIN_PHONE_OTP_WHATSAPP ? (['WHATSAPP'] as OtpChannel[]) : []),
    ...(FEATURE_LOGIN_PHONE_OTP_SMS ? (['SMS'] as OtpChannel[]) : []),
  ];

  useEffect(() => {
    if (!phoneOtpAvailable && moradorMethod !== 'EMAIL') {
      setMoradorMethod('EMAIL');
    }
  }, [moradorMethod, phoneOtpAvailable]);

  useEffect(() => {
    if (otpStep !== 'VERIFY') return;

    const timer = window.setInterval(() => {
      setOtpExpiresInSec((value) => (value > 0 ? value - 1 : 0));
      setOtpRetryAfterSec((value) => (value > 0 ? value - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [otpStep]);

  const resetOtpFlow = () => {
    setOtpStep('REQUEST');
    setOtpCode('');
    setOtpChallengeId('');
    setOtpInfo('');
    setOtpExpiresInSec(0);
    setOtpRetryAfterSec(0);
  };

  const onEmailSubmit = async (data: LoginForm) => {
    if (requiresTenant && !tenantId) {
      setLoginError('Selecione o condomínio para continuar.');
      return;
    }

    if (role !== 'ZELADOR') {
      const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.identifier.trim());
      if (!looksLikeEmail) {
        setLoginError('Insira um e-mail válido');
        return;
      }
    }

    setIsLoading(true);
    setLoginError('');

    try {
      const loggedUser = await login(data.identifier, data.password, role, requiresTenant ? tenantId : undefined);
      onSuccess(loggedUser.role);
    } catch (error) {
      setLoginError(extractErrorMessage(error, `Credenciais inválidas para o ${label}.`));
    } finally {
      setIsLoading(false);
    }
  };

  const submitOtpRequest = async () => {
    if (!tenantId) {
      setLoginError('Selecione o condomínio para continuar.');
      return;
    }

    if (!phone.trim()) {
      setLoginError('Informe o telefone com DDD para continuar.');
      return;
    }

    if (otpRetryAfterSec > 0) {
      setLoginError(`Aguarde ${formatTimer(otpRetryAfterSec)} para solicitar um novo código.`);
      return;
    }

    setIsOtpRequestLoading(true);
    setLoginError('');

    try {
      const response = await requestLoginOtp(phone, otpChannel, 'MORADOR', tenantId);

      if (!response.challengeId) {
        throw new Error('challengeId ausente na resposta OTP');
      }

      setOtpChallengeId(response.challengeId);
      setOtpExpiresInSec(response.expiresInSec);
      setOtpRetryAfterSec(response.retryAfterSec);
      setOtpStep('VERIFY');
      setOtpCode('');
      setOtpInfo(
        otpChannel === 'WHATSAPP'
          ? 'Código enviado via WhatsApp. Digite para concluir o login.'
          : 'Código enviado por SMS. Digite para concluir o login.',
      );
    } catch (error) {
      const retryAfterSec = extractRetryAfterSec(error);
      if (retryAfterSec > 0) {
        setOtpRetryAfterSec(retryAfterSec);
        setLoginError(`Aguarde ${formatTimer(retryAfterSec)} para solicitar um novo código.`);
        return;
      }

      setLoginError(extractErrorMessage(error, 'Não foi possível enviar o código de verificação.'));
    } finally {
      setIsOtpRequestLoading(false);
    }
  };

  const onOtpRequestSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await submitOtpRequest();
  };

  const onResendOtp = async () => {
    if (otpRetryAfterSec > 0 || isOtpRequestLoading) return;
    await submitOtpRequest();
  };

  const onOtpVerifySubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!otpChallengeId) {
      setLoginError('Sessão de verificação inválida. Solicite um novo código.');
      return;
    }

    if (!/^\d{6}$/.test(otpCode)) {
      setLoginError('Informe o código de 6 dígitos.');
      return;
    }

    if (otpExpiresInSec <= 0) {
      setLoginError('Código expirado. Solicite um novo código.');
      return;
    }

    setIsOtpVerifyLoading(true);
    setLoginError('');

    try {
      const loggedUser = await verifyLoginOtp(otpChallengeId, otpCode, 'MORADOR');
      onSuccess(loggedUser.role);
    } catch (error) {
      setLoginError(extractErrorMessage(error, 'Código inválido ou expirado.'));
    } finally {
      setIsOtpVerifyLoading(false);
    }
  };

  const onChangeMoradorMethod = (method: MoradorLoginMethod) => {
    setMoradorMethod(method);
    setLoginError('');

    if (method === 'PHONE_OTP') {
      resetOtpFlow();
      return;
    }

    setOtpInfo('');
  };

  const handleIdentifierChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value;
    const isZelador = role === 'ZELADOR';
    const nextValue = isZelador
      ? normalizeForInput(rawValue, sanitizeMatricula, FIELD_LIMITS.matricula)
      : normalizeForInput(rawValue, sanitizeEmail, FIELD_LIMITS.email);
    const feedback = getSanitizationMessage(
      rawValue,
      nextValue,
      isZelador ? ALLOWED_MESSAGES.matricula : ALLOWED_MESSAGES.email,
      isZelador ? FIELD_LIMITS.matricula : FIELD_LIMITS.email,
    );

    setValue('identifier', nextValue, { shouldDirty: true, shouldValidate: true });
    event.target.value = nextValue;

    if (feedback) {
      setError('identifier', { type: 'manual', message: feedback });
    } else {
      clearErrors('identifier');
    }
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value.slice(0, FIELD_LIMITS.senha);
    setValue('password', nextValue, { shouldDirty: true, shouldValidate: true });
    event.target.value = nextValue;
  };

  return (
    <div
      className={`auth-login-card rounded-2xl border bg-white/95 shadow-sm transition-all overflow-hidden ${
        active ? 'auth-login-card-active border-blue-300 shadow-blue-200/60 shadow-lg' : 'border-slate-200/80'
      }`}
    >
      <button
        id={triggerId}
        type="button"
        onClick={isCollapsible ? onActivate : undefined}
        aria-expanded={active}
        aria-controls={panelId}
        aria-disabled={!isCollapsible}
        className={`auth-login-trigger w-full text-left p-4 sm:p-5 transition-colors ${
          active ? 'login-portal-trigger-active bg-blue-50/80' : 'hover:bg-blue-50/40'
        } ${isCollapsible ? '' : 'cursor-default'}`}
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${portalVisual.accent}`}>
              <PortalIcon size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">{label}</h3>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                {requiresTenant ? 'Condomínio obrigatório' : 'Escopo global'}
              </p>
            </div>
          </div>
          <span
            className={`text-[10px] sm:text-[11px] font-semibold rounded-full px-2.5 py-1 border shrink-0 ${
              active
                ? 'login-portal-badge-active text-blue-900 bg-blue-100 border-blue-300'
                : 'text-slate-600 bg-slate-100 border-slate-200'
            }`}
          >
            {visibility}
          </span>
        </div>
        <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">{helper}</p>
      </button>

      {active && (
        <div id={panelId} role="region" aria-labelledby={triggerId} className="px-4 sm:px-5 pb-5">
        {isMoradorPortal && phoneOtpAvailable && (
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Método de Acesso</p>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-1 bg-slate-50">
              <button
                type="button"
                onClick={() => onChangeMoradorMethod('PHONE_OTP')}
                aria-pressed={moradorMethod === 'PHONE_OTP'}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  moradorMethod === 'PHONE_OTP'
                    ? 'bg-blue-700 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                }`}
              >
                Telefone + Código
              </button>
              <button
                type="button"
                onClick={() => onChangeMoradorMethod('EMAIL')}
                aria-pressed={moradorMethod === 'EMAIL'}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  moradorMethod === 'EMAIL'
                    ? 'bg-blue-700 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                }`}
              >
                E-mail + Senha
              </button>
            </div>
          </div>
        )}

        {loginError && (
          <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm animate-pulse">
            {loginError}
          </div>
        )}

        {!requiresTenant && (
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-600">
            Escopo global da plataforma
          </div>
        )}

        {requiresTenant && tenantName && (
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-600">
            Condomínio selecionado: {tenantName}
          </div>
        )}

        {phoneOtpAvailable && moradorMethod === 'PHONE_OTP' ? (
          <>
            {otpStep === 'REQUEST' && (
              <form onSubmit={onOtpRequestSubmit} className="space-y-4">
                {otpChannels.length > 1 && (
                  <div>
                    <p className="block text-sm font-medium text-slate-700 mb-1">Canal de envio</p>
                    <div className="grid grid-cols-2 gap-2">
                      {otpChannels.map((channel) => (
                        <button
                          key={channel}
                          type="button"
                          onClick={() => setOtpChannel(channel)}
                          className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                            otpChannel === channel
                              ? 'border-blue-400 bg-blue-50 text-blue-800'
                              : 'border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {channel === 'WHATSAPP' ? 'WhatsApp' : 'SMS'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
                  <input
                    value={phone}
                    onChange={(event) => setPhone(normalizeForInput(event.target.value, sanitizePhone, FIELD_LIMITS.telefone))}
                    type="tel"
                    placeholder="(11) 99999-9999"
                    inputMode="tel"
                    maxLength={FIELD_LIMITS.telefone}
                    autoComplete="tel"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isOtpRequestLoading || otpRetryAfterSec > 0 || !tenantId}
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {isOtpRequestLoading ? (
                    <Loader2 className="animate-spin" size={20} />
                  ) : otpRetryAfterSec > 0 ? (
                    `Aguarde ${formatTimer(otpRetryAfterSec)}`
                  ) : otpChannel === 'WHATSAPP' ? (
                    'Enviar Código por WhatsApp'
                  ) : (
                    'Enviar Código por SMS'
                  )}
                </button>
              </form>
            )}

            {otpStep === 'VERIFY' && (
              <form onSubmit={onOtpVerifySubmit} className="space-y-4">
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                  <p className="font-medium">{otpInfo || 'Código enviado. Digite abaixo para entrar.'}</p>
                  <p className="mt-1 text-xs">
                    Expira em {formatTimer(otpExpiresInSec)}
                    {otpRetryAfterSec > 0 ? ` • reenviar em ${formatTimer(otpRetryAfterSec)}` : ' • reenvio disponível'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Código de verificação</label>
                  <input
                    value={otpCode}
                    onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    type="text"
                    placeholder="000000"
                    inputMode="numeric"
                    maxLength={FIELD_LIMITS.codigoOtp}
                    autoComplete="one-time-code"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none transition-all tracking-[0.3em] text-center text-lg focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isOtpVerifyLoading || !tenantId}
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {isOtpVerifyLoading ? <Loader2 className="animate-spin" size={20} /> : 'Validar Código e Entrar'}
                </button>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('REQUEST');
                      setOtpCode('');
                      setLoginError('');
                    }}
                    className="text-sm font-semibold text-slate-600 hover:text-slate-800"
                  >
                    Alterar telefone
                  </button>

                  <button
                    type="button"
                    disabled={otpRetryAfterSec > 0 || isOtpRequestLoading}
                    onClick={onResendOtp}
                    className="text-sm font-semibold text-blue-700 hover:text-blue-800 disabled:text-slate-400"
                  >
                    Reenviar código
                  </button>
                </div>
              </form>
            )}
          </>
        ) : (
          <form onSubmit={handleSubmit(onEmailSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {role === 'ZELADOR' ? 'Matrícula' : 'E-mail'}
              </label>
              <div className="relative">
                {role === 'ZELADOR' ? (
                  <User className="absolute left-3 top-3 text-slate-400" size={18} />
                ) : (
                  <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
                )}
                <input
                  {...identifierRegister}
                  onChange={handleIdentifierChange}
                  type={role === 'ZELADOR' ? 'text' : 'email'}
                  placeholder={role === 'ZELADOR' ? 'Informe sua matrícula' : 'seu@email.com'}
                  autoComplete="username"
                  inputMode={role === 'ZELADOR' ? 'text' : 'email'}
                  maxLength={role === 'ZELADOR' ? FIELD_LIMITS.matricula : FIELD_LIMITS.email}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-lg outline-none transition-all ${
                    errors.identifier
                      ? 'border-red-500 focus:ring-red-200'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
                  }`}
                />
              </div>
              {errors.identifier && <p className="text-red-500 text-xs mt-1">{errors.identifier.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  {...passwordRegister}
                  onChange={handlePasswordChange}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  maxLength={FIELD_LIMITS.senha}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className={`w-full pl-10 pr-12 py-2.5 bg-slate-50 border rounded-lg outline-none transition-all ${
                    errors.password
                      ? 'border-red-500 focus:ring-red-200'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading || (requiresTenant && !tenantId)}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : `Entrar no ${label}`}
            </button>
          </form>
        )}

        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
          {FEATURE_MORADOR_PORTAL && FEATURE_MORADOR_MODULE && role === 'MORADOR' && (
            <p className="text-sm text-slate-500">
              Ainda não tem uma conta?
              <Link to="/register" className="ml-1 text-blue-700 font-bold hover:underline">
                Cadastre-se aqui
              </Link>
            </p>
          )}
          <p className="text-sm text-slate-500">
            Esqueceu a senha?
            <Link
              to="/recuperar-senha"
              className="ml-1 text-sm font-bold text-blue-700 hover:underline transition-colors tracking-tighter"
            >
              Recupere aqui
            </Link>
          </p>
        </div>
        </div>
      )}
    </div>
  );
};

type LoginPageLayoutProps = {
  portalOptions: typeof allPortalOptions;
  eyebrow: string;
  headline: string;
  subtitle: string;
  trustMessage: string;
  heroTitle: string;
  heroDescription: string;
  selectionHint: string;
  crossLinks?: Array<{ to: string; label: string }>;
};

const LoginPageLayout = ({
  portalOptions,
  eyebrow,
  headline,
  subtitle,
  trustMessage,
  heroTitle,
  heroDescription,
  selectionHint,
  crossLinks = [],
}: LoginPageLayoutProps) => {
  const navigate = useNavigate();
  const shouldAutoExpandSinglePortal = portalOptions.length === 1;
  const [activePortal, setActivePortal] = useState<AppRole | null>(
    shouldAutoExpandSinglePortal ? portalOptions[0].role : null,
  );
  const [condominios, setCondominios] = useState<CondominioPublico[]>([]);
  const [selectedTenantId, setSelectedTenantIdState] = useState('');
  const [tenantLoading, setTenantLoading] = useState(true);

  useEffect(() => {
    const resetPortal = () => setActivePortal(shouldAutoExpandSinglePortal ? portalOptions[0].role : null);
    resetPortal();
    window.addEventListener('pageshow', resetPortal);
    return () => window.removeEventListener('pageshow', resetPortal);
  }, [portalOptions, shouldAutoExpandSinglePortal]);

  useEffect(() => {
    const loadCondominios = async () => {
      try {
        setTenantLoading(true);
        const items = await listarCondominiosPublicos();
        setCondominios(items);

        const nextTenantId = resolvePreferredTenantId(items);

        setSelectedTenantIdState(nextTenantId);
        if (nextTenantId) {
          setSelectedTenantId(nextTenantId);
        }
      } catch (error) {
        console.error('Erro ao carregar condomínios públicos:', error);
      } finally {
        setTenantLoading(false);
      }
    };

    void loadCondominios();
  }, []);

  const selectedCondominio = condominios.find((item) => item.id === selectedTenantId);

  return (
    <div className="auth-shell app-mobile-shell min-h-dvh px-4 py-5 sm:py-8">
      <div className="auth-frame mx-auto max-w-6xl rounded-[2rem] border shadow-2xl backdrop-blur-sm overflow-hidden">
        <div className="grid lg:grid-cols-[1.05fr_1.2fr]">
          <section className="auth-hero relative px-5 py-8 sm:px-8 sm:py-10 text-white">
            <div className="absolute -top-16 -left-16 h-48 w-48 rounded-full bg-blue-400/25 blur-3xl" />
            <div className="absolute -bottom-16 -right-10 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />
            <div className="relative flex h-full flex-col">
              <div>
                <span className="auth-eyebrow inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-50">
                  {eyebrow}
                </span>
                <div className="mt-4 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200/20 bg-blue-100/10 text-blue-100">
                  <Building2 size={24} />
                </div>
              </div>

              <div className="mt-8">
                <h1 className="text-3xl sm:text-4xl font-black leading-tight">{heroTitle}</h1>
                <p className="mt-3 max-w-xl text-sm sm:text-base text-slate-200">{heroDescription}</p>
              </div>
            </div>
          </section>

          <section className="auth-panel p-4 sm:p-6 lg:p-8">
            <div className="text-center mb-6 sm:mb-8">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 shadow-lg shadow-blue-200/50">
                <Lock className="text-white" size={24} />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{headline}</h2>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-500">{subtitle}</p>
            </div>

            <div className="auth-trust-card mb-5 rounded-2xl border border-blue-100 bg-blue-50/90 px-4 py-3 text-center sm:text-left">
              <p className="text-sm font-semibold leading-relaxed text-blue-950">{trustMessage}</p>
            </div>

            <div className="auth-select-card mb-5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Condomínio</label>
                  <p className="mb-3 text-xs text-slate-500">{selectionHint}</p>
                </div>
                {selectedCondominio && (
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-800">
                    {selectedCondominio.nome}
                  </span>
                )}
              </div>
              <select
                value={selectedTenantId}
                disabled={tenantLoading || condominios.length === 0}
                onChange={(event) => {
                  const nextTenantId = event.target.value;
                  setSelectedTenantIdState(nextTenantId);
                  setSelectedTenantId(nextTenantId);
                }}
                className="auth-condo-select w-full px-4 py-3 bg-white border border-slate-200 rounded-xl outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:opacity-70"
              >
                {condominios.length === 0 ? (
                  <option value="">
                    {tenantLoading ? 'Carregando condomínios...' : 'Nenhum condomínio disponível'}
                  </option>
                ) : (
                  condominios.map((condominio) => (
                    <option key={condominio.id} value={condominio.id}>
                      {condominio.nome}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-4">
              {portalOptions.map((option) => (
                <PortalLoginCard
                  key={option.role}
                  role={option.role}
                  label={option.label}
                  visibility={option.visibility}
                  helper={option.helper}
                  tenantId={selectedTenantId}
                  tenantName={selectedCondominio?.nome}
                  active={shouldAutoExpandSinglePortal || activePortal === option.role}
                  isCollapsible={!shouldAutoExpandSinglePortal}
                  onActivate={() =>
                    setActivePortal((current) => (current === option.role ? null : option.role))
                  }
                  onSuccess={(role) => navigate(getHomeRouteForRole(role))}
                />
              ))}
            </div>

            {crossLinks.length > 0 && (
              <div className="auth-switch-links mt-6 border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Trocar acesso</p>
                <div className="flex flex-wrap gap-2">
                  {crossLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-800"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export const OperationalLoginPage = () => (
  <LoginPageLayout
    portalOptions={operationalPortalOptions}
    eyebrow="Operação"
    headline="Acesso operacional"
    subtitle="Entre para acompanhar ocorrências, rotinas e demandas do condomínio."
    trustMessage="Acompanhe a operação com mais controle, menos ruído e respostas mais rápidas."
    heroTitle="Condo TDS"
    heroDescription="Operação do condomínio com entrada segura, visão clara por perfil e contexto do condomínio selecionado."
    selectionHint="Selecione o condomínio para liberar o acesso da equipe local."
    crossLinks={[
      { to: '/', label: 'Login morador' },
      { to: '/administrativo/login', label: 'Login administrativo' },
    ]}
  />
);

export const AdministrativeLoginPage = () => (
  <LoginPageLayout
    portalOptions={administrativePortalOptions}
    eyebrow="Administrativo"
    headline="Acesso administrativo"
    subtitle="Entre para acompanhar carteira, comunicação e filas administrativas do condomínio."
    trustMessage="Centralize a gestão administrativa com mais previsibilidade, contexto e segurança."
    heroTitle="Condo TDS"
    heroDescription="Gestão administrativa com acesso por condomínio, menos ruído operacional e mais previsibilidade no atendimento."
    selectionHint="Selecione o condomínio para entrar no módulo administrativo."
    crossLinks={[
      { to: '/', label: 'Login morador' },
      { to: '/operacional/login', label: 'Login operacional' },
      { to: '/plataforma/login', label: 'Login plataforma' },
    ]}
  />
);

export const PlatformLoginPage = () => (
  <div className="platform-login-shell auth-shell app-mobile-shell min-h-dvh px-4 py-6 sm:py-10">
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="platform-login-hero relative overflow-hidden rounded-[2rem] border border-slate-800/70 px-6 py-8 text-white shadow-2xl sm:px-8 sm:py-10">
        <div className="absolute -top-20 right-0 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-44 w-44 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-50">
            Plataforma
          </span>

          <div className="mt-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-white/10 text-cyan-100">
            <Globe2 size={26} />
          </div>

          <h1 className="mt-8 text-3xl font-black leading-tight sm:text-4xl">Condo TDS Platform</h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Área exclusiva para governança da plataforma, operação centralizada de condomínios e gestão global dos tenants.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-100/80">Escopo</p>
              <p className="mt-2 text-sm font-semibold text-white">Acesso global, sem dependência do condomínio selecionado.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-100/80">Controle</p>
              <p className="mt-2 text-sm font-semibold text-white">Visão central de tenants, governança e operação da solução.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="platform-login-panel auth-panel rounded-[2rem] border border-slate-200/70 p-4 shadow-xl sm:p-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-slate-50 shadow-lg shadow-slate-300/30">
            <ShieldCheck size={22} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Acesso exclusivo da plataforma</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500 sm:text-base">
            Entre com sua conta interna para administrar a operação central do Condo TDS.
          </p>
        </div>

        <div className="auth-trust-card mb-5 rounded-2xl border border-blue-100 bg-blue-50/90 px-4 py-3 text-center sm:text-left">
          <p className="text-sm font-semibold leading-relaxed text-blue-950">
            Gerencie a plataforma com visão centralizada, acesso confiável e operação consistente.
          </p>
        </div>

        <PortalLoginCard
          role="SUPER_ADMIN"
          label="Módulo Plataforma"
          visibility="Perfil PLATAFORMA"
          helper="Gerencie condomínios, tenants e governança operacional da plataforma."
          tenantId=""
          active
          isCollapsible={false}
          onActivate={() => undefined}
          onSuccess={() => {
            window.location.href = getHomeRouteForRole('SUPER_ADMIN');
          }}
        />

        <div className="auth-switch-links mt-6 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Outros acessos</p>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-800"
            >
              Login morador
            </Link>
            <Link
              to="/operacional/login"
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-800"
            >
              Login operacional
            </Link>
            <Link
              to="/administrativo/login"
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-800"
            >
              Login administrativo
            </Link>
          </div>
        </div>
      </section>
    </div>
  </div>
);

export const LoginPage = ({
  portalGroup = 'OPERATIONAL',
}: {
  portalGroup?: 'OPERATIONAL' | 'ADMINISTRATIVE' | 'PLATFORM';
}) => {
  if (portalGroup === 'ADMINISTRATIVE') return <AdministrativeLoginPage />;
  if (portalGroup === 'PLATFORM') return <PlatformLoginPage />;
  return <OperationalLoginPage />;
};

export const MoradorLoginPage = () => (
  <LoginPageLayout
    portalOptions={moradorPortalOptions}
    eyebrow="Morador"
    headline="Acesso do morador"
    subtitle="Entre para acompanhar avisos, chamados, reservas e serviços do condomínio."
    trustMessage="Seu condomínio em um só lugar, com acesso seguro e respostas mais rápidas no dia a dia."
    heroTitle="Condo TDS"
    heroDescription="Seu condomínio em um só lugar, com acesso seguro, comunicação clara e suporte organizado."
    selectionHint="Selecione o condomínio para entrar com seu cadastro de morador."
    crossLinks={[
      { to: '/operacional/login', label: 'Login operacional' },
      { to: '/administrativo/login', label: 'Login administrativo' },
    ]}
  />
);
