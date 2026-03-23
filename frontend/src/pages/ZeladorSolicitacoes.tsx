import { FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardList, Clock3, PackagePlus, Send } from 'lucide-react';
import api from '../services/api';
import { useCondominioLocais } from '../hooks/useCondominioLocais';
import { useBackOrFallback } from '../utils/navigation';

type StatusSolicitacao = 'PENDENTE' | 'RESPONDIDO';

interface SolicitacaoZelador {
  id: string;
  assunto: string;
  mensagem: string;
  tipo: string;
  status: StatusSolicitacao;
  respostaAdmin?: string;
  createdAt: string;
}

interface SolicitacaoForm {
  area: string;
  item: string;
  quantidade: string;
  prioridade: 'BAIXA' | 'MEDIA' | 'ALTA';
  detalhes: string;
}

const EMPTY_FORM: SolicitacaoForm = {
  area: '',
  item: '',
  quantidade: '',
  prioridade: 'MEDIA',
  detalhes: '',
};

const API_URL = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');

export const ZeladorSolicitacoes = () => {
  const navigate = useNavigate();
  const goBack = useBackOrFallback('/zelador/dashboard');
  const { loadingLocations, locationOptions } = useCondominioLocais();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoZelador[]>([]);
  const [form, setForm] = useState<SolicitacaoForm>(EMPTY_FORM);
  const loadSolicitacoesRef = useRef<() => Promise<void>>(async () => undefined);

  const loadSolicitacoes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ouvidoria/solicitacoes-zelador');
      const list = Array.isArray(res.data) ? res.data : [];
      setSolicitacoes(
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      );
    } catch (error) {
      console.error(error);
      alert('Nao foi possivel carregar as solicitacoes do zelador.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSolicitacoesRef.current = loadSolicitacoes;
  }, []);

  useEffect(() => {
    void loadSolicitacoes();
  }, []);

  useEffect(() => {
    if (!locationOptions.length) return;
    setForm((current) => (current.area ? current : { ...current, area: locationOptions[0] }));
  }, [locationOptions]);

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
          void loadSolicitacoesRef.current();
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

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!form.item.trim()) {
      alert('Informe o item a ser solicitado.');
      return;
    }

    if (!form.area.trim()) {
      alert('Selecione a área relacionada à solicitação.');
      return;
    }

    const assunto = `Solicitacao Zelador - ${form.area}: ${form.item.trim()}`;
    const mensagem = [
      `Area comum: ${form.area}`,
      `Item solicitado: ${form.item.trim()}`,
      `Quantidade: ${form.quantidade.trim() || 'Nao informada'}`,
      `Prioridade: ${form.prioridade}`,
      `Detalhes: ${form.detalhes.trim() || 'Sem observacoes adicionais'}`,
    ].join('\n');

    try {
      setSaving(true);
      await api.post('/ouvidoria/solicitacoes-zelador', {
        assunto,
        mensagem,
      });
      setForm(EMPTY_FORM);
      await loadSolicitacoes();
      alert('Solicitacao registrada com sucesso.');
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Nao foi possivel registrar a solicitacao.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center gap-4 mb-8">
          <button
            onClick={goBack}
            className="p-3 bg-white rounded-full shadow-sm hover:bg-slate-50 border border-slate-100 transition-all"
          >
            <ArrowLeft size={20} className="text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Solicitacoes Zelador</h1>
            <p className="text-slate-500 text-sm font-medium">
              Solicite aqui materiais e recursos necessarios para o condominio.
            </p>
          </div>
        </header>

        <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
              <PackagePlus size={20} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">Nova Solicitacao de Materiais</h2>
              <p className="text-xs text-slate-500">
                Preencha os itens necessarios para as areas comuns do condominio.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={form.area}
              onChange={(e) => setForm((prev) => ({ ...prev, area: e.target.value }))}
              disabled={loadingLocations || locationOptions.length === 0}
            >
              <option value="">
                {loadingLocations ? 'Carregando locais...' : 'Selecione a área'}
              </option>
              {locationOptions.map((local) => (
                <option key={local} value={local}>
                  {local}
                </option>
              ))}
            </select>

            <input
              required
              placeholder="Item solicitado (ex: saco de lixo 100L)"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={form.item}
              onChange={(e) => setForm((prev) => ({ ...prev, item: e.target.value }))}
            />

            <input
              placeholder="Quantidade (ex: 10 unidades)"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={form.quantidade}
              onChange={(e) => setForm((prev) => ({ ...prev, quantidade: e.target.value }))}
            />

            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={form.prioridade}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  prioridade: e.target.value as SolicitacaoForm['prioridade'],
                }))
              }
            >
              <option value="BAIXA">Prioridade: Baixa</option>
              <option value="MEDIA">Prioridade: Media</option>
              <option value="ALTA">Prioridade: Alta</option>
            </select>

            <textarea
              placeholder="Detalhes adicionais da solicitacao (opcional)"
              className="md:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 min-h-[110px] resize-y"
              value={form.detalhes}
              onChange={(e) => setForm((prev) => ({ ...prev, detalhes: e.target.value }))}
            />

            <button
              type="submit"
              disabled={saving}
              className="md:col-span-2 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 transition px-4 py-3 flex items-center justify-center gap-2 disabled:opacity-70"
            >
              <Send size={16} />
              {saving ? 'Enviando...' : 'Registrar Solicitacao'}
            </button>
          </form>
        </section>

        <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
            <ClipboardList size={18} className="text-blue-600" />
            Historico de Solicitacoes
          </h2>

          {loading ? (
            <p className="text-slate-400 text-sm">Carregando solicitacoes...</p>
          ) : solicitacoes.length === 0 ? (
            <p className="text-slate-500 text-sm">Nenhuma solicitacao registrada ate o momento.</p>
          ) : (
            <div className="space-y-3">
              {solicitacoes.map((item) => (
                <article key={item.id} className="border border-slate-100 rounded-2xl p-4 bg-slate-50">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-2">
                    <h3 className="text-sm font-black text-slate-800">{item.assunto}</h3>
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                        item.status === 'RESPONDIDO' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {item.status === 'RESPONDIDO' ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 whitespace-pre-line">{item.mensagem}</p>
                  {item.respostaAdmin && (
                    <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
                      <p className="text-[11px] font-black text-blue-700 uppercase mb-1">Resposta da Administracao</p>
                      <p className="text-xs text-slate-700">{item.respostaAdmin}</p>
                    </div>
                  )}
                  <p className="text-[10px] text-slate-400 mt-2">
                    Criada em {new Date(item.createdAt).toLocaleString('pt-BR')}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
