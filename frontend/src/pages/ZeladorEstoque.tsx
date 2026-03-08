import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, AlertTriangle, Boxes, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  EstoqueItem,
  EstoqueService,
  EstoqueSolicitacao,
  PrioridadeSolicitacaoEstoque,
} from '../services/estoque';
import { getHomeRouteForRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';

const numberFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function fmt(value: string | number | null | undefined) {
  const numeric = Number(value || 0);
  return numberFormatter.format(Number.isFinite(numeric) ? numeric : 0);
}

function statusClass(status: string) {
  if (status === 'CONCLUIDA') return 'bg-green-100 text-green-700';
  if (status === 'REJEITADA') return 'bg-rose-100 text-rose-700';
  if (status === 'APROVADA') return 'bg-blue-100 text-blue-700';
  return 'bg-amber-100 text-amber-700';
}

export const ZeladorEstoque = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<EstoqueItem[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<EstoqueSolicitacao[]>([]);

  const [form, setForm] = useState({
    itemId: '',
    quantidadeSolicitada: '',
    prioridade: 'MEDIA' as PrioridadeSolicitacaoEstoque,
    justificativa: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [resItens, resSolicitacoes] = await Promise.all([
        EstoqueService.listarItens({ page: 1, limit: 100, ativo: true, sortBy: 'nome', sortOrder: 'asc' }),
        EstoqueService.listarSolicitacoes({ page: 1, limit: 50 }),
      ]);

      setItems(resItens.data.items);
      setSolicitacoes(resSolicitacoes.data.items);
      setForm((prev) => ({
        ...prev,
        itemId: prev.itemId || resItens.data.items[0]?.id || '',
      }));
    } catch (error) {
      console.error(error);
      alert('Nao foi possivel carregar dados de estoque.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const itensCriticos = useMemo(
    () => items.filter((item) => Number(item.saldoAtual) <= Number(item.estoqueMinimo)),
    [items],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    try {
      setSaving(true);
      await EstoqueService.criarSolicitacao({
        itemId: form.itemId,
        quantidadeSolicitada: Number(form.quantidadeSolicitada),
        prioridade: form.prioridade,
        justificativa: form.justificativa.trim() || undefined,
      });

      setForm((prev) => ({
        ...prev,
        quantidadeSolicitada: '',
        prioridade: 'MEDIA',
        justificativa: '',
      }));
      await loadData();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Nao foi possivel enviar solicitacao.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Reabastecimento de Materiais</h1>
            <p className="text-sm text-slate-500">Informe ao administrador os itens que precisam de reposicao.</p>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-[11px] uppercase font-black text-slate-500">Itens ativos</p>
            <p className="text-3xl font-black text-slate-800 mt-1">{items.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-[11px] uppercase font-black text-slate-500">Itens criticos</p>
            <p className="text-3xl font-black text-amber-700 mt-1">{itensCriticos.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-[11px] uppercase font-black text-slate-500">Minhas solicitacoes</p>
            <p className="text-3xl font-black text-blue-700 mt-1">{solicitacoes.length}</p>
          </div>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Nova solicitacao</h2>
            <div className="space-y-3">
              <select
                required
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50"
                value={form.itemId}
                onChange={(e) => setForm((prev) => ({ ...prev, itemId: e.target.value }))}
              >
                <option value="">Selecione o item</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome} (saldo: {fmt(item.saldoAtual)} {item.unidade})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                  placeholder="Quantidade solicitada"
                  value={form.quantidadeSolicitada}
                  onChange={(e) => setForm((prev) => ({ ...prev, quantidadeSolicitada: e.target.value }))}
                />
                <select
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                  value={form.prioridade}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, prioridade: e.target.value as PrioridadeSolicitacaoEstoque }))
                  }
                >
                  <option value="BAIXA">Prioridade baixa</option>
                  <option value="MEDIA">Prioridade media</option>
                  <option value="ALTA">Prioridade alta</option>
                </select>
              </div>

              <textarea
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-[120px]"
                placeholder="Justificativa (opcional)"
                value={form.justificativa}
                onChange={(e) => setForm((prev) => ({ ...prev, justificativa: e.target.value }))}
              />

              <button
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-black hover:bg-blue-700 disabled:opacity-60"
              >
                <Send size={14} /> {saving ? 'Enviando...' : 'Enviar solicitacao'}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Itens em nivel critico</h2>
            {itensCriticos.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum item em nivel critico no momento.</p>
            ) : (
              <div className="space-y-2">
                {itensCriticos.map((item) => (
                  <article key={item.id} className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
                    <p className="text-sm font-black text-amber-800 flex items-center gap-2">
                      <AlertTriangle size={14} /> {item.nome}
                    </p>
                    <p className="text-xs text-amber-700 mt-1">
                      Saldo atual: {fmt(item.saldoAtual)} {item.unidade} | Minimo: {fmt(item.estoqueMinimo)}{' '}
                      {item.unidade}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
          <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Historico de solicitacoes</h2>
          {loading ? (
            <p className="text-slate-500 text-sm">Carregando solicitacoes...</p>
          ) : solicitacoes.length === 0 ? (
            <p className="text-slate-500 text-sm">Voce ainda nao registrou solicitacoes.</p>
          ) : (
            <div className="space-y-3">
              {solicitacoes.map((sol) => (
                <article key={sol.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-slate-800">{sol.item?.nome || 'Item removido'}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Quantidade: {fmt(sol.quantidadeSolicitada)} {sol.item?.unidade || ''} | Prioridade:{' '}
                        {sol.prioridade}
                      </p>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-black ${statusClass(sol.status)}`}>
                      {sol.status}
                    </span>
                  </div>
                  {sol.justificativa && (
                    <p className="text-xs text-slate-700 mt-2 whitespace-pre-line">{sol.justificativa}</p>
                  )}
                  {sol.respostaAdmin && (
                    <p className="text-xs text-blue-700 mt-2">Resposta da administracao: {sol.respostaAdmin}</p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-2">
                    {new Date(sol.createdAt).toLocaleString('pt-BR')}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="text-xs text-slate-400 flex items-center gap-2">
          <Boxes size={14} /> Solicite reposicao para manter o condominio operando sem ruptura de materiais.
        </footer>
      </div>
    </div>
  );
};
