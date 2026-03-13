import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, CalendarDays, ClipboardList, LogOut, PackagePlus, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PortalSupportPanel } from '../components/PortalSupportPanel';
import { ThemeToggle } from '../components/ThemeToggle';
import { WeatherClockWidget } from '../components/WeatherClockWidget';
import { FEATURE_ESTOQUE_MODULE, FEATURE_THEME_TOGGLE, FEATURE_WEATHER_WIDGET } from '../utils/features';
import { usePortalConfig } from '../hooks/usePortalConfig';

export const ZeladorDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const portalConfig = usePortalConfig(user?.id, user?.tenantId);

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
        <header className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
            Olá, {user?.nome?.split(' ')[0]}!
          </h1>
          <p className="text-slate-500 font-medium">
            Painel principal para acompanhar e executar tarefas de zeladoria.
          </p>
        </header>

        {FEATURE_WEATHER_WIDGET && <WeatherClockWidget className="mb-8" />}

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/zeladoria?view=minhas')}
            className="text-left bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
          >
            <div className="dashboard-icon-chip w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-4">
              <ClipboardList size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-800">Rotinas Zeladoria</h2>
            <p className="text-slate-500 text-sm mt-1">
              Visualize as rotinas definidas pela síndica e o histórico das tarefas concluídas.
            </p>
          </button>

          <Link
            to="/zeladoria?view=solicitacoes"
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
          >
            <div className="dashboard-icon-chip w-12 h-12 bg-amber-50 border border-amber-100 rounded-2xl flex items-center justify-center text-amber-600 mb-4">
              <Bell size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-800">Solicitações da Administração</h2>
            <p className="text-slate-500 text-sm mt-1">
              Acesse aqui as solicitações novas enviadas pela síndica e equipe administrativa.
            </p>
          </Link>

          {FEATURE_ESTOQUE_MODULE ? (
            <Link
              to="/zelador/estoque"
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
            >
              <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-4">
                <PackagePlus size={22} />
              </div>
              <h2 className="text-lg font-black text-slate-800">Estoque e Reabastecimento</h2>
              <p className="text-slate-500 text-sm mt-1">
                Informe itens em falta e acompanhe o status da reposicao pela administracao.
              </p>
            </Link>
          ) : (
            <Link
              to="/zelador/solicitacoes"
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
            >
              <div className="dashboard-icon-chip w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-4">
                <PackagePlus size={22} />
              </div>
              <h2 className="text-lg font-black text-slate-800">Solicitacoes Zelador</h2>
              <p className="text-slate-500 text-sm mt-1">
                Solicite aqui materiais e recursos necessarios para o condominio.
              </p>
            </Link>
          )}

          <Link
            to="/ocorrencias"
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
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
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
          >
            <div className="dashboard-icon-chip w-12 h-12 bg-cyan-50 border border-cyan-100 rounded-2xl flex items-center justify-center text-cyan-600 mb-4">
              <CalendarDays size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-800">Agendamentos do Condomínio</h2>
            <p className="text-slate-500 text-sm mt-1">
              Visualize as reservas de churrasqueira e salão de festas para apoiar a operação do condomínio.
            </p>
          </Link>
        </section>

        <PortalSupportPanel portalConfig={portalConfig} audience="ZELADOR" />
      </main>
    </div>
  );
};
