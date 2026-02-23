import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ListTarefasParams,
  StatusTarefa,
  ZeladoriaService,
  ZeladoriaTarefa,
} from '../services/zeladoria';
import { ArrowLeft, CheckCircle2, Clock3, PlayCircle, Wrench } from 'lucide-react';

const statusColorMap: Record<StatusTarefa, string> = {
  PENDENTE: 'bg-amber-100 text-amber-700',
  EM_ANDAMENTO: 'bg-blue-100 text-blue-700',
  FINALIZADA: 'bg-green-100 text-green-700',
};

export const Zeladoria = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [tarefas, setTarefas] = useState<ZeladoriaTarefa[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<ListTarefasParams>({
    page: 1,
    limit: 10,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [meta, setMeta] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });
  const [newTask, setNewTask] = useState({ titulo: '', descricao: '', local: '' });
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const filtersRef = useRef(filters);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const loadTarefas = async (nextFilters = filters) => {
    try {
      setLoading(true);
      const res = await ZeladoriaService.listar(nextFilters);
      setTarefas(res.data.items);
      setMeta(res.data.meta);
    } catch (error) {
      console.error('Erro ao carregar tarefas da zeladoria:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTarefas();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('@CondoApp:token');
    if (!token) return;

    const baseUrl = ((import.meta as any).env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');
    const streamUrl = `${baseUrl}/zeladoria/tarefas/stream?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(streamUrl);

    eventSource.onopen = () => {
      setRealtimeConnected(true);
    };

    eventSource.onerror = () => {
      setRealtimeConnected(false);
    };

    eventSource.onmessage = async () => {
      await loadTarefas(filtersRef.current);
    };

    return () => {
      eventSource.close();
      setRealtimeConnected(false);
    };
  }, []);

  const applyFilters = async (patch: Partial<ListTarefasParams>) => {
    const next = { ...filters, ...patch, page: patch.page ?? 1 };
    setFilters(next);
    await loadTarefas(next);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ZeladoriaService.criar({
        titulo: newTask.titulo.trim(),
        descricao: newTask.descricao.trim(),
        local: newTask.local.trim() || undefined,
      });
      setNewTask({ titulo: '', descricao: '', local: '' });
      await loadTarefas({ ...filters, page: 1 });
    } catch (error) {
      console.error(error);
      alert('Não foi possível criar a tarefa.');
    }
  };

  const handleIniciar = async (id: string) => {
    const funcionarioId = window.prompt('Informe o ID/identificação do responsável:');
    if (!funcionarioId) return;
    try {
      setActionLoadingId(id);
      await ZeladoriaService.iniciar(id, funcionarioId);
      await loadTarefas();
    } catch (error) {
      console.error(error);
      alert('Não foi possível iniciar a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleFinalizar = async (id: string) => {
    const observacaoFinal = window.prompt('Observação de finalização:');
    if (!observacaoFinal) return;
    try {
      setActionLoadingId(id);
      await ZeladoriaService.finalizar(id, observacaoFinal);
      await loadTarefas();
    } catch (error) {
      console.error(error);
      alert('Não foi possível finalizar a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleQuickStatusUpdate = async (tarefa: ZeladoriaTarefa, status: StatusTarefa) => {
    try {
      setActionLoadingId(tarefa.id);
      await ZeladoriaService.atualizar(tarefa.id, { status });
      await loadTarefas();
    } catch (error) {
      console.error(error);
      alert('Não foi possível atualizar o status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100 transition"
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                <Wrench className="text-blue-600" size={22} />
                Zeladoria
              </h1>
              <p className="text-slate-500 text-sm">Gestão de tarefas operacionais do condomínio</p>
            </div>
          </div>
          <div
            className={`text-[11px] font-black uppercase px-3 py-2 rounded-full ${
              realtimeConnected ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {realtimeConnected ? 'Tempo real: conectado' : 'Tempo real: reconectando'}
          </div>
        </header>

        {isAdmin && (
          <form
            onSubmit={handleCreate}
            className="bg-white border border-slate-100 rounded-3xl p-6 mb-6 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder="Título da tarefa"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.titulo}
              onChange={(e) => setNewTask((s) => ({ ...s, titulo: e.target.value }))}
            />
            <input
              required
              placeholder="Descrição"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.descricao}
              onChange={(e) => setNewTask((s) => ({ ...s, descricao: e.target.value }))}
            />
            <input
              placeholder="Local (opcional)"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.local}
              onChange={(e) => setNewTask((s) => ({ ...s, local: e.target.value }))}
            />
            <button className="bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition px-4 py-3">
              Criar Tarefa
            </button>
          </form>
        )}

        <section className="bg-white border border-slate-100 rounded-3xl p-5 mb-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200"
              value={filters.status || ''}
              onChange={(e) =>
                applyFilters({ status: (e.target.value || undefined) as StatusTarefa | undefined })
              }
            >
              <option value="">Todos status</option>
              <option value="PENDENTE">Pendente</option>
              <option value="EM_ANDAMENTO">Em andamento</option>
              <option value="FINALIZADA">Finalizada</option>
            </select>
            <input
              placeholder="Buscar por título/descrição/local"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 md:col-span-2"
              value={filters.q || ''}
              onChange={(e) => setFilters((s) => ({ ...s, q: e.target.value }))}
              onBlur={() => applyFilters({ q: filters.q || undefined })}
            />
            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200"
              value={filters.sortBy}
              onChange={(e) =>
                applyFilters({
                  sortBy: e.target.value as ListTarefasParams['sortBy'],
                })
              }
            >
              <option value="createdAt">Ordenar: criação</option>
              <option value="updatedAt">Ordenar: atualização</option>
              <option value="status">Ordenar: status</option>
              <option value="titulo">Ordenar: título</option>
            </select>
            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200"
              value={filters.sortOrder}
              onChange={(e) => applyFilters({ sortOrder: e.target.value as 'asc' | 'desc' })}
            >
              <option value="desc">Mais recentes</option>
              <option value="asc">Mais antigos</option>
            </select>
          </div>
        </section>

        {loading ? (
          <div className="text-center py-20 text-slate-400 font-medium">Carregando tarefas...</div>
        ) : tarefas.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl py-20 text-center text-slate-400">
            Nenhuma tarefa encontrada.
          </div>
        ) : (
          <div className="grid gap-4">
            {tarefas.map((tarefa) => (
              <article
                key={tarefa.id}
                className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex flex-col gap-4"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{tarefa.titulo}</h3>
                    <p className="text-slate-600 text-sm">{tarefa.descricao}</p>
                    {tarefa.local && (
                      <p className="text-xs font-bold text-slate-400 uppercase mt-2">Local: {tarefa.local}</p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${statusColorMap[tarefa.status]}`}
                  >
                    {tarefa.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="text-xs text-slate-500 flex flex-wrap gap-4">
                  <span>Criada: {new Date(tarefa.createdAt).toLocaleString()}</span>
                  {tarefa.funcionarioId && <span>Responsável: {tarefa.funcionarioId}</span>}
                  {tarefa.startedAt && <span>Início: {new Date(tarefa.startedAt).toLocaleString()}</span>}
                  {tarefa.finishedAt && <span>Fim: {new Date(tarefa.finishedAt).toLocaleString()}</span>}
                </div>

                {isAdmin && (
                  <div className="flex flex-wrap gap-2">
                    {tarefa.status === 'PENDENTE' && (
                      <button
                        onClick={() => handleIniciar(tarefa.id)}
                        disabled={actionLoadingId === tarefa.id}
                        className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-black uppercase hover:bg-blue-700 disabled:opacity-60 flex items-center gap-1"
                      >
                        <PlayCircle size={14} /> Iniciar
                      </button>
                    )}
                    {tarefa.status !== 'FINALIZADA' && (
                      <button
                        onClick={() => handleFinalizar(tarefa.id)}
                        disabled={actionLoadingId === tarefa.id}
                        className="px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-black uppercase hover:bg-green-700 disabled:opacity-60 flex items-center gap-1"
                      >
                        <CheckCircle2 size={14} /> Finalizar
                      </button>
                    )}
                    {tarefa.status !== 'PENDENTE' && (
                      <button
                        onClick={() => handleQuickStatusUpdate(tarefa, 'PENDENTE')}
                        disabled={actionLoadingId === tarefa.id}
                        className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-black uppercase hover:bg-amber-700 disabled:opacity-60 flex items-center gap-1"
                      >
                        <Clock3 size={14} /> Marcar Pendente
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        <footer className="mt-6 flex items-center justify-between bg-white border border-slate-100 rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">
            Total: <strong>{meta.total}</strong> tarefas
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={meta.page <= 1}
              onClick={() => applyFilters({ page: meta.page - 1 })}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-50"
            >
              Anterior
            </button>
            <span className="text-xs font-bold text-slate-600">
              Página {meta.page} de {meta.totalPages}
            </span>
            <button
              disabled={meta.page >= meta.totalPages}
              onClick={() => applyFilters({ page: meta.page + 1 })}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-50"
            >
              Próxima
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
