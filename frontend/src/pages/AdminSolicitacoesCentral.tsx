import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  LifeBuoy,
  PackageOpen,
  Wrench,
} from 'lucide-react';
import api from '../services/api';
import { EstoqueService } from '../services/estoque';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { FEATURE_ESTOQUE_MODULE } from '../utils/features';
import { useBackOrFallback } from '../utils/navigation';

type CentralCard = {
  id: string;
  title: string;
  subtitle: string;
  pendingLabel: string;
  pendingCount: number;
  route: string;
  actionLabel?: string;
  icon: typeof AlertCircle;
  accentClass: string;
};

export const AdminSolicitacoesCentral = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: true });
  const isOperationalAuthority = isAdminLikeRole(user?.role);
  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState<CentralCard[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        const requests: Promise<any>[] = [
          api.get('/ocorrencias'),
          api.get('/zeladoria/tarefas', { params: { page: 1, limit: 100, status: 'ABERTA' } }),
          api.get('/ouvidoria/solicitacoes-zelador'),
          api.get('/ouvidoria/moradores'),
        ];

        if (FEATURE_ESTOQUE_MODULE) {
          requests.push(EstoqueService.listarSolicitacoes({ page: 1, limit: 100 }));
        }

        const [ocorrenciasRes, tarefasZeladoriaRes, solicitacoesZeladorRes, ouvidoriaRes, estoqueRes] = await Promise.all(requests);

        const ocorrencias = Array.isArray(ocorrenciasRes?.data) ? ocorrenciasRes.data : [];
        const tarefasZeladoria = Array.isArray(tarefasZeladoriaRes?.data?.items) ? tarefasZeladoriaRes.data.items : [];
        const solicitacoesZelador = Array.isArray(solicitacoesZeladorRes?.data) ? solicitacoesZeladorRes.data : [];
        const ouvidorias = Array.isArray(ouvidoriaRes?.data) ? ouvidoriaRes.data : [];
        const estoqueSolicitacoes = Array.isArray(estoqueRes?.data?.items) ? estoqueRes.data.items : [];

        const nextCards: CentralCard[] = [
          {
            id: 'ocorrencias',
            title: 'Ocorrências',
            subtitle: 'Chamados operacionais enviados por moradores para acompanhamento e resolução.',
            pendingLabel: 'Ocorrências pendentes',
            pendingCount: ocorrencias.filter((item: any) => item.status === 'ABERTO' || item.status === 'EM_ANDAMENTO').length,
            route: '/ocorrencias',
            icon: AlertCircle,
            accentClass: 'bg-amber-50 border-amber-200 text-amber-700',
          },
          {
            id: 'tarefas-zeladoria',
            title: 'Tarefas para Zeladoria',
            subtitle: isOperationalAuthority
              ? 'Abra, acompanhe e priorize tarefas operacionais enviadas pela síndica para execução do zelador.'
              : 'Acompanhe as tarefas distribuídas pela síndica e a execução operacional da zeladoria.',
            pendingLabel: 'Tarefas abertas',
            pendingCount: tarefasZeladoria.length,
            route: '/zeladoria',
            actionLabel: isOperationalAuthority ? 'Criar e acompanhar' : 'Acompanhar execução',
            icon: ClipboardList,
            accentClass: 'bg-blue-50 border-blue-200 text-blue-700',
          },
          {
            id: 'solicitacoes-zelador',
            title: 'Solicitações do Zelador',
            subtitle: 'Pedidos operacionais enviados pela zeladoria para resposta da administração.',
            pendingLabel: 'Solicitações pendentes',
            pendingCount: solicitacoesZelador.filter((item: any) => item.status === 'PENDENTE').length,
            route: '/admin/solicitacoes-zelador',
            icon: Wrench,
            accentClass: 'bg-emerald-50 border-emerald-200 text-emerald-700',
          },
          {
            id: 'ouvidoria',
            title: 'Ouvidoria e Sugestões',
            subtitle: 'Mensagens e solicitações dos moradores para validação e retorno administrativo.',
            pendingLabel: 'Mensagens pendentes',
            pendingCount: ouvidorias.filter((item: any) => item.status === 'PENDENTE').length,
            route: '/ouvidoria',
            icon: LifeBuoy,
            accentClass: 'bg-sky-50 border-sky-200 text-sky-700',
          },
        ];

        if (FEATURE_ESTOQUE_MODULE) {
          nextCards.push({
            id: 'estoque',
            title: 'Reposição de Estoque',
            subtitle: 'Controle do abastecimento de materiais e reposições aprovadas pela administração.',
            pendingLabel: 'Reposições pendentes',
            pendingCount: estoqueSolicitacoes.filter((item: any) => item.status === 'PENDENTE').length,
            route: '/admin/estoque',
            actionLabel: 'Gerenciar estoque',
            icon: PackageOpen,
            accentClass: 'bg-violet-50 border-violet-200 text-violet-700',
          });
        }

        setCards(nextCards);
      } catch (error) {
        console.error('Erro ao carregar central de solicitações:', error);
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tight">Central de Solicitações</h1>
              <p className="text-sm text-slate-500">
                Separei os fluxos operacionais por contexto para evitar mistura com gestão de usuários.
              </p>
            </div>
          </div>
        </header>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-700">
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-800">Visão Operacional</h2>
              <p className="mt-1 text-sm text-slate-500">
                Esta central concentra apenas filas de trabalho e acompanhamento. Cadastro e manutenção de usuários
                permanecem em uma tela própria.
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <article key={card.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${card.accentClass}`}>
                    <Icon size={20} />
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-black uppercase tracking-wide text-slate-500">{card.pendingLabel}</p>
                    <p className="mt-1 text-3xl font-black text-slate-800">{loading ? '...' : card.pendingCount}</p>
                  </div>
                </div>

                <div className="mt-4">
                  <h3 className="text-lg font-black text-slate-800">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{card.subtitle}</p>
                </div>

                <div className="mt-5">
                  <Link
                    to={card.route}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700 transition-all hover:bg-slate-100"
                  >
                    Acessar fluxo
                    <ArrowRight size={15} />
                  </Link>
                  {card.actionLabel && (
                    <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{card.actionLabel}</p>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
};
