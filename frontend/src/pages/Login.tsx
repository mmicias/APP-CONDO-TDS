import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Lock, Mail, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AppRole, getHomeRouteForRole } from '../utils/access';
import { FEATURE_MORADOR_MODULE, FEATURE_MORADOR_PORTAL } from '../utils/features';

const loginSchema = z.object({
  email: z.string().email('Insira um e-mail válido'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
});

type LoginForm = z.infer<typeof loginSchema>;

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

const PortalLoginCard = ({
  role,
  label,
  visibility,
  helper,
  active,
  onActivate,
  onSuccess,
}: PortalLoginCardProps) => {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const emailInputRef = useRef<HTMLInputElement | null>(null);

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

  const emailRegister = register('email');
  const passwordRegister = register('password');

  useEffect(() => {
    if (active) {
      emailInputRef.current?.focus();
    }
  }, [active]);

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setLoginError('');
    try {
      const loggedUser = await login(data.email, data.password, role);
      onSuccess(loggedUser.role);
    } catch {
      setLoginError(`Credenciais inválidas para o ${label}.`);
    } finally {
      setIsLoading(false);
    }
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
        {loginError && (
          <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm animate-pulse">
            {loginError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
              <input
                {...emailRegister}
                ref={(el) => {
                  emailRegister.ref(el);
                  emailInputRef.current = el;
                }}
                type="email"
                placeholder="seu@email.com"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-lg outline-none transition-all ${
                  errors.email
                    ? 'border-red-500 focus:ring-red-200'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100'
                }`}
              />
            </div>
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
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
