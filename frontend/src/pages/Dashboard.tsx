import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Camera,
  CalendarClock,
  ClipboardList,
  Clock,
  Droplets,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  MessageCircle,
  Phone,
  PackageOpen,
  Settings,
  Shapes,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { ThemeToggle } from '../components/ThemeToggle';
import { WeatherClockWidget } from '../components/WeatherClockWidget';
import { PortalSupportPanel } from '../components/PortalSupportPanel';
import {
  FEATURE_CAMERA_MODULE,
  FEATURE_ESTOQUE_MODULE,
  FEATURE_THEME_TOGGLE,
  FEATURE_WEATHER_WIDGET,
} from '../utils/features';
import { listarCondominiosAcessiveis, setSelectedTenantId } from '../services/condominios';
import { isAdminLikeRole } from '../utils/access';
import { usePortalConfig } from '../hooks/usePortalConfig';
import { AREA_COMUM_TYPE_LABELS, AreaComumLazerRecord, LazerService, areaAllowsReservation } from '../services/lazer';

interface Comunicado {
  id: string;
  titulo: string;
  conteudo: string;
  tipo: 'URGENTE' | 'INFORMATIVO' | 'MANUTENCAO';
  status?: 'ATIVO' | 'FECHADO';
  createdAt: string;
  removeAfterAt?: string | null;
}

type ProfessionalDashboardTask = {
  id: string;
  titulo: string;
  local?: string | null;
  prioridade: string;
  status: string;
  finishedAt: string;
};

type ProfessionalDashboardZelador = {
  id: string;
  nome: string;
  totalConcluidas: number;
  ultimaConclusaoAt: string | null;
  tarefasConcluidas: ProfessionalDashboardTask[];
};

type ProfessionalDashboardCondominio = {
  id: string;
  nome: string;
  slug: string;
  dominio?: string | null;
  ativo: boolean;
  totalConcluidas: number;
  totalPendentes: number;
  totalZeladores: number;
  zeladores: ProfessionalDashboardZelador[];
};

type ProfessionalDashboardData = {
  summary: {
    totalCondominios: number;
    totalZeladores: number;
    totalConcluidas: number;
    totalPendentes: number;
  };
  condominios: ProfessionalDashboardCondominio[];
};

type MoradorPortalShortcut = {
  key: string;
  label: string;
  description: string;
  to: string;
  icon: typeof Home;
  iconClass: string;
  emphasis?: 'primary' | 'secondary';
};

function comunicadoTypeClass(tipo: string) {
  if (tipo === 'URGENTE') return 'border-red-500 bg-red-50';
  if (tipo === 'MANUTENCAO') return 'border-amber-500 bg-amber-50';
  return 'border-blue-500 bg-blue-50';
}

function statusClass(status?: string) {
  if (status === 'FECHADO') return 'bg-slate-100 text-slate-600';
  return 'bg-green-100 text-green-700';
}

function getDashboardRoleLabel(role?: string) {
  if (role === 'SINDICO_PROFISSIONAL') return 'Administrativo Profissional';
  if (role === 'ADMIN') return 'Administração do Condomínio';
  if (role === 'MORADOR') return 'Portal do Morador';
  return 'Painel do Condomínio';
}

function getDashboardHeroDescription(role?: string) {
  if (role === 'SINDICO_PROFISSIONAL') {
    return 'Acompanhe sua carteira de condomínios, mantenha o contexto operacional sob controle e priorize os pontos mais sensíveis da rotina.';
  }
  if (role === 'ADMIN') {
    return 'Centralize solicitações, moradores, zeladoria e serviços do condomínio em uma leitura rápida, preparada para operação diária.';
  }
  return 'Use esta tela como portal principal do morador, com atalhos diretos para reservas, comunicados, contatos, classificados e fluxos do dia a dia.';
}

export const Dashboard = () => {
  const { user, logout, switchTenant } = useAuth();
  const navigate = useNavigate();
  const isAdminScope = isAdminLikeRole(user?.role);
  const isMorador = user?.role === 'MORADOR';

  const [stats, setStats] = useState({
    abertas: 0,
    resolvidas: 0,
    tarefasZelador: 0,
    solicitacoesZeladorAbertas: 0,
    moradores: 0,
    zeladores: 0,
    anuncios: 0,
  });
  const [comunicados, setComunicados] = useState<Comunicado[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessibleTenants, setAccessibleTenants] = useState<Array<{ id: string; nome: string }>>([]);
  const [switchingTenant, setSwitchingTenant] = useState(false);
  const [professionalDashboard, setProfessionalDashboard] = useState<ProfessionalDashboardData | null>(null);
  const [moradorAreas, setMoradorAreas] = useState<AreaComumLazerRecord[]>([]);
  const [loadingMoradorAreas, setLoadingMoradorAreas] = useState(false);
  const portalConfig = usePortalConfig(user?.id, user?.tenantId);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const isProfessionalDashboard = user?.role === 'SINDICO_PROFISSIONAL';
      const requests = await Promise.all([
        api.get('/ocorrencias'),
        api.get('/comunicados'),
        api.get('/anuncios'),
        isProfessionalDashboard ? api.get('/zeladoria/profissional/dashboard') : Promise.resolve(null),
      ]);
      const [resOcorrencias, resComunicados, resAnuncios, resProfessionalDashboard] = requests;

      let totalTarefasZelador = 0;
      let totalSolicitacoesZeladorAbertas = 0;
      if (isAdminScope && !isProfessionalDashboard) {
        try {
          const resTarefasCriadas = await api.get('/zeladoria/tarefas', {
            params: { status: 'CRIADA', page: 1, limit: 1 },
          });
          totalTarefasZelador = Number(resTarefasCriadas?.data?.meta?.total ?? 0);
        } catch (error) {
          console.warn('Não foi possível carregar total de tarefas para zelador:', error);
        }

        try {
          const resSolicitacoes = await api.get('/ouvidoria/solicitacoes-zelador');
          const list = Array.isArray(resSolicitacoes.data) ? resSolicitacoes.data : [];
          totalSolicitacoesZeladorAbertas = list.filter((item: any) => item.status === 'PENDENTE').length;
        } catch (error) {
          console.warn('Não foi possível carregar solicitações do zelador:', error);
        }
      }

      let totalMoradores = 0;
      let totalZeladores = 0;
      if (isAdminScope && !isProfessionalDashboard) {
        const resUsers = await api.get('/users');
        totalMoradores = resUsers.data.filter((u: any) => u.role === 'MORADOR').length;
        totalZeladores = resUsers.data.filter((u: any) => u.role === 'ZELADOR').length;
      }

      if (isProfessionalDashboard && resProfessionalDashboard?.data) {
        setProfessionalDashboard(resProfessionalDashboard.data as ProfessionalDashboardData);
      } else {
        setProfessionalDashboard(null);
      }

      setStats({
        abertas: resOcorrencias.data.filter((o: any) => o.status === 'ABERTO').length,
        resolvidas: resOcorrencias.data.filter((o: any) => o.status === 'RESOLVIDO').length,
        tarefasZelador: totalTarefasZelador,
        solicitacoesZeladorAbertas: totalSolicitacoesZeladorAbertas,
        moradores: totalMoradores,
        zeladores: totalZeladores,
        anuncios: resAnuncios.data.length,
      });
      setComunicados(resComunicados.data.slice(0, 4));
    } catch (error) {
      console.error('Erro ao carregar Dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboardData();
  }, [user?.role, user?.tenantId]);

  useEffect(() => {
    const loadAccessibleTenants = async () => {
      if (!user || !isAdminScope) {
        setAccessibleTenants([]);
        return;
      }

      try {
        const items = await listarCondominiosAcessiveis();
        setAccessibleTenants(items.map((item) => ({ id: item.id, nome: item.nome })));
      } catch (error) {
        console.error('Erro ao carregar condomínios acessíveis:', error);
      }
    };

    void loadAccessibleTenants();
  }, [isAdminScope, user?.id, user?.tenantId]);

  useEffect(() => {
    const loadMoradorAreas = async () => {
      if (!isMorador) {
        setMoradorAreas([]);
        return;
      }

      try {
        setLoadingMoradorAreas(true);
        const response = await LazerService.listarAreasComuns();
        setMoradorAreas(response.data.filter((item) => item.ativo));
      } catch (error) {
        console.error('Erro ao carregar áreas comuns do morador:', error);
        setMoradorAreas([]);
      } finally {
        setLoadingMoradorAreas(false);
      }
    };

    void loadMoradorAreas();
  }, [isMorador, user?.tenantId]);

  const handleSwitchTenant = async (nextTenantId: string) => {
    if (!nextTenantId || nextTenantId === user?.tenantId) return;

    try {
      setSwitchingTenant(true);
      const updatedUser = await switchTenant(nextTenantId);
      setSelectedTenantId(nextTenantId);
      navigate(updatedUser.role === 'SINDICO_PROFISSIONAL' ? '/profissional/dashboard' : '/admin/dashboard', { replace: true });
      window.location.reload();
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível trocar o condomínio ativo.');
    } finally {
      setSwitchingTenant(false);
    }
  };

  const topActionBaseClass =
    'dashboard-top-action inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold leading-tight text-center shadow-sm transition-all';
  const isProfessionalDashboard = user?.role === 'SINDICO_PROFISSIONAL';
  const currentTenantName = accessibleTenants.find((item) => item.id === user?.tenantId)?.nome || user?.tenantId || 'Condomínio ativo';
  const roleLabel = getDashboardRoleLabel(user?.role);
  const heroDescription = getDashboardHeroDescription(user?.role);
  const heroGradientClass = isProfessionalDashboard
    ? 'from-fuchsia-700 via-violet-700 to-slate-900'
    : isAdminScope
      ? 'from-blue-700 via-sky-700 to-slate-900'
      : 'from-teal-700 via-cyan-700 to-slate-900';
  const summaryCards = isProfessionalDashboard
    ? [
        {
          key: 'ocorrencias',
          label: 'Ocorrências',
          value: loading ? '...' : stats.abertas + stats.resolvidas,
          helperText: loading ? 'Carregando resumo...' : `${stats.abertas} abertas • ${stats.resolvidas} resolvidas`,
          icon: Clock,
          iconClass: 'bg-white/10 text-white',
        },
        {
          key: 'condominios',
          label: 'Condomínios na Carteira',
          value: loading ? '...' : professionalDashboard?.summary.totalCondominios ?? accessibleTenants.length,
          helperText: loading ? 'Carregando resumo...' : `${professionalDashboard?.summary.totalPendentes ?? 0} pendências em aberto`,
          icon: Building2,
          iconClass: 'bg-white/10 text-white',
        },
        {
          key: 'anuncios',
          label: 'Anúncios Ativos',
          value: loading ? '...' : stats.anuncios,
          helperText: 'Use Publicidade para publicar ou revisar banners',
          icon: ImageIcon,
          iconClass: 'bg-white/10 text-white',
        },
      ]
    : isAdminScope
      ? [
          {
            key: 'ocorrencias',
            label: 'Ocorrências',
            value: loading ? '...' : stats.abertas + stats.resolvidas,
            helperText: loading ? 'Carregando resumo...' : `${stats.abertas} abertas • ${stats.resolvidas} resolvidas`,
            icon: Clock,
            iconClass: 'bg-orange-50 text-orange-600',
          },
          {
            key: 'moradores',
            label: 'Moradores',
            value: loading ? '...' : stats.moradores,
            helperText: 'Gestão completa disponível no módulo Usuários',
            icon: Users,
            iconClass: 'bg-blue-50 text-blue-600',
          },
          {
            key: 'zeladores',
            label: 'Zeladores',
            value: loading ? '...' : stats.zeladores,
            helperText: 'Acompanhe cadastro e operação pela área Usuários',
            icon: Wrench,
            iconClass: 'bg-violet-50 text-violet-600',
          },
        ]
      : [
          {
            key: 'ocorrencias',
            label: 'Ocorrências',
            value: loading ? '...' : stats.abertas + stats.resolvidas,
            helperText: loading ? 'Carregando resumo...' : `${stats.abertas} abertas • ${stats.resolvidas} resolvidas`,
            icon: Clock,
            iconClass: 'bg-orange-50 text-orange-600',
          },
          {
            key: 'comunicados',
            label: 'Comunicados Ativos',
            value: loading ? '...' : comunicados.length,
            helperText: 'Os avisos mais recentes aparecem logo abaixo no mural',
            icon: Megaphone,
            iconClass: 'bg-blue-50 text-blue-600',
          },
          {
            key: 'anuncios',
            label: 'Classificados',
            value: loading ? '...' : stats.anuncios,
            helperText: 'Entre em Publicidade para navegar pelos anúncios',
            icon: ImageIcon,
            iconClass: 'bg-amber-50 text-amber-600',
          },
        ];
  const moradorPortalShortcuts: MoradorPortalShortcut[] = isMorador
    ? [
        {
          key: 'minha-unidade',
          label: 'Minha Unidade',
          description: 'Veja avisos, registros e tudo o que envolve a sua unidade em um ponto direto.',
          to: '/morador/minha-unidade',
          icon: Home,
          iconClass: 'bg-blue-50 text-blue-700 border-blue-100',
          emphasis: 'primary',
        },
        {
          key: 'reservas',
          label: 'Reservas',
          description: 'Abra o calendário de lazer e confira seus próximos agendamentos.',
          to: '/lazer',
          icon: CalendarClock,
          iconClass: 'bg-emerald-50 text-emerald-700 border-emerald-100',
          emphasis: 'primary',
        },
        {
          key: 'ocorrencias',
          label: 'Central de Ocorrências',
          description: 'Registre um problema do condomínio e acompanhe os chamados em aberto.',
          to: '/ocorrencias',
          icon: AlertCircle,
          iconClass: 'bg-rose-50 text-rose-700 border-rose-100',
          emphasis: 'primary',
        },
        {
          key: 'achados-e-comunidade',
          label: 'Achados e Perdidos',
          description: 'Entre direto no mural da comunidade para itens encontrados, doações e recados.',
          to: '/morador/comunidade',
          icon: MessageCircle,
          iconClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100',
        },
        {
          key: 'piscina',
          label: 'Piscina',
          description: 'Consulte o status atual da piscina e siga para o módulo de lazer.',
          to: '/lazer',
          icon: Droplets,
          iconClass: 'bg-cyan-50 text-cyan-700 border-cyan-100',
        },
        {
          key: 'mural',
          label: 'Mural de Avisos',
          description: 'Leia os comunicados gerais publicados para os moradores do condomínio.',
          to: '/morador/mural',
          icon: Megaphone,
          iconClass: 'bg-orange-50 text-orange-700 border-orange-100',
        },
        {
          key: 'contatos',
          label: 'Contatos',
          description: 'Acesse prestadores, canais úteis e contatos públicos do condomínio.',
          to: '/morador/contatos',
          icon: Phone,
          iconClass: 'bg-teal-50 text-teal-700 border-teal-100',
        },
        {
          key: 'classificados',
          label: 'Classificados',
          description: 'Abra o mural de anúncios e serviços já publicados para os moradores.',
          to: '/anuncios',
          icon: ImageIcon,
          iconClass: 'bg-amber-50 text-amber-700 border-amber-100',
        },
        {
          key: 'ouvidoria',
          label: 'Ouvidoria',
          description: 'Envie sugestões, feedbacks e demandas que precisam de atenção administrativa.',
          to: '/ouvidoria',
          icon: LifeBuoy,
          iconClass: 'bg-sky-50 text-sky-700 border-sky-100',
        },
      ]
    : [];
  const primaryMoradorPortalShortcuts = moradorPortalShortcuts.filter((shortcut) => shortcut.emphasis === 'primary');
  const secondaryMoradorPortalShortcuts = moradorPortalShortcuts.filter((shortcut) => shortcut.emphasis !== 'primary');

  return (
    <div className="app-mobile-shell min-h-screen bg-slate-50 pb-12">
      <nav className="app-mobile-nav bg-white border-b py-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center sticky top-0 z-20 shadow-sm">
        <div className="app-mobile-brand flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-lg shadow-blue-100">
            <LayoutDashboard size={20} />
          </div>
          <span className="font-bold text-slate-800 text-xl tracking-tight">Condo TDS</span>
        </div>
        <div className="app-mobile-actions flex flex-col items-stretch gap-2 sm:items-end">
          <button
            onClick={logout}
            className="app-logout-button flex items-center justify-center gap-2 text-sm font-bold text-red-500 hover:bg-red-50 px-4 py-2 rounded-xl transition-all"
          >
            <LogOut size={18} /> Sair
          </button>
          {FEATURE_THEME_TOGGLE && <ThemeToggle />}
        </div>
      </nav>

      <main className="app-mobile-main p-4 sm:p-6 md:p-10 max-w-6xl mx-auto">
        <header className={`mb-8 overflow-hidden rounded-[2.8rem] bg-gradient-to-br ${heroGradientClass} p-6 md:p-8 text-white shadow-xl`}>
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-white/90">
                <LayoutDashboard size={14} />
                {roleLabel}
              </div>
              <h1 className="mt-4 text-2xl md:text-4xl font-black tracking-tight leading-tight">
                Olá, {user?.nome?.split(' ')[0]}
              </h1>
              <p className="mt-3 max-w-2xl text-sm md:text-base leading-relaxed text-white/80">
                {heroDescription}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white/90">
                  Contexto ativo: {currentTenantName}
                </span>
                {user?.role === 'SINDICO_PROFISSIONAL' && (
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white/90">
                    Carteira profissional
                  </span>
                )}
                {isAdminScope && !isProfessionalDashboard && (
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white/90">
                    Operação local do condomínio
                  </span>
                )}
              </div>
            </div>

            <div className="w-full xl:max-w-[520px]">
              <div className="mb-3">
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-white/70">Ações rápidas</p>
                <p className="mt-1 text-xs text-white/75">
                  Entradas prioritárias para o que normalmente exige resposta imediata.
                </p>
              </div>
              <div
                className={`grid gap-2 sm:gap-3 ${
                  isAdminScope
                    ? `grid-cols-1 sm:grid-cols-2 ${FEATURE_ESTOQUE_MODULE ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`
                    : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {isAdminScope && (
                  <Link
                    to="/admin/usuarios"
                    className={`${topActionBaseClass} border-white/15 bg-white text-slate-800 hover:bg-slate-100`}
                  >
                    <Users size={15} className="shrink-0" />
                    <span>Usuários</span>
                  </Link>
                )}
                {isAdminScope && (
                  <Link
                    to="/admin/solicitacoes"
                    className={`${topActionBaseClass} border-white/15 bg-amber-300 text-amber-950 hover:bg-amber-200`}
                  >
                    <ClipboardList size={15} className="shrink-0" />
                    <span>Solicitações</span>
                  </Link>
                )}
                {isAdminScope && FEATURE_ESTOQUE_MODULE && (
                  <Link
                    to="/admin/estoque"
                    className={`${topActionBaseClass} border-white/15 bg-violet-200 text-violet-950 hover:bg-violet-100`}
                  >
                    <PackageOpen size={15} className="shrink-0" />
                    <span>Estoque</span>
                  </Link>
                )}
                <Link
                  to="/ouvidoria"
                  className={`${topActionBaseClass} border-white/15 bg-cyan-200 text-cyan-950 hover:bg-cyan-100`}
                >
                  <LifeBuoy size={15} className="shrink-0" />
                  <span>Ouvidoria</span>
                </Link>
              </div>
            </div>
          </div>
        </header>

        {user?.role === 'SINDICO_PROFISSIONAL' && accessibleTenants.length > 1 && (
          <section className="mb-6 rounded-3xl border border-fuchsia-200 bg-fuchsia-50 p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-sm font-black uppercase tracking-[0.2em] text-fuchsia-700">Carteira de Condomínios</h2>
                <p className="mt-1 text-sm text-fuchsia-900">
                  Troque o contexto operacional sem sair da conta profissional.
                </p>
              </div>
              <select
                value={user?.tenantId || ''}
                disabled={switchingTenant}
                onChange={(event) => void handleSwitchTenant(event.target.value)}
                className="w-full min-w-0 rounded-2xl border border-fuchsia-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100 disabled:opacity-70 md:w-auto md:min-w-[260px]"
              >
                {accessibleTenants.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>
          </section>
        )}

        {FEATURE_WEATHER_WIDGET && user?.role === 'MORADOR' && <WeatherClockWidget className="mb-8" />}

        {isMorador && (
          <section className="mb-8 rounded-[2.5rem] border border-teal-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-teal-600">Portal Principal</p>
                <h2 className="text-xl font-black tracking-tight text-slate-800">Entradas diretas para tudo o que o morador usa</h2>
                <p className="text-sm text-slate-500">
                  A tela inicial agora funciona como portal do morador, com acesso rápido aos módulos principais e aos blocos mais usados de `Meu Condomínio`.
                </p>
              </div>
              <Link
                to="/meu-condominio"
                className="inline-flex items-center justify-center rounded-2xl bg-teal-700 px-4 py-2 text-xs font-black uppercase text-white transition hover:bg-teal-800"
              >
                Abrir Meu Condomínio
              </Link>
            </div>

            <div className="mb-4">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Favoritos do dia</p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {primaryMoradorPortalShortcuts.map((shortcut) => {
                const Icon = shortcut.icon;

                return (
                  <Link
                    key={shortcut.key}
                    to={shortcut.to}
                    className="group rounded-[2rem] border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className={`rounded-2xl border p-3 ${shortcut.iconClass}`}>
                        <Icon size={22} />
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
                        Prioridade
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-black text-slate-800">{shortcut.label}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">{shortcut.description}</p>
                  </Link>
                );
              })}
            </div>

            <div className="mb-4 mt-6">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Mais acessos</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {secondaryMoradorPortalShortcuts.map((shortcut) => {
                const Icon = shortcut.icon;

                return (
                  <Link
                    key={shortcut.key}
                    to={shortcut.to}
                    className="group rounded-3xl border border-slate-200 bg-slate-50 p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className={`rounded-2xl border p-3 ${shortcut.iconClass}`}>
                        <Icon size={20} />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                        Acessar
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-black text-slate-800">{shortcut.label}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">{shortcut.description}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {isMorador && (
          <section className="mb-8 rounded-[2.5rem] border border-cyan-100 bg-cyan-50/60 p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-700">Áreas Cadastradas</p>
                <h2 className="text-xl font-black tracking-tight text-slate-800">Botões dinâmicos para as áreas liberadas pelo síndico</h2>
                <p className="text-sm text-slate-500">
                  Cada área cadastrada aparece aqui como entrada rápida para o módulo de lazer já focado no espaço escolhido.
                </p>
              </div>
              <Link
                to="/lazer"
                className="inline-flex items-center justify-center rounded-2xl bg-cyan-700 px-4 py-2 text-xs font-black uppercase text-white transition hover:bg-cyan-800"
              >
                Ver todas no lazer
              </Link>
            </div>

            {loadingMoradorAreas ? (
              <div className="rounded-3xl border border-dashed border-cyan-200 bg-white/80 px-4 py-8 text-center text-sm text-slate-500">
                Carregando áreas comuns liberadas para o condomínio...
              </div>
            ) : moradorAreas.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-cyan-200 bg-white/80 px-4 py-8 text-center text-sm text-slate-500">
                Nenhuma área comum ativa foi cadastrada pelo síndico até o momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {moradorAreas.map((area) => (
                  <Link
                    key={area.id}
                    to={`/lazer?area=${encodeURIComponent(area.id)}`}
                    className="group rounded-3xl border border-cyan-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="rounded-2xl border border-cyan-100 bg-cyan-50 p-3 text-cyan-700">
                        <Shapes size={20} />
                      </div>
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-700">
                        Ativa
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-black text-slate-800">{area.nome}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">
                      {area.descricao?.trim()
                        || (areaAllowsReservation(area)
                          ? 'Abrir agenda, disponibilidade e reserva desta área comum.'
                          : 'Abrir informações, regras de uso e disponibilidade desta área comum.')}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-cyan-100 px-3 py-1 text-[10px] font-black uppercase text-cyan-700">
                        {AREA_COMUM_TYPE_LABELS[area.tipo]}
                      </span>
                      <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${areaAllowsReservation(area) ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {areaAllowsReservation(area) ? 'Com reserva' : 'Informativa'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {isProfessionalDashboard && professionalDashboard && (
          <section className="mb-8 rounded-[2.5rem] border border-fuchsia-100 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col gap-2">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-fuchsia-600">
                Visão consolidada da carteira
              </p>
              <h2 className="text-xl font-black tracking-tight text-slate-800">
                Métricas e tarefas concluídas da zeladoria por condomínio
              </h2>
              <p className="text-sm text-slate-500">
                Acompanhe o desempenho dos zeladores em todos os condomínios vinculados à sua carteira.
              </p>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-fuchsia-100 bg-fuchsia-50 p-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-fuchsia-500">Condomínios</p>
                <h3 className="mt-2 text-2xl font-black text-slate-800">{professionalDashboard.summary.totalCondominios}</h3>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500">Zeladores</p>
                <h3 className="mt-2 text-2xl font-black text-slate-800">{professionalDashboard.summary.totalZeladores}</h3>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500">Concluídas</p>
                <h3 className="mt-2 text-2xl font-black text-slate-800">{professionalDashboard.summary.totalConcluidas}</h3>
              </div>
              <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500">Pendentes</p>
                <h3 className="mt-2 text-2xl font-black text-slate-800">{professionalDashboard.summary.totalPendentes}</h3>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {professionalDashboard.condominios.map((condominio) => (
                <article key={condominio.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-black text-slate-800">{condominio.nome}</h3>
                      <p className="text-xs text-slate-500">
                        {condominio.dominio || `${condominio.slug}.techuser.com.br`}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] ${
                        condominio.ativo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {condominio.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>

                  <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-white p-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Zeladores</p>
                      <p className="mt-2 text-xl font-black text-slate-800">{condominio.totalZeladores}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Concluídas</p>
                      <p className="mt-2 text-xl font-black text-slate-800">{condominio.totalConcluidas}</p>
                    </div>
                    <div className="rounded-2xl bg-white p-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Pendentes</p>
                      <p className="mt-2 text-xl font-black text-slate-800">{condominio.totalPendentes}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {condominio.zeladores.length > 0 ? (
                      condominio.zeladores.map((zelador) => (
                        <div key={zelador.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <h4 className="text-sm font-black text-slate-800">{zelador.nome}</h4>
                              <p className="text-xs text-slate-500">
                                {zelador.ultimaConclusaoAt
                                  ? `Última conclusão em ${new Date(zelador.ultimaConclusaoAt).toLocaleString('pt-BR')}`
                                  : 'Sem conclusão registrada'}
                              </p>
                            </div>
                            <span className="rounded-full bg-blue-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-blue-700">
                              {zelador.totalConcluidas} concluídas
                            </span>
                          </div>

                          <div className="mt-3 space-y-2">
                            {zelador.tarefasConcluidas.length > 0 ? (
                              zelador.tarefasConcluidas.map((task) => (
                                <div key={task.id} className="rounded-xl bg-slate-50 px-3 py-2">
                                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                                    <div>
                                      <p className="text-sm font-bold text-slate-700">{task.titulo}</p>
                                      <p className="text-xs text-slate-500">
                                        {task.local || 'Local não informado'} • {new Date(task.finishedAt).toLocaleString('pt-BR')}
                                      </p>
                                    </div>
                                    <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">
                                      {task.prioridade}
                                    </span>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-400">Nenhuma tarefa concluída registrada para este zelador.</p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-400">
                        Nenhum zelador vinculado a este condomínio.
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="mb-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Indicadores do Painel</p>
              <h2 className="mt-1 text-lg font-black text-slate-800">Leitura rápida sem disputar espaço com os atalhos</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.key}
                  className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">{card.label}</p>
                      <h3 className="mt-3 text-2xl font-black leading-none text-slate-800 sm:text-3xl">{card.value}</h3>
                      {card.helperText && (
                        <p className="mt-3 text-xs font-bold text-slate-400">{card.helperText}</p>
                      )}
                    </div>
                    <div className={`dashboard-icon-chip rounded-2xl p-3 ${card.iconClass}`}>
                      <Icon size={20} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-8">
          <section className="rounded-[2.5rem] border border-slate-100 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Megaphone size={20} className="text-blue-600" /> Mural de Avisos
              </h3>
              {isAdminScope && (
                <Link to="/admin/comunicados" className="text-[10px] font-black text-blue-600 hover:underline uppercase">
                  Gerenciar
                </Link>
              )}
            </div>
            <div className="space-y-4">
              {comunicados.length > 0 ? (
                comunicados.map((aviso) => (
                  <div key={aviso.id} className={`p-4 rounded-2xl border-l-4 ${comunicadoTypeClass(aviso.tipo)}`}>
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <h4 className="font-bold text-slate-800 text-sm">{aviso.titulo}</h4>
                      <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-full ${statusClass(aviso.status)}`}>
                        {aviso.status || 'ATIVO'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed whitespace-pre-line">{aviso.conteudo}</p>
                    <p className="text-[10px] text-slate-400 mt-2">
                      Publicado em {new Date(aviso.createdAt).toLocaleString('pt-BR')}
                    </p>
                    {aviso.status === 'FECHADO' && aviso.removeAfterAt && (
                      <p className="text-[10px] text-slate-400">
                        Remoção automática em {new Date(aviso.removeAfterAt).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-10 italic text-slate-400 text-sm">Nenhum comunicado ativo.</div>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-5">
            <div className="relative overflow-hidden rounded-[2.2rem] bg-amber-300 p-5 text-amber-950 shadow-lg shadow-amber-100">
              <div className="relative z-10">
                <h2 className="text-lg font-black mb-1.5">Central de Ocorrências</h2>
                <p className="text-amber-900 text-xs mb-4 leading-relaxed">
                  {user?.role === 'MORADOR'
                    ? 'Registre aqui ocorrências do condomínio'
                    : 'Visualize e responda os relatos feitos pelos moradores'}
                </p>
                <Link
                  to="/ocorrencias"
                  className="inline-flex items-center gap-1.5 bg-amber-900 text-amber-50 px-4 py-2 rounded-lg font-bold text-xs hover:bg-amber-950 transition-all"
                >
                  Acessar Central <ArrowRight size={14} />
                </Link>
              </div>
              <AlertCircle size={92} className="absolute -bottom-6 -right-6 text-amber-800/25 rotate-12" />
            </div>

            <div className="rounded-[2.5rem] border border-slate-100 bg-white p-5 sm:p-6">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <ImageIcon size={14} /> Publicidade
              </h3>
              <div className="grid grid-cols-2 gap-4 sm:flex sm:gap-6">
                <Link to="/anuncios" className="flex flex-col items-center gap-2 group">
                  <div className="dashboard-icon-chip w-12 h-12 bg-orange-50 border border-orange-100 rounded-2xl flex items-center justify-center text-orange-600 shadow-sm group-hover:bg-orange-600 group-hover:text-white transition-all">
                    <ImageIcon size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Classificados</span>
                </Link>

                {isAdminScope && (
                  <Link to="/admin/anuncios" className="flex flex-col items-center gap-2 group">
                    <div className="dashboard-icon-chip w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <Settings size={20} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Gerenciar</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="rounded-[2.5rem] border border-slate-100 bg-white p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  {isAdminScope ? <Settings size={14} /> : <Home size={14} />} {isAdminScope ? 'Módulos do Condomínio' : 'Meu Condomínio'}
                </h3>
                <p className="mt-2 text-xs text-slate-500">
                  {isAdminScope
                    ? 'Navegação completa para gestão, operação e configuração do condomínio.'
                    : 'Acesse os módulos principais do portal do morador em um só lugar.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {isAdminScope ? (
                  <>
                    {FEATURE_CAMERA_MODULE && (
                      <Link to="/cameras" className="flex min-w-0 flex-col items-center gap-2 group">
                        <div className="dashboard-icon-chip w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all">
                          <Camera size={20} />
                        </div>
                        <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Câmeras</span>
                      </Link>
                    )}

                    <Link to="/zeladoria" className="flex min-w-0 flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                        <Wrench size={20} />
                      </div>
                      <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Zeladoria</span>
                    </Link>

                    <Link to="/admin/servicos-agendados" className="flex min-w-0 flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-all">
                        <CalendarClock size={20} />
                      </div>
                      <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Serviços Agendados</span>
                    </Link>

                    <Link to="/lazer" className="flex min-w-0 flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-cyan-50 border border-cyan-100 rounded-2xl flex items-center justify-center text-cyan-700 shadow-sm group-hover:bg-cyan-600 group-hover:text-white transition-all">
                        <Droplets size={20} />
                      </div>
                      <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Lazer</span>
                    </Link>

                    <Link to="/admin/condominio" className="flex min-w-0 flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-700 shadow-sm group-hover:bg-slate-800 group-hover:text-white transition-all">
                        <Building2 size={20} />
                      </div>
                      <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Condomínio</span>
                    </Link>

                    <Link to="/admin/telefones-uteis" className="flex min-w-0 flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-700 shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-all">
                        <Phone size={20} />
                      </div>
                      <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Contatos e Links</span>
                    </Link>
                  </>
                ) : (
                  <>
                    {FEATURE_CAMERA_MODULE && (
                      <Link to="/cameras" className="flex min-w-0 flex-col items-center gap-2 group">
                        <div className="dashboard-icon-chip w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all">
                          <Camera size={20} />
                        </div>
                        <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Câmeras Principais</span>
                      </Link>
                    )}

                    <Link to="/meu-condominio" className="flex min-w-0 flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-teal-50 border border-teal-100 rounded-2xl flex items-center justify-center text-teal-600 shadow-sm group-hover:bg-teal-600 group-hover:text-white transition-all">
                        <Megaphone size={20} />
                      </div>
                      <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Meu Condomínio</span>
                    </Link>

                    <Link to="/lazer" className="flex min-w-0 flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-cyan-50 border border-cyan-100 rounded-2xl flex items-center justify-center text-cyan-700 shadow-sm group-hover:bg-cyan-600 group-hover:text-white transition-all">
                        <Droplets size={20} />
                      </div>
                      <span className="text-center text-[10px] font-bold leading-tight text-slate-500 uppercase">Piscina e Reservas</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </section>
        </div>

        {user?.role === 'MORADOR' && <PortalSupportPanel portalConfig={portalConfig} audience="MORADOR" />}
      </main>
    </div>
  );
};
