import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { AlertCircle, Bell, Building2, CalendarDays, ClipboardList, Droplets, LifeBuoy, LogOut, PackagePlus, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PortalSupportPanel } from '../components/PortalSupportPanel';
import { ThemeToggle } from '../components/ThemeToggle';
import { WeatherClockWidget } from '../components/WeatherClockWidget';
import api from '../services/api';
import { LazerService, PiscinaStatusRecord } from '../services/lazer';
import { FEATURE_ESTOQUE_MODULE, FEATURE_THEME_TOGGLE, FEATURE_WEATHER_WIDGET } from '../utils/features';
import { usePortalConfig } from '../hooks/usePortalConfig';

type CondominioAtual = {
  id: string;
  nome: string;
  slug: string;
  dominio?: string | null;
  ativo: boolean;
};

export const ZeladorDashboard = () => {
  const { user, logout } = useAuth();
  const portalConfig = usePortalConfig(user?.id, user?.tenantId);
  const [condominio, setCondominio] = useState<CondominioAtual | null>(null);
  const [poolStatus, setPoolStatus] = useState<PiscinaStatusRecord | null>(null);
  const [loadingContext, setLoadingContext] = useState(true);

  useEffect(() => {
    const loadContext = async () => {
      try {
        setLoadingContext(true);
        const [condominioRes, poolRes] = await Promise.all([
          api.get<CondominioAtual>('/condominios/current'),
          LazerService.obterStatusPiscina(),
        ]);
        setCondominio(condominioRes.data);
        setPoolStatus(poolRes.data);
      } catch (error) {
        console.error('Erro ao carregar contexto do zelador:', error);
        setCondominio(null);
        setPoolStatus(null);
      } finally {
        setLoadingContext(false);
      }
    };

    void loadContext();
  }, [user?.tenantId]);

  const supportCount =
    portalConfig.whatsappChannels.length +
    portalConfig.reportPhones.length +
    portalConfig.emergencyPhones.length +
    portalConfig.usefulLinks.length;

  return (
    <div className="app-mobile-shell min-h-screen bg-slate-50 pb-10">
      <nav className="app-mobile-nav bg-white border-b py-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center sticky top-0 z-20 shadow-sm">
        <div className="app-mobile-brand flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-lg shadow-blue-100">
            <Wrench size={20} />
          </div>
          <span className="font-bold text-slate-800 text-xl tracking-tight">Portal Zelador</span>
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

      <main className="app-mobile-main p-4 sm:p-6 md:p-10 max-w-4xl mx-auto">
        <header className="mb-8 overflow-hidden rounded-[2.8rem] bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-6 md:p-8 text-white shadow-xl">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-white/90">
                <Wrench size={14} />
                Operação de Zeladoria
              </div>
              <h1 className="mt-4 text-2xl md:text-4xl font-black tracking-tight leading-tight">
                Olá, {user?.nome?.split(' ')[0]}
              </h1>
              <p className="mt-3 max-w-2xl text-sm md:text-base leading-relaxed text-white/80">
                Organize a rotina diária, acompanhe o status do condomínio e responda rápido ao que chega da administração e dos moradores.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white/90">
                  {loadingContext ? 'Carregando condomínio...' : condominio?.nome || user?.tenantId || 'Condomínio ativo'}
                </span>
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white/90">
                  Piscina: {loadingContext ? '...' : poolStatus?.statusLabel || 'Sem status'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Condomínio</p>
                <p className="mt-2 text-sm font-black">{condominio?.slug || user?.tenantId || 'Ativo'}</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Piscina</p>
                <p className="mt-2 text-sm font-black">{loadingContext ? '...' : poolStatus?.statusLabel || 'Sem status'}</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Suporte</p>
                <p className="mt-2 text-sm font-black">{supportCount} canais</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Fluxos</p>
                <p className="mt-2 text-sm font-black">{FEATURE_ESTOQUE_MODULE ? '5 módulos' : '4 módulos'}</p>
              </div>
            </div>
          </div>
        </header>

        {FEATURE_WEATHER_WIDGET && <WeatherClockWidget className="mb-8" />}

        <section className="mb-8">
          <div className="mb-4">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Leitura Rápida</p>
            <h2 className="mt-1 text-lg font-black text-slate-800">Contexto operacional do turno</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Condomínio ativo</p>
                    <h3 className="mt-3 text-lg font-black leading-tight text-slate-800 sm:text-xl">
                    {loadingContext ? 'Carregando...' : condominio?.nome || 'Condomínio não identificado'}
                  </h3>
                </div>
                <div className="dashboard-icon-chip rounded-2xl bg-emerald-50 p-3 text-emerald-600">
                  <Building2 size={20} />
                </div>
              </div>
            </article>

            <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Piscina</p>
                  <h3 className="mt-3 text-lg font-black leading-tight text-slate-800 sm:text-xl">
                    {loadingContext ? 'Carregando...' : poolStatus?.statusLabel || 'Sem status'}
                  </h3>
                </div>
                <div className="dashboard-icon-chip rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                  <Droplets size={20} />
                </div>
              </div>
            </article>

            <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Canais úteis</p>
                  <h3 className="mt-3 text-lg font-black leading-tight text-slate-800 sm:text-xl">{supportCount}</h3>
                </div>
                <div className="dashboard-icon-chip rounded-2xl bg-amber-50 p-3 text-amber-600">
                  <LifeBuoy size={20} />
                </div>
              </div>
            </article>

            <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Fluxos disponíveis</p>
                  <h3 className="mt-3 text-lg font-black leading-tight text-slate-800 sm:text-xl">
                    {FEATURE_ESTOQUE_MODULE ? '5 módulos' : '4 módulos'}
                  </h3>
                </div>
                <div className="dashboard-icon-chip rounded-2xl bg-blue-50 p-3 text-blue-600">
                  <ClipboardList size={20} />
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="space-y-6">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Fluxos Principais</p>
            <h2 className="mt-1 text-lg font-black text-slate-800">Acesso rápido para a operação do condomínio</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Link
              to="/zeladoria"
            className="flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-6"
          >
            <div className="dashboard-icon-chip w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-4">
              <ClipboardList size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-800">Zeladoria</h2>
            <p className="text-slate-500 text-sm mt-1">
              Acesse rotinas, solicitações da administração e histórico operacional em um único fluxo.
            </p>
          </Link>

          {FEATURE_ESTOQUE_MODULE ? (
            <Link
              to="/zelador/estoque"
              className="flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-6"
            >
              <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-4">
                <PackagePlus size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-800">Estoque e Reabastecimento</h2>
            <p className="text-slate-500 text-sm mt-1">
                Informe itens em falta e acompanhe o status da reposição pela administração.
            </p>
          </Link>
          ) : (
            <Link
              to="/zelador/solicitacoes"
              className="flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-6"
            >
              <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-4">
                <PackagePlus size={22} />
              </div>
              <h2 className="text-lg font-black text-slate-800">Solicitações do Zelador</h2>
              <p className="text-slate-500 text-sm mt-1">
                Solicite aqui materiais e recursos necessários para manter o condomínio operando sem interrupções.
              </p>
            </Link>
          )}

          <Link
            to="/ocorrencias"
            className="flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-6"
          >
            <div className="dashboard-icon-chip w-12 h-12 bg-orange-50 border border-orange-100 rounded-2xl flex items-center justify-center text-orange-600 mb-4">
              <AlertCircle size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-800">Central de Ocorrências</h2>
            <p className="text-slate-500 text-sm mt-1">
              Visualize ocorrências dos moradores e atenda os chamados do condomínio.
            </p>
          </Link>

          <Link
            to="/lazer"
            className="flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-6"
          >
            <div className="dashboard-icon-chip w-12 h-12 bg-cyan-50 border border-cyan-100 rounded-2xl flex items-center justify-center text-cyan-600 mb-4">
              <CalendarDays size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-800">Agendamentos do Condomínio</h2>
            <p className="text-slate-500 text-sm mt-1">
              Visualize as reservas das áreas comuns para apoiar a operação do condomínio.
            </p>
          </Link>
          </div>
        </section>

        <PortalSupportPanel portalConfig={portalConfig} audience="ZELADOR" />
      </main>
    </div>
  );
};
