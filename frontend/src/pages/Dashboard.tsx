import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Camera,
  CalendarClock,
  ClipboardList,
  CheckCircle,
  Clock,
  Droplets,
  FileText,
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
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { ThemeToggle } from '../components/ThemeToggle';
import { WeatherClockWidget } from '../components/WeatherClockWidget';
import {
  FEATURE_CAMERA_MODULE,
  FEATURE_ESTOQUE_MODULE,
  FEATURE_THEME_TOGGLE,
  FEATURE_WEATHER_WIDGET,
} from '../utils/features';
import { listarCondominiosAcessiveis, setSelectedTenantId } from '../services/condominios';
import { isAdminLikeRole } from '../utils/access';
import { TelefoneUtil, TelefonesUteisService } from '../services/telefonesUteis';
import { buildPortalConfig, getPortalConfigFallback, PortalConfig } from '../utils/portalConfig';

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

function onlyDigits(value: string) {
  return value.replace(/\D/g, '');
}

function resolveWhatsappHref(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://wa.me/${onlyDigits(trimmed)}`;
}

function comunicadoTypeClass(tipo: string) {
  if (tipo === 'URGENTE') return 'border-red-500 bg-red-50';
  if (tipo === 'MANUTENCAO') return 'border-amber-500 bg-amber-50';
  return 'border-blue-500 bg-blue-50';
}

function statusClass(status?: string) {
  if (status === 'FECHADO') return 'bg-slate-100 text-slate-600';
  return 'bg-green-100 text-green-700';
}

export const Dashboard = () => {
  const { user, logout, switchTenant } = useAuth();
  const navigate = useNavigate();
  const isAdminScope = isAdminLikeRole(user?.role);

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
  const [portalConfig, setPortalConfig] = useState<PortalConfig>(() => getPortalConfigFallback());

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
    const loadPortalConfig = async () => {
      if (!user) {
        setPortalConfig(getPortalConfigFallback());
        return;
      }

      try {
        const response = await TelefonesUteisService.listar();
        const items = Array.isArray(response.data) ? (response.data as TelefoneUtil[]) : [];
        setPortalConfig(buildPortalConfig(items));
      } catch (error) {
        console.error('Erro ao carregar configuração pública do condomínio:', error);
        setPortalConfig(getPortalConfigFallback());
      }
    };

    void loadPortalConfig();
  }, [user?.id, user?.tenantId]);

  const hasPublicUtilityContent =
    portalConfig.reportPhones.length > 0 ||
    portalConfig.emergencyPhones.length > 0 ||
    portalConfig.usefulLinks.length > 0;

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

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-lg shadow-blue-100">
            <LayoutDashboard size={20} />
          </div>
          <span className="font-bold text-slate-800 text-xl tracking-tight">Condo TDS</span>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            onClick={logout}
            className="app-logout-button flex items-center gap-2 text-sm font-bold text-red-500 hover:bg-red-50 px-4 py-2 rounded-xl transition-all"
          >
            <LogOut size={18} /> Sair
          </button>
          {FEATURE_THEME_TOGGLE && <ThemeToggle />}
        </div>
      </nav>

      <main className="p-6 md:p-10 max-w-6xl mx-auto">
        <header className="mb-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="max-w-xl">
            <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-tight">
              Olá, {user?.nome?.split(' ')[0]}
            </h1>
            <p className="text-slate-500 text-sm font-medium mt-1">
              Bem-vindo ao painel de{' '}
              {user?.role === 'SINDICO_PROFISSIONAL'
                ? 'Administrativo'
                : user?.role === 'ADMIN'
                  ? 'Administração'
                  : 'Morador'}
            </p>
            {user?.role === 'SINDICO_PROFISSIONAL' && (
              <p className="mt-2 text-xs font-semibold text-fuchsia-700">
                Condomínio ativo: {accessibleTenants.find((item) => item.id === user?.tenantId)?.nome || user?.tenantId}
              </p>
            )}
          </div>
          <div
            className={`grid w-full gap-2 sm:gap-3 ${
              isAdminScope
                ? `grid-cols-1 sm:grid-cols-2 ${FEATURE_ESTOQUE_MODULE ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} lg:w-auto`
                : 'grid-cols-1 lg:w-auto'
            }`}
          >
            {isAdminScope && (
              <Link
                to="/admin/usuarios"
                className={`${topActionBaseClass} bg-blue-600 text-white border-blue-600 hover:bg-blue-700`}
              >
                <Users size={15} className="shrink-0" />
                <span>Criar Usuários</span>
              </Link>
            )}
            {isAdminScope && (
              <Link
                to="/admin/solicitacoes"
                className={`${topActionBaseClass} bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200`}
              >
                <ClipboardList size={15} className="shrink-0" />
                <span>Central de Solicitações</span>
              </Link>
            )}
            {isAdminScope && FEATURE_ESTOQUE_MODULE && (
              <Link
                to="/admin/estoque"
                className={`${topActionBaseClass} bg-violet-100 text-violet-800 border-violet-300 hover:bg-violet-200`}
              >
                <PackageOpen size={15} className="shrink-0 text-violet-700" />
                <span>Estoque</span>
              </Link>
            )}
            <Link
              to="/ouvidoria"
              className={`${topActionBaseClass} bg-sky-100 text-sky-800 border-sky-300 hover:bg-sky-200`}
            >
              <LifeBuoy size={15} className="shrink-0 text-sky-700" />
              <span>Ouvidoria / Sugestões</span>
            </Link>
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
                className="min-w-[260px] rounded-2xl border border-fuchsia-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100 disabled:opacity-70"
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

        {FEATURE_WEATHER_WIDGET && <WeatherClockWidget className="mb-8" />}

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

                  <div className="mb-4 grid grid-cols-3 gap-3">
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div
            onClick={() => navigate('/ocorrencias')}
            className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
          >
            <div className="dashboard-icon-chip p-2.5 bg-orange-50 rounded-xl text-orange-600">
              <Clock size={20} />
            </div>
            <div className="flex flex-col">
              <p className="text-slate-400 text-[10px] font-black tracking-wide leading-tight">Solicitações Abertas</p>
              <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.abertas}</h2>
            </div>
          </div>

          <div
            onClick={() => navigate('/ocorrencias')}
            className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
          >
            <div className="dashboard-icon-chip p-2.5 bg-green-50 rounded-xl text-green-600">
              <CheckCircle size={20} />
            </div>
            <div className="flex flex-col">
              <p className="text-slate-400 text-[10px] font-black tracking-wide leading-tight">Solicitações Resolvidas</p>
              <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.resolvidas}</h2>
            </div>
          </div>

          {isAdminScope && (
            <div
              onClick={() => navigate('/admin/usuarios?perfil=MORADOR')}
              className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
            >
              <div className="dashboard-icon-chip p-2.5 bg-blue-50 rounded-xl text-blue-600">
                <Users size={20} />
              </div>
              <div className="flex flex-col">
                <p className="text-slate-400 text-[10px] font-black tracking-wide leading-tight">Lista de Moradores</p>
                <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.moradores}</h2>
              </div>
            </div>
          )}

          {isAdminScope && (
            <div
              onClick={() => navigate('/admin/usuarios?perfil=ZELADOR')}
              className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
            >
              <div className="dashboard-icon-chip p-2.5 bg-violet-50 rounded-xl text-violet-600">
                <Wrench size={20} />
              </div>
              <div className="flex flex-col">
                <p className="text-slate-400 text-[10px] font-black tracking-wide leading-tight">Tarefas de Zeladores</p>
                <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.zeladores}</h2>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
            <div className="flex justify-between items-center mb-6">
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
            <div className="bg-amber-300 rounded-[2.2rem] p-5 text-amber-950 shadow-lg shadow-amber-100 relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-lg font-black mb-1.5">Central de Ocorrências</h2>
                <p className="text-amber-900 text-xs mb-4 leading-relaxed">
                  {user?.role === 'MORADOR'
                    ? 'Registre aqui ocorrências do condomínio'
                    : 'Visualize e responda os reportes feito pelos moradores'}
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

            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <ImageIcon size={14} /> Publicidade
              </h3>
              <div className="flex gap-6">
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

            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                {isAdminScope ? <Settings size={14} /> : <Home size={14} />} {isAdminScope ? 'Serviços do Condomínio' : 'Meu Apartamento'}
              </h3>
              <div className="flex gap-6">
                {isAdminScope ? (
                  <>
                    {FEATURE_CAMERA_MODULE && (
                      <Link to="/cameras" className="flex flex-col items-center gap-2 group">
                        <div className="dashboard-icon-chip w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all">
                          <Camera size={20} />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Câmeras</span>
                      </Link>
                    )}

                    <Link to="/zeladoria" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                        <Wrench size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Zeladoria</span>
                    </Link>

                    <Link to="/zeladoria" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-violet-50 border border-violet-100 rounded-2xl flex items-center justify-center text-violet-600 shadow-sm group-hover:bg-violet-600 group-hover:text-white transition-all">
                        <ClipboardList size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Criar Rotina</span>
                    </Link>

                    <Link to="/admin/servicos-agendados" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-all">
                        <CalendarClock size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Serviços Agendados</span>
                    </Link>

                    <Link to="/lazer" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-cyan-50 border border-cyan-100 rounded-2xl flex items-center justify-center text-cyan-700 shadow-sm group-hover:bg-cyan-600 group-hover:text-white transition-all">
                        <Droplets size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Lazer</span>
                    </Link>

                    <Link to="/admin/condominio" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-700 shadow-sm group-hover:bg-slate-800 group-hover:text-white transition-all">
                        <Building2 size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Condomínio</span>
                    </Link>

                    <Link to="/admin/telefones-uteis" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-700 shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-all">
                        <Phone size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Contatos e Links</span>
                    </Link>
                  </>
                ) : (
                  <>
                    {FEATURE_CAMERA_MODULE && (
                      <Link to="/cameras" className="flex flex-col items-center gap-2 group">
                        <div className="dashboard-icon-chip w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all">
                          <Camera size={20} />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Câmeras Principais</span>
                      </Link>
                    )}

                    <Link to="/morador/avisos" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-teal-50 border border-teal-100 rounded-2xl flex items-center justify-center text-teal-600 shadow-sm group-hover:bg-teal-600 group-hover:text-white transition-all">
                        <Megaphone size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Avisos do Morador</span>
                    </Link>

                    <Link to="/lazer" className="flex flex-col items-center gap-2 group">
                      <div className="dashboard-icon-chip w-12 h-12 bg-cyan-50 border border-cyan-100 rounded-2xl flex items-center justify-center text-cyan-700 shadow-sm group-hover:bg-cyan-600 group-hover:text-white transition-all">
                        <Droplets size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Piscina e Reservas</span>
                    </Link>
                    {portalConfig.billingLink && (
                      <a
                        href={portalConfig.billingLink.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-col items-center gap-2 group"
                      >
                        <div className="dashboard-icon-chip w-12 h-12 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:border-blue-500 group-hover:shadow-md transition-all">
                          <FileText size={20} />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          {portalConfig.billingLink.label}
                        </span>
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        </div>

        {user?.role === 'MORADOR' && portalConfig.whatsappChannels.length > 0 && (
          <section className="mt-8">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 px-2">
              <Phone size={14} className="text-blue-600" /> Canais de Contato
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {portalConfig.whatsappChannels.map((canal) => (
                <a
                  key={canal.label}
                  href={resolveWhatsappHref(canal.value)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:border-green-500 transition-all group"
                >
                  <div className="bg-green-100 p-2 rounded-xl text-green-600 group-hover:bg-green-600 group-hover:text-white transition-colors">
                    <MessageCircle size={20} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black text-slate-400 uppercase">WhatsApp</span>
                    <span className="text-xs font-bold text-slate-700">{canal.label}</span>
                    {canal.subtitle && <span className="text-[11px] text-slate-500">{canal.subtitle}</span>}
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {user?.role === 'MORADOR' && hasPublicUtilityContent && (
          <section className="mt-8 rounded-3xl border border-slate-200 bg-slate-100/70 p-4 md:p-5">
            <div className="mb-4">
              <h3 className="text-[11px] font-black text-slate-700 uppercase tracking-[0.2em] flex items-center gap-2">
                <ShieldCheck size={14} className="text-red-600" /> Utilidade Pública
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">
                Dados públicos configuráveis por condomínio para contatos, emergências e links de serviço.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                <h4 className="text-sm font-black text-slate-800 mb-3">Disk Denúncias</h4>
                <div className="space-y-2">
                  {portalConfig.reportPhones.length === 0 && (
                    <p className="text-xs text-slate-500">Nenhum contato público configurado.</p>
                  )}
                  {portalConfig.reportPhones.map((item) => (
                    <a
                      key={item.label}
                      href={`tel:${onlyDigits(item.value)}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 hover:bg-amber-100 transition-all"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-700">{item.label}</p>
                        <p className="text-[11px] text-slate-500">{item.subtitle || item.value}</p>
                      </div>
                      <AlertCircle size={16} className="text-amber-600" />
                    </a>
                  ))}
                </div>
              </article>

              <article className="bg-red-50 border border-red-200 rounded-3xl p-3 shadow-sm">
                <h4 className="text-xs font-black text-red-700 mb-2">Contatos de Emergência</h4>
                <div className="space-y-1.5">
                  {portalConfig.emergencyPhones.length === 0 && (
                    <p className="rounded-md bg-white px-2 py-2 text-[11px] text-slate-500">
                      Nenhum contato de emergência configurado.
                    </p>
                  )}
                  {portalConfig.emergencyPhones.map((item) => (
                    <a
                      key={item.label}
                      href={`tel:${onlyDigits(item.value)}`}
                      className="flex items-center justify-between gap-1.5 rounded-md border border-red-200 bg-white px-2 py-1.5 hover:bg-red-50 transition-all"
                    >
                      <div>
                        <p className="text-[10px] font-bold text-slate-700 leading-tight">{item.label}</p>
                        <p className="text-[9px] text-slate-500 leading-tight">{item.subtitle || item.value}</p>
                      </div>
                      <span className="text-[9px] font-black text-red-600 uppercase border border-red-200 rounded px-1.5 py-0.5">
                        Ligar
                      </span>
                    </a>
                  ))}
                </div>
              </article>

              <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                <h4 className="text-sm font-black text-slate-800 mb-2">Links Úteis</h4>
                <p className="text-[11px] text-slate-500 mb-3">
                  Serviços e referências públicas configuradas para o condomínio ativo.
                </p>
                <div className="space-y-2">
                  {portalConfig.usefulLinks.length === 0 && (
                    <p className="text-xs text-slate-500">Nenhum link útil configurado.</p>
                  )}
                  {portalConfig.usefulLinks.map((item) => (
                    <a
                      key={item.label}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 hover:bg-blue-100 transition-all"
                    >
                      <span className="text-xs font-bold text-slate-700">
                        {item.label}
                        {item.subtitle ? ` · ${item.subtitle}` : ''}
                      </span>
                      <ArrowRight size={14} className="text-blue-600" />
                    </a>
                  ))}
                </div>
              </article>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
