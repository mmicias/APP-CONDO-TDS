import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  Droplets,
  ExternalLink,
  Home,
  LifeBuoy,
  LogOut,
  Megaphone,
  MessageCircle,
  Phone,
  Shapes,
  Image as ImageIcon,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  AREA_COMUM_TYPE_LABELS,
  AreaComumLazerRecord,
  LazerService,
  areaAllowsReservation,
  isPoolArea,
} from '../services/lazer';

type CondominioAtual = {
  id: string;
  nome: string;
  slug: string;
  dominio?: string | null;
};

type PortalButton = {
  key: string;
  label: string;
  to: string;
  icon: typeof Home;
  className: string;
};

export const MoradorPortalHome = () => {
  const { user, logout } = useAuth();
  const [condominio, setCondominio] = useState<CondominioAtual | null>(null);
  const [areasComuns, setAreasComuns] = useState<AreaComumLazerRecord[]>([]);
  const [loadingAreas, setLoadingAreas] = useState(true);

  useEffect(() => {
    const loadPortalData = async () => {
      try {
        const [condominioResponse, areasResponse] = await Promise.all([
          api.get('/condominios/current'),
          LazerService.listarAreasComuns(),
        ]);
        setCondominio(condominioResponse.data as CondominioAtual);
        setAreasComuns(areasResponse.data);
      } catch (error) {
        console.error('Erro ao carregar portal do morador:', error);
        setAreasComuns([]);
      } finally {
        setLoadingAreas(false);
      }
    };

    void loadPortalData();
  }, []);

  const reservableAreas = useMemo(
    () => areasComuns.filter((area) => areaAllowsReservation(area)),
    [areasComuns],
  );
  const poolArea = useMemo(
    () => areasComuns.find((area) => isPoolArea(area)) || null,
    [areasComuns],
  );
  const orderedAreasComuns = useMemo(() => {
    const getPriority = (area: AreaComumLazerRecord) => {
      if (areaAllowsReservation(area)) return 0;
      if (isPoolArea(area)) return 1;
      return 2;
    };

    return [...areasComuns].sort((left, right) => {
      const byPriority = getPriority(left) - getPriority(right);
      if (byPriority !== 0) return byPriority;
      return left.nome.localeCompare(right.nome, 'pt-BR');
    });
  }, [areasComuns]);

  const portalButtons: PortalButton[] = [
    {
      key: 'minha-unidade',
      label: 'Minha Unidade',
      to: '/morador/minha-unidade',
      icon: Home,
      className: 'border-blue-200 bg-blue-50 text-blue-800',
    },
    {
      key: 'reservas',
      label: 'Reservas',
      to: reservableAreas[0] ? `/lazer?area=${encodeURIComponent(reservableAreas[0].id)}` : '/lazer',
      icon: CalendarClock,
      className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    },
    {
      key: 'piscina',
      label: 'Piscina',
      to: poolArea ? `/lazer?area=${encodeURIComponent(poolArea.id)}` : '/lazer',
      icon: Droplets,
      className: 'border-cyan-200 bg-cyan-50 text-cyan-800',
    },
    {
      key: 'ocorrencias',
      label: 'Ocorrências',
      to: '/ocorrencias',
      icon: AlertCircle,
      className: 'border-rose-200 bg-rose-50 text-rose-800',
    },
    {
      key: 'mural-avisos',
      label: 'Mural',
      to: '/morador/mural',
      icon: Megaphone,
      className: 'border-orange-200 bg-orange-50 text-orange-800',
    },
    {
      key: 'contatos',
      label: 'Contatos',
      to: '/morador/contatos',
      icon: Phone,
      className: 'border-teal-200 bg-teal-50 text-teal-800',
    },
    {
      key: 'achados-perdidos',
      label: 'Achados e Perdidos',
      to: '/morador/comunidade',
      icon: MessageCircle,
      className: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-800',
    },
    {
      key: 'classificados',
      label: 'Classificados',
      to: '/anuncios',
      icon: ImageIcon,
      className: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    {
      key: 'ouvidoria',
      label: 'Ouvidoria',
      to: '/ouvidoria',
      icon: LifeBuoy,
      className: 'border-sky-200 bg-sky-50 text-sky-800',
    },
    {
      key: 'regimento',
      label: 'Regimento Interno',
      to: '/regimento-interno',
      icon: ExternalLink,
      className: 'border-slate-200 bg-slate-50 text-slate-800',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Portal do Morador</p>
              <h1 className="mt-2 text-xl font-black tracking-tight text-slate-800 sm:text-2xl">
                {condominio?.nome || 'Meu Condomínio'}
              </h1>
              <p className="mt-2 text-xs text-slate-500 sm:text-sm">
                Entradas rápidas para o dia a dia do Terra do Sol.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                {user?.bloco && user?.apto ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-bold">
                    Bloco {user.bloco} • Unidade {user.apto}
                  </span>
                ) : null}
                {condominio?.slug ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-bold">
                    {condominio.slug}
                  </span>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-black text-red-700 transition hover:bg-red-100"
            >
              <LogOut size={16} />
              Sair
            </button>
          </div>
        </header>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Acessos do Condomínio</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {portalButtons.map((button) => {
              const Icon = button.icon;

              return (
                <Link
                  key={button.key}
                  to={button.to}
                  className={`flex min-h-[96px] flex-col items-start justify-between gap-3 rounded-[1.6rem] border p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:min-h-[110px] sm:flex-row sm:items-center sm:gap-4 sm:rounded-3xl sm:p-5 ${button.className}`}
                >
                  <div className="rounded-2xl bg-white/80 p-2.5 sm:p-3">
                    <Icon size={20} className="sm:h-[22px] sm:w-[22px]" />
                  </div>
                  <span className="text-sm font-black leading-tight sm:text-base">{button.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rounded-[2rem] border border-cyan-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <Shapes size={18} className="text-cyan-700" />
            <h2 className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-700">Áreas Cadastradas pelo Síndico</h2>
          </div>

          {loadingAreas ? (
            <div className="mt-4 rounded-3xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
              Carregando áreas comuns...
            </div>
          ) : areasComuns.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
              Nenhuma área comum ativa foi cadastrada pelo síndico até o momento.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {orderedAreasComuns.map((area) => (
                <Link
                  key={area.id}
                  to={`/lazer?area=${encodeURIComponent(area.id)}`}
                  className="rounded-[1.6rem] border border-cyan-200 bg-cyan-50 p-4 transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md sm:rounded-3xl sm:p-5"
                >
                  <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="rounded-2xl bg-white/80 p-2.5 text-cyan-700 sm:p-3">
                      <Shapes size={18} className="sm:h-5 sm:w-5" />
                    </div>
                    <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${areaAllowsReservation(area) ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                      {areaAllowsReservation(area) ? 'Com reserva' : 'Informativa'}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-black leading-tight text-slate-800 sm:text-lg">{area.nome}</h3>
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-700 sm:text-xs">
                    {AREA_COMUM_TYPE_LABELS[area.tipo]}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
