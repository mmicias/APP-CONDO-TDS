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
    helper: 'Acompanhamento e execução de tarefas da zeladoria.',
  },
  {
    role: 'ADMIN',
    label: 'Módulo Síndico',
    visibility: 'Perfil SÍNDICO',
    helper: 'Gestão administrativa e operacional do condomínio.',
  },
  {
    role: 'SINDICO_PROFISSIONAL',
    label: 'Módulo Administrativo',
    visibility: 'Perfil ADMINISTRATIVO',
    helper: 'Apoio administrativo à síndica com visão da carteira, comunicação e acompanhamento operacional.',
  },
  {
    role: 'SUPER_ADMIN',
    label: 'Módulo Plataforma',
    visibility: 'Perfil PLATAFORMA',
    helper: 'Gestão centralizada de condomínios e tenants da plataforma.',
  },
];

const portalVisuals: Record<AppRole, { accent: string; icon: typeof User }> = {
  MORADOR: { accent: 'text-blue-800 bg-blue-50 border-blue-200', icon: User },
  ZELADOR: { accent: 'text-amber-800 bg-amber-50 border-amber-200', icon: Wrench },
  ADMIN: { accent: 'text-slate-800 bg-slate-100 border-slate-200', icon: ShieldCheck },
  SINDICO_PROFISSIONAL: { accent: 'text-blue-900 bg-blue-100 border-blue-200', icon: Building2 as typeof User },
  SUPER_ADMIN: { accent: 'text-slate-700 bg-slate-100 border-slate-200', icon: Globe2 as typeof User },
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
  collapsible?: boolean;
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
  collapsible = true,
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

  const triggerClasses = `w-full text-left p-4 sm:p-5 transition-colors ${
    active ? 'login-portal-trigger-active bg-amber-50/80' : 'hover:bg-blue-50/40'
  }`;

  const triggerContent = (
    <>
        <div className="flex items-start justify-between gap-3 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${portalVisual.accent}`}>
              <PortalIcon size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-800 leading-tight">{label}</h3>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                {requiresTenant ? 'Requer condomínio selecionado' : 'Escopo global'}
              </p>
            </div>
          </div>
          <span
            className={`text-[10px] sm:text-[11px] font-semibold rounded-full px-2 py-1 border shrink-0 ${
              active ? 'login-portal-badge-active text-blue-900 bg-blue-100 border-blue-300' : 'text-slate-600 bg-slate-100 border-slate-200'
            }`}
          >
            {visibility}
          </span>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">{helper}</p>
    </>
  );

  return (
    <div
      className={`rounded-[28px] border bg-white/90 shadow-sm transition-all overflow-hidden ${
        active ? 'border-blue-400 shadow-blue-200/70 shadow-lg' : 'border-slate-200'
      }`}
    >
      {collapsible ? (
        <button
          id={triggerId}
          type="button"
          onClick={onActivate}
          aria-expanded={active}
          aria-controls={panelId}
          className={triggerClasses}
        >
          {triggerContent}
        </button>
      ) : (
        <div id={triggerId} className={`${triggerClasses} cursor-default`}>
          {triggerContent}
        </div>
      )}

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
                    ? 'bg-amber-400 text-slate-950'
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
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                }`}
              >
                E-mail + Senha
              </button>
            </div>
          </div>
        )}

        {loginError && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {loginError}
          </div>
        )}

        {!requiresTenant && (
          <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-blue-900">
            Escopo global da plataforma
          </div>
        )}

        {requiresTenant && tenantName && (
          <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-amber-900">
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
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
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
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none transition-all focus:border-amber-400 focus:ring-4 focus:ring-amber-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isOtpRequestLoading || otpRetryAfterSec > 0 || !tenantId}
                  className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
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
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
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
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none transition-all tracking-[0.3em] text-center text-lg focus:border-amber-400 focus:ring-4 focus:ring-amber-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isOtpVerifyLoading || !tenantId}
                  className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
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
                    className="text-sm font-semibold text-amber-700 hover:text-amber-800 disabled:text-slate-400"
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
                      : 'border-slate-200 focus:border-amber-400 focus:ring-4 focus:ring-amber-100'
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
                      : 'border-slate-200 focus:border-amber-400 focus:ring-4 focus:ring-amber-100'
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
              className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : `Entrar no ${label}`}
            </button>
          </form>
        )}

        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
          {FEATURE_MORADOR_PORTAL && FEATURE_MORADOR_MODULE && role === 'MORADOR' && (
            <p className="text-sm text-slate-500">
              Ainda não tem uma conta?
              <Link to="/register" className="ml-1 text-amber-700 font-bold hover:underline">
                Cadastre-se aqui
              </Link>
            </p>
          )}
          <p className="text-sm text-slate-500">
            Esqueceu a senha?
            <Link
              to="/recuperar-senha"
              className="ml-1 text-sm font-bold text-amber-700 hover:underline transition-colors tracking-tighter"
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
  headline: string;
  subtitle: string;
  heroTitle: string;
  heroDescription: string;
  selectionHint: string;
  crossLinks?: Array<{ to: string; label: string }>;
};

const LoginPageLayout = ({
  portalOptions,
  headline,
  subtitle,
  heroTitle,
  heroDescription,
  selectionHint,
  crossLinks = [],
}: LoginPageLayoutProps) => {
  const navigate = useNavigate();
  const singlePortal = portalOptions.length === 1;
  const initialPortal = singlePortal ? portalOptions[0].role : null;
  const requiresTenantSelection = portalOptions.some((option) => option.role !== 'SUPER_ADMIN');
  const [activePortal, setActivePortal] = useState<AppRole | null>(initialPortal);
  const [condominios, setCondominios] = useState<CondominioPublico[]>([]);
  const [selectedTenantId, setSelectedTenantIdState] = useState('');
  const [tenantLoading, setTenantLoading] = useState(true);

  useEffect(() => {
    const resetPortal = () => setActivePortal(initialPortal);
    resetPortal();
    window.addEventListener('pageshow', resetPortal);
    return () => window.removeEventListener('pageshow', resetPortal);
  }, [initialPortal]);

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
    <div className="app-mobile-shell min-h-dvh bg-[radial-gradient(circle_at_top,#eef4ff_0%,#f7fafc_18%,#ecf2f8_42%,#e4ebf2_100%)] px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-6xl items-center justify-center">
        <div className="grid w-full gap-5 xl:grid-cols-[0.94fr_1.06fr]">
          <section className="relative hidden overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#081225_0%,#163565_48%,#0f172a_100%)] px-7 py-8 text-white shadow-2xl xl:block">
            <div className="absolute -left-16 top-0 h-48 w-48 rounded-full bg-amber-300/20 blur-3xl" />
            <div className="absolute -right-12 bottom-0 h-40 w-40 rounded-full bg-blue-300/20 blur-3xl" />
            <div className="relative">
              <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/10 px-4 py-2">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 text-slate-950">
                  <Building2 size={21} />
                </span>
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.28em] text-amber-100/70">Condo TDS</p>
                  <p className="text-sm font-semibold text-white">Entrada segura do aplicativo</p>
                </div>
              </div>

              <h1 className="mt-8 text-4xl font-black leading-tight">{selectedCondominio?.nome || heroTitle}</h1>
              <p className="mt-4 max-w-md text-sm leading-7 text-slate-200">{heroDescription}</p>

              <div className="mt-8 space-y-3">
                <div className="rounded-2xl border border-white/10 bg-slate-950/20 px-4 py-3 text-sm text-slate-100">
                  Acesso desenhado para uso rápido no celular.
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/20 px-4 py-3 text-sm text-slate-100">
                  Sessão protegida e módulos organizados por perfil.
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/20 px-4 py-3 text-sm text-slate-100">
                  Fluxo principal enxuto para quem precisa entrar e usar.
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[32px] border border-blue-100/80 bg-white/95 p-4 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur sm:p-6 xl:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[0.7rem] font-bold uppercase tracking-[0.28em] text-amber-700">Condo TDS</p>
                <h1 className="mt-3 text-2xl font-black leading-tight text-slate-900 sm:text-[2rem]">{headline}</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-[0.95rem]">{subtitle}</p>
                <p className="mt-2 text-sm font-semibold text-blue-900">
                  Acesso rápido e seguro para cuidar da rotina do condomínio.
                </p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg shadow-amber-200/50">
                <Lock size={22} />
              </div>
            </div>

            {requiresTenantSelection ? (
              <div className="mb-5 rounded-[24px] border border-blue-100 bg-blue-50/50 p-4">
                <label className="block text-sm font-semibold text-slate-700 mb-2">Condomínio</label>
                <select
                  value={selectedTenantId}
                  disabled={tenantLoading || condominios.length === 0}
                  onChange={(event) => {
                    const nextTenantId = event.target.value;
                    setSelectedTenantIdState(nextTenantId);
                    setSelectedTenantId(nextTenantId);
                  }}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl outline-none transition-all focus:border-amber-400 focus:ring-4 focus:ring-amber-100 disabled:opacity-70"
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
                <p className="mt-2 text-[11px] text-slate-500">{selectionHint}</p>
              </div>
            ) : (
              <div className="mb-5 rounded-[24px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
                Acesso com escopo global da plataforma, sem dependência do condomínio selecionado.
              </div>
            )}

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
                  active={activePortal === option.role}
                  collapsible={!singlePortal}
                  onActivate={() =>
                    setActivePortal((current) => (singlePortal ? option.role : current === option.role ? null : option.role))
                  }
                  onSuccess={(role) => navigate(getHomeRouteForRole(role))}
                />
              ))}
            </div>

            {crossLinks.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Outros acessos</p>
                <div className="flex flex-wrap gap-2">
                  {crossLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="rounded-full border border-blue-100 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-amber-300 hover:text-amber-800"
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
    headline="Login Operacional"
    subtitle="Entrada operacional para síndica e zelador."
    heroTitle="Portal Operacional do Condomínio"
    heroDescription="Acesso segmentado para Síndico e Zelador com foco nas rotinas operacionais e no acompanhamento diário."
    selectionHint="Seleção obrigatória para Zelador e Síndico."
    crossLinks={[
      { to: '/', label: 'Login morador' },
      { to: '/administrativo/login', label: 'Login administrativo' },
    ]}
  />
);

export const AdministrativeLoginPage = () => (
  <LoginPageLayout
    portalOptions={administrativePortalOptions}
    headline="Login Administrativo"
    subtitle="Entrada administrativa com visão consolidada do condomínio."
    heroTitle="Portal Administrativo"
    heroDescription="Acesso segmentado para o corpo administrativo com visão consolidada, comunicação interna e acompanhamento operacional."
    selectionHint="Seleção obrigatória para o acesso administrativo."
    crossLinks={[
      { to: '/', label: 'Login morador' },
      { to: '/operacional/login', label: 'Login operacional' },
      { to: '/plataforma/login', label: 'Login plataforma' },
    ]}
  />
);

export const PlatformLoginPage = () => (
  <LoginPageLayout
    portalOptions={platformPortalOptions}
    headline="Login da Plataforma"
    subtitle="Entrada restrita para governança e gestão central da plataforma."
    heroTitle="Acesso restrito da Plataforma"
    heroDescription="Portal interno de governança da plataforma, com escopo global e sem dependência do condomínio selecionado."
    selectionHint="O portal da plataforma ignora a seleção de condomínio e opera com escopo global."
    crossLinks={[
      { to: '/', label: 'Login morador' },
      { to: '/operacional/login', label: 'Login operacional' },
      { to: '/administrativo/login', label: 'Login administrativo' },
    ]}
  />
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
    headline="Entrar como morador"
    subtitle="Entre com seu perfil e acesse o condomínio sem complicação."
    heroTitle="Portal do Morador"
    heroDescription="Acesso dedicado para moradores com login, cadastro e recuperação de senha vinculados ao condomínio selecionado."
    selectionHint="Seleção obrigatória para o login do morador."
    crossLinks={[
      { to: '/operacional/login', label: 'Login operacional' },
      { to: '/administrativo/login', label: 'Login administrativo' },
    ]}
  />
);
