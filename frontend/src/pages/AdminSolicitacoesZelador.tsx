import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, MessageSquare, Send, Wrench } from 'lucide-react';
import api from '../services/api';
import { useBackOrFallback } from '../utils/navigation';

type StatusSolicitacao = 'PENDENTE' | 'RESPONDIDO';
type FiltroStatus = 'TODAS' | StatusSolicitacao;

interface SolicitacaoZeladorAdmin {
  id: string;
  assunto: string;
  mensagem: string;
  tipo: string;
  status: StatusSolicitacao;
  respostaAdmin?: string;
  createdAt: string;
  morador?: {
    id: string;
    nome: string;
    apto: string;
    bloco: string;
    role: 'ADMIN' | 'MORADOR' | 'ZELADOR';
  };
}

const API_URL = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');

export const AdminSolicitacoesZelador = () => {
  const goBack = useBackOrFallback('/admin/solicitacoes');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroStatus>('TODAS');
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoZeladorAdmin[]>([]);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const loadRef = useRef<() => Promise<void>>(async () => undefined);

  const loadSolicitacoes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ouvidoria/solicitacoes-zelador');
      const list = Array.isArray(res.data) ? res.data : [];
      setSolicitacoes(list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (error) {
      console.error(error);
      alert('Nao foi possivel carregar as solicitacoes do zelador.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRef.current = loadSolicitacoes;
  }, []);

  useEffect(() => {
    void loadSolicitacoes();
  }, []);

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let cancelled = false;

    const connect = async () => {
      try {
        const { data } = await api.post<{ sse_token: string }>('/auth/sse-token');
        if (cancelled) return;

        const streamUrl = `${API_URL}/ouvidoria/stream?token=${encodeURIComponent(data.sse_token)}`;
        eventSource = new EventSource(streamUrl);

        eventSource.onmessage = () => {
          void loadRef.current();
        };

        eventSource.onerror = () => {
          eventSource?.close();
          eventSource = null;
          if (!cancelled) {
            reconnectTimer = window.setTimeout(() => {
              void connect();
            }, 3000);
          }
        };
      } catch {
        if (!cancelled) {
          reconnectTimer = window.setTimeout(() => {
            void connect();
          }, 3000);
        }
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
      }
      eventSource?.close();
    };
  }, []);

  const totais = useMemo(() => {
    const abertas = solicitacoes.filter((item) => item.status === 'PENDENTE').length;
    const resolvidas = solicitacoes.filter((item) => item.status === 'RESPONDIDO').length;
    return { abertas, resolvidas, total: solicitacoes.length };
  }, [solicitacoes]);

  const solicitacoesFiltradas = useMemo(() => {
    if (filtro === 'TODAS') return solicitacoes;
    return solicitacoes.filter((item) => item.status === filtro);
  }, [filtro, solicitacoes]);

  const responder = async (id: string) => {
    const resposta = String(respostas[id] || '').trim();
    if (!resposta) {
      alert('Digite uma resposta para o zelador.');
      return;
    }

    try {
      setSavingId(id);
      await api.patch(`/ouvidoria/solicitacoes-zelador/${id}/responder`, {
        respostaAdmin: resposta,
      });
      setRespostas((prev) => ({ ...prev, [id]: '' }));
      await loadSolicitacoes();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Nao foi possivel responder a solicitacao.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              className="p-3 bg-white rounded-full shadow-sm hover:bg-slate-50 border border-slate-100 transition-all"
            >
              <ArrowLeft size={18} className="text-slate-600" />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tight">Solicitacoes do Zelador</h1>
              <p className="text-slate-500 text-sm font-medium">
                Visualize, responda e acompanhe status das solicitacoes operacionais.
              </p>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          <button
            type="button"
            onClick={() => setFiltro('PENDENTE')}
            className={`rounded-2xl border px-4 py-4 text-left transition-all ${
              filtro === 'PENDENTE' ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <p className="text-[11px] font-black uppercase tracking-wide text-amber-700">Abertas</p>
            <p className="text-2xl font-black text-slate-800 mt-1">{totais.abertas}</p>
          </button>

          <button
            type="button"
            onClick={() => setFiltro('RESPONDIDO')}
            className={`rounded-2xl border px-4 py-4 text-left transition-all ${
              filtro === 'RESPONDIDO' ? 'border-green-400 bg-green-50' : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <p className="text-[11px] font-black uppercase tracking-wide text-green-700">Resolvidas</p>
            <p className="text-2xl font-black text-slate-800 mt-1">{totais.resolvidas}</p>
          </button>

          <button
            type="button"
            onClick={() => setFiltro('TODAS')}
            className={`rounded-2xl border px-4 py-4 text-left transition-all ${
              filtro === 'TODAS' ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <p className="text-[11px] font-black uppercase tracking-wide text-blue-700">Total</p>
            <p className="text-2xl font-black text-slate-800 mt-1">{totais.total}</p>
          </button>
        </section>

        <section className="space-y-4">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-500 text-sm">
              Carregando solicitacoes...
            </div>
          ) : solicitacoesFiltradas.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <MessageSquare size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 text-sm">Nenhuma solicitacao encontrada para o filtro selecionado.</p>
            </div>
          ) : (
            solicitacoesFiltradas.map((item) => (
              <article key={item.id} className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-base font-black text-slate-800">{item.assunto}</h2>
                    <p className="text-[11px] font-bold text-slate-500 mt-1 flex items-center gap-1 uppercase">
                      <Wrench size={12} />
                      {item.morador?.nome || 'Zelador'} | bloco {item.morador?.bloco || '-'} | apto{' '}
                      {item.morador?.apto || '-'}
                    </p>
                  </div>

                  <div className="flex flex-col items-start md:items-end gap-1">
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                        item.status === 'RESPONDIDO'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {item.status === 'RESPONDIDO' ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
                      {item.status}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(item.createdAt).toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs text-slate-600 whitespace-pre-line">{item.mensagem}</p>
                </div>

                {item.respostaAdmin ? (
                  <div className="mt-3 rounded-2xl border border-blue-100 bg-blue-50 p-3">
                    <p className="text-[11px] font-black uppercase text-blue-700 mb-1">Resposta da Administracao</p>
                    <p className="text-xs text-slate-700">{item.respostaAdmin}</p>
                  </div>
                ) : (
                  <div className="mt-3">
                    <div className="flex flex-col md:flex-row gap-2">
                      <input
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Responder solicitacao do zelador..."
                        value={respostas[item.id] || ''}
                        onChange={(e) => setRespostas((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      />
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => responder(item.id)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Send size={14} />
                        {savingId === item.id ? 'Enviando...' : 'Responder'}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  );
};
