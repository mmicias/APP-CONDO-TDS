import { FormEvent, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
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

const loginSchema = z.object({
  identifier: z.string().min(3, 'Informe um identificador válido'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
});

type LoginForm = z.infer<typeof loginSchema>;
type MoradorLoginMethod = 'PHONE_OTP' | 'EMAIL';
type OtpStep = 'REQUEST' | 'VERIFY';

const portalOptions: Array<{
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
          helper: 'Acesso aos serviços do morador.',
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
    visibility: 'Perfil ADMIN',
    helper: 'Gestão administrativa e operacional do condomínio.',
  },
];

type PortalLoginCardProps = {
  role: AppRole;
  label: string;
  visibility: string;
  helper: string;
  active: boolean;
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
  active,
  onActivate,
  onSuccess,
}: PortalLoginCardProps) => {
  const { login, requestLoginOtp, verifyLoginOtp } = useAuth();

  const isMoradorPortal = role === 'MORADOR';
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

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const otpCodeInputRef = useRef<HTMLInputElement | null>(null);

  const portalKey = role.toLowerCase();
  const triggerId = `portal-trigger-${portalKey}`;
  const panelId = `portal-panel-${portalKey}`;

  const {
    register,
    handleSubmit,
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
    if (!active) return;

    if (phoneOtpAvailable && moradorMethod === 'PHONE_OTP') {
      if (otpStep === 'VERIFY') {
        otpCodeInputRef.current?.focus();
        return;
      }
      phoneInputRef.current?.focus();
      return;
    }

    emailInputRef.current?.focus();
  }, [active, moradorMethod, otpStep, phoneOtpAvailable]);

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
      const loggedUser = await login(data.identifier, data.password, role);
      onSuccess(loggedUser.role);
    } catch (error) {
      setLoginError(extractErrorMessage(error, `Credenciais inválidas para o ${label}.`));
    } finally {
      setIsLoading(false);
    }
  };

  const submitOtpRequest = async () => {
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
      const response = await requestLoginOtp(phone, otpChannel, 'MORADOR');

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

  return (
    <div
      className={`rounded-2xl border bg-white shadow-sm transition-all ${
        active ? 'border-blue-400' : 'border-slate-200'
      }`}
    >
      <button
        id={triggerId}
        type="button"
        onClick={onActivate}
        aria-expanded={active}
        aria-controls={panelId}
        className={`w-full text-left p-5 rounded-2xl transition-colors ${active ? 'bg-blue-50/60' : 'hover:bg-slate-50'}`}
      >
        <div className="flex items-center justify-between gap-3 mb-1">
          <h3 className="text-base font-bold text-slate-800">{label}</h3>
          <span
            className={`text-[11px] font-semibold rounded-full px-2 py-1 border ${
              active ? 'text-blue-700 bg-blue-100 border-blue-300' : 'text-slate-600 bg-slate-100 border-slate-200'
            }`}
          >
            {visibility}
          </span>
        </div>
        <p className="text-xs text-slate-500">{helper}</p>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!active}
        className={active ? 'px-5 pb-5' : 'hidden'}
      >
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
                    ? 'bg-blue-600 text-white'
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
                    ? 'bg-blue-600 text-white'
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
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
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
                    ref={phoneInputRef}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    type="tel"
                    placeholder="(11) 99999-9999"
                    inputMode="tel"
                    autoComplete="tel"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isOtpRequestLoading || otpRetryAfterSec > 0}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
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
                <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
                  <p className="font-medium">{otpInfo || 'Código enviado. Digite abaixo para entrar.'}</p>
                  <p className="mt-1 text-xs">
                    Expira em {formatTimer(otpExpiresInSec)}
                    {otpRetryAfterSec > 0 ? ` • reenviar em ${formatTimer(otpRetryAfterSec)}` : ' • reenvio disponível'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Código de verificação</label>
                  <input
                    ref={otpCodeInputRef}
                    value={otpCode}
                    onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    type="text"
                    placeholder="000000"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none transition-all tracking-[0.3em] text-center text-lg focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isOtpVerifyLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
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
                    className="text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:text-slate-400"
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
                  ref={(el) => {
                    identifierRegister.ref(el);
                    emailInputRef.current = el;
                  }}
                  type={role === 'ZELADOR' ? 'text' : 'email'}
                  placeholder={role === 'ZELADOR' ? 'Informe sua matrícula' : 'seu@email.com'}
                  autoComplete="username"
                  inputMode={role === 'ZELADOR' ? 'text' : 'email'}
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
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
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
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : `Entrar no ${label}`}
            </button>
          </form>
        )}

        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
          {FEATURE_MORADOR_PORTAL && FEATURE_MORADOR_MODULE && role === 'MORADOR' && (
            <p className="text-sm text-slate-500">
              Ainda não tem uma conta?
              <Link to="/register" className="ml-1 text-blue-600 font-bold hover:underline">
                Cadastre-se aqui
              </Link>
            </p>
          )}
          <p className="text-sm text-slate-500">
            Esqueceu a senha?
            <Link
              to="/recuperar-senha"
              className="ml-1 text-sm font-bold text-blue-600 hover:underline transition-colors tracking-tighter"
            >
              Recupere aqui
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export const LoginPage = () => {
  const navigate = useNavigate();
  const [activePortal, setActivePortal] = useState<AppRole>(portalOptions[0]?.role ?? 'ADMIN');

  return (
    <div className="min-h-dvh flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-5xl w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
        <div className="text-center mb-8">
          <div className="bg-blue-600 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Lock className="text-white" size={24} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Condomínio Terra do Sol</h2>
          <p className="text-slate-500 mt-2">Escolha o portal no menu e faça login com o perfil correspondente</p>
        </div>

        <div className="space-y-4">
          {portalOptions.map((option) => (
            <PortalLoginCard
              key={option.role}
              role={option.role}
              label={option.label}
              visibility={option.visibility}
              helper={option.helper}
              active={activePortal === option.role}
              onActivate={() => setActivePortal(option.role)}
              onSuccess={(role) => navigate(getHomeRouteForRole(role))}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
