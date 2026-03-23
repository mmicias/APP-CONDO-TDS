import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, PackageOpen, PlusCircle, RefreshCw, SendHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  EstoqueItem,
  EstoqueMovimento,
  EstoqueService,
  EstoqueSolicitacao,
  TipoMovimentoEstoque,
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

function badgeSolicitacao(status: string) {
  if (status === 'CONCLUIDA') return 'bg-green-100 text-green-700';
  if (status === 'REJEITADA') return 'bg-rose-100 text-rose-700';
  if (status === 'APROVADA') return 'bg-blue-100 text-blue-700';
  return 'bg-amber-100 text-amber-700';
}

export const AdminEstoque = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: true });

  const [loading, setLoading] = useState(true);
  const [savingItem, setSavingItem] = useState(false);
  const [savingMov, setSavingMov] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [items, setItems] = useState<EstoqueItem[]>([]);
  const [baixoEstoque, setBaixoEstoque] = useState<EstoqueItem[]>([]);
  const [movimentos, setMovimentos] = useState<EstoqueMovimento[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<EstoqueSolicitacao[]>([]);

  const [itemForm, setItemForm] = useState({
    nome: '',
    categoria: '',
    unidade: 'UN',
    saldoInicial: '0',
    estoqueMinimo: '0',
    descricao: '',
  });

  const [movForm, setMovForm] = useState({
    itemId: '',
    tipo: 'ENTRADA' as TipoMovimentoEstoque,
    quantidade: '',
    saldoAjustado: '',
    motivo: '',
  });

  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [quantidadesConcluir, setQuantidadesConcluir] = useState<Record<string, string>>({});

  const loadData = async () => {
    try {
      setLoading(true);
      const [resItens, resBaixo, resMov, resSol] = await Promise.all([
        EstoqueService.listarItens({ page: 1, limit: 100, sortBy: 'nome', sortOrder: 'asc' }),
        EstoqueService.listarBaixoEstoque(),
        EstoqueService.listarMovimentos({ page: 1, limit: 20 }),
        EstoqueService.listarSolicitacoes({ page: 1, limit: 50 }),
      ]);

      setItems(resItens.data.items);
      setBaixoEstoque(resBaixo.data);
      setMovimentos(resMov.data.items);
      setSolicitacoes(resSol.data.items);

      setMovForm((prev) => ({
        ...prev,
        itemId: prev.itemId || resItens.data.items[0]?.id || '',
      }));
    } catch (error) {
      console.error(error);
      alert('Nao foi possivel carregar os dados de estoque.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const pendingCount = useMemo(
    () => solicitacoes.filter((item) => item.status === 'PENDENTE').length,
    [solicitacoes],
  );

  const handleCreateItem = async (event: FormEvent) => {
    event.preventDefault();

    try {
      setSavingItem(true);
      await EstoqueService.criarItem({
        nome: itemForm.nome.trim(),
        categoria: itemForm.categoria.trim() || undefined,
        unidade: itemForm.unidade.trim() || 'UN',
        saldoInicial: Number(itemForm.saldoInicial),
        estoqueMinimo: Number(itemForm.estoqueMinimo),
        descricao: itemForm.descricao.trim() || undefined,
      });

      setItemForm({
        nome: '',
        categoria: '',
        unidade: 'UN',
        saldoInicial: '0',
        estoqueMinimo: '0',
        descricao: '',
      });
      await loadData();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Nao foi possivel criar item de estoque.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleMovimento = async (event: FormEvent) => {
    event.preventDefault();

    try {
      setSavingMov(true);
      await EstoqueService.criarMovimento({
        itemId: movForm.itemId,
        tipo: movForm.tipo,
        ...(movForm.tipo === 'AJUSTE'
          ? { saldoAjustado: Number(movForm.saldoAjustado) }
          : { quantidade: Number(movForm.quantidade) }),
        motivo: movForm.motivo.trim() || undefined,
      });
      setMovForm((prev) => ({
        ...prev,
        quantidade: '',
        saldoAjustado: '',
        motivo: '',
      }));
      await loadData();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Nao foi possivel registrar movimento.');
    } finally {
      setSavingMov(false);
    }
  };

  const actSolicitacao = async (id: string, acao: 'APROVAR' | 'REJEITAR' | 'CONCLUIR') => {
    try {
      setActionId(id);
      await EstoqueService.atualizarSolicitacaoStatus(id, {
        acao,
        respostaAdmin: respostas[id]?.trim() || undefined,
        quantidadeAtendida:
          acao === 'CONCLUIR' && quantidadesConcluir[id]
            ? Number(quantidadesConcluir[id])
            : undefined,
        motivoMovimento: acao === 'CONCLUIR' ? 'Reposicao concluida pela administracao' : undefined,
      });
      setRespostas((prev) => ({ ...prev, [id]: '' }));
      setQuantidadesConcluir((prev) => ({ ...prev, [id]: '' }));
      await loadData();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Nao foi possivel atualizar solicitacao.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-800">Reposição e Estoque</h1>
              <p className="text-sm text-slate-500">
                Controle de materiais, abastecimento e reposições aprovadas pela administração.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw size={14} /> Atualizar
          </button>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-[11px] uppercase font-black text-slate-500">Itens cadastrados</p>
            <p className="text-3xl font-black text-slate-800 mt-1">{items.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-[11px] uppercase font-black text-slate-500">Abaixo do minimo</p>
            <p className="text-3xl font-black text-amber-700 mt-1">{baixoEstoque.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-[11px] uppercase font-black text-slate-500">Reposições pendentes</p>
            <p className="text-3xl font-black text-blue-700 mt-1">{pendingCount}</p>
          </div>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <form onSubmit={handleCreateItem} className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Cadastro de item</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                required
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                placeholder="Nome do item"
                value={itemForm.nome}
                onChange={(e) => setItemForm((prev) => ({ ...prev, nome: e.target.value }))}
              />
              <input
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                placeholder="Categoria"
                value={itemForm.categoria}
                onChange={(e) => setItemForm((prev) => ({ ...prev, categoria: e.target.value }))}
              />
              <input
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                placeholder="Unidade (UN, L, KG)"
                value={itemForm.unidade}
                onChange={(e) => setItemForm((prev) => ({ ...prev, unidade: e.target.value }))}
              />
              <input
                required
                type="number"
                step="0.01"
                min="0"
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                placeholder="Saldo inicial"
                value={itemForm.saldoInicial}
                onChange={(e) => setItemForm((prev) => ({ ...prev, saldoInicial: e.target.value }))}
              />
              <input
                required
                type="number"
                step="0.01"
                min="0"
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                placeholder="Estoque minimo"
                value={itemForm.estoqueMinimo}
                onChange={(e) => setItemForm((prev) => ({ ...prev, estoqueMinimo: e.target.value }))}
              />
              <div className="md:col-span-2">
                <textarea
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-[90px]"
                  placeholder="Descricao (opcional)"
                  value={itemForm.descricao}
                  onChange={(e) => setItemForm((prev) => ({ ...prev, descricao: e.target.value }))}
                />
              </div>
            </div>
            <button
              disabled={savingItem}
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-black hover:bg-blue-700 disabled:opacity-60"
            >
              <PlusCircle size={15} /> {savingItem ? 'Salvando...' : 'Adicionar item'}
            </button>
          </form>

          <form onSubmit={handleMovimento} className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Movimentacao manual</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                required
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                value={movForm.itemId}
                onChange={(e) => setMovForm((prev) => ({ ...prev, itemId: e.target.value }))}
              >
                <option value="">Selecione o item</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
              <select
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                value={movForm.tipo}
                onChange={(e) =>
                  setMovForm((prev) => ({ ...prev, tipo: e.target.value as TipoMovimentoEstoque }))
                }
              >
                <option value="ENTRADA">Entrada</option>
                <option value="SAIDA">Saida</option>
                <option value="AJUSTE">Ajuste</option>
              </select>

              {movForm.tipo === 'AJUSTE' ? (
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  className="md:col-span-2 p-3 rounded-xl border border-slate-200 bg-slate-50"
                  placeholder="Novo saldo do item"
                  value={movForm.saldoAjustado}
                  onChange={(e) => setMovForm((prev) => ({ ...prev, saldoAjustado: e.target.value }))}
                />
              ) : (
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  className="md:col-span-2 p-3 rounded-xl border border-slate-200 bg-slate-50"
                  placeholder="Quantidade"
                  value={movForm.quantidade}
                  onChange={(e) => setMovForm((prev) => ({ ...prev, quantidade: e.target.value }))}
                />
              )}

              <textarea
                className="md:col-span-2 p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-[90px]"
                placeholder="Motivo da movimentacao"
                value={movForm.motivo}
                onChange={(e) => setMovForm((prev) => ({ ...prev, motivo: e.target.value }))}
              />
            </div>

            <button
              disabled={savingMov}
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-black hover:bg-slate-800 disabled:opacity-60"
            >
              <SendHorizontal size={15} /> {savingMov ? 'Registrando...' : 'Registrar movimento'}
            </button>
          </form>
        </section>

        <section className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
          <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Itens de estoque</h2>
          {loading ? (
            <p className="text-slate-500 text-sm">Carregando itens...</p>
          ) : items.length === 0 ? (
            <p className="text-slate-500 text-sm">Nenhum item cadastrado.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {items.map((item) => {
                const low = Number(item.saldoAtual) <= Number(item.estoqueMinimo);
                return (
                  <article key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-black text-slate-800">{item.nome}</h3>
                      <span
                        className={`text-[10px] px-2 py-1 rounded-full font-black ${
                          low ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {low ? 'ATENCAO' : 'OK'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{item.categoria || 'Sem categoria'}</p>
                    <div className="mt-3 text-xs text-slate-700 space-y-1">
                      <p>Saldo: <strong>{fmt(item.saldoAtual)} {item.unidade}</strong></p>
                      <p>Minimo: <strong>{fmt(item.estoqueMinimo)} {item.unidade}</strong></p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Solicitacoes do zelador</h2>
            {solicitacoes.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhuma solicitacao registrada.</p>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-auto pr-1">
                {solicitacoes.map((sol) => (
                  <article key={sol.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-slate-800">{sol.item?.nome || 'Item removido'}</p>
                      <span className={`text-[10px] px-2 py-1 rounded-full font-black ${badgeSolicitacao(sol.status)}`}>
                        {sol.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Solicitado por {sol.solicitadoPorNome || 'Zelador'} | Qtd {fmt(sol.quantidadeSolicitada)} {sol.item?.unidade || ''}
                    </p>
                    {sol.justificativa && (
                      <p className="text-xs text-slate-700 mt-2 whitespace-pre-line">{sol.justificativa}</p>
                    )}
                    {sol.respostaAdmin && (
                      <p className="text-xs text-blue-700 mt-2">Resposta: {sol.respostaAdmin}</p>
                    )}

                    {sol.status === 'PENDENTE' && (
                      <div className="mt-3 space-y-2">
                        <textarea
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs min-h-[70px]"
                          placeholder="Resposta para o zelador"
                          value={respostas[sol.id] || ''}
                          onChange={(e) => setRespostas((prev) => ({ ...prev, [sol.id]: e.target.value }))}
                        />
                        <div className="flex gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={actionId === sol.id}
                            onClick={() => void actSolicitacao(sol.id, 'APROVAR')}
                            className="px-3 py-2 rounded-xl text-xs font-black bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                          >
                            Aprovar
                          </button>
                          <button
                            type="button"
                            disabled={actionId === sol.id}
                            onClick={() => void actSolicitacao(sol.id, 'REJEITAR')}
                            className="px-3 py-2 rounded-xl text-xs font-black bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            Rejeitar
                          </button>
                        </div>
                      </div>
                    )}

                    {sol.status === 'APROVADA' && (
                      <div className="mt-3 space-y-2">
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
                          placeholder="Quantidade atendida (opcional)"
                          value={quantidadesConcluir[sol.id] || ''}
                          onChange={(e) =>
                            setQuantidadesConcluir((prev) => ({ ...prev, [sol.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          disabled={actionId === sol.id}
                          onClick={() => void actSolicitacao(sol.id, 'CONCLUIR')}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <CheckCircle2 size={14} /> Concluir reposicao
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
            <h2 className="text-sm font-black uppercase text-slate-500 mb-3">Ultimos movimentos</h2>
            {movimentos.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhum movimento registrado.</p>
            ) : (
              <div className="space-y-2 max-h-[520px] overflow-auto pr-1">
                {movimentos.map((mov) => (
                  <article key={mov.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-slate-800">{mov.item?.nome || 'Item'}</p>
                      <span
                        className={`text-[10px] px-2 py-1 rounded-full font-black ${
                          mov.tipo === 'ENTRADA'
                            ? 'bg-emerald-100 text-emerald-700'
                            : mov.tipo === 'SAIDA'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {mov.tipo}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Quantidade: {fmt(mov.quantidade)} {mov.item?.unidade || ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      Saldo: {fmt(mov.saldoAnterior)} {'->'} {fmt(mov.saldoPosterior)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(mov.createdAt).toLocaleString('pt-BR')} - {mov.actorNome || 'Administrador'}
                    </p>
                    {mov.motivo && <p className="text-xs text-slate-700 mt-1">{mov.motivo}</p>}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <footer className="text-xs text-slate-400 flex items-center gap-2">
          <PackageOpen size={14} /> Estoque sincronizado por condominio e perfil de acesso.
        </footer>
      </div>
    </div>
  );
};
