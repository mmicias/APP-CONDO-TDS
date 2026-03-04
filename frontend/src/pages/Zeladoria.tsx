import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getHomeRouteForRole } from '../utils/access';
import {
  AvaliarTarefaInput,
  ListTarefasParams,
  StatusTarefa,
  TipoTarefa,
  ZeladoriaService,
  ZeladoriaTarefa,
} from '../services/zeladoria';
import { ArrowLeft, CheckCircle2, ClipboardCheck, Inbox, PlayCircle, Wrench } from 'lucide-react';
import { LOCAL_TAREFA_OPTIONS } from '../constants/condominio';

const statusColorMap: Record<StatusTarefa, string> = {
  CRIADA: 'bg-slate-100 text-slate-700',
  RECEBIDA: 'bg-amber-100 text-amber-700',
  TRABALHANDO: 'bg-blue-100 text-blue-700',
  FINALIZADA: 'bg-green-100 text-green-700',
  AVALIADA: 'bg-violet-100 text-violet-700',
};

const statusLabelMap: Record<StatusTarefa, string> = {
  CRIADA: 'Criada',
  RECEBIDA: 'Recebida',
  TRABALHANDO: 'Trabalhando',
  FINALIZADA: 'Finalizada',
  AVALIADA: 'Avaliada',
};

const createInitialTaskState = () => ({
  titulo: '',
  descricao: '',
  local: '',
  tipo: 'GERAL' as TipoTarefa,
  empresaNome: '',
  responsavelNome: '',
  servicoNome: '',
  servicoAgendadoAt: '',
});

type FinalizacaoDraft = {
  observacaoFinal: string;
  anexosAntes: File[];
  anexosDepois: File[];
};

type AvaliacaoDraft = {
  nota: AvaliarTarefaInput['nota'];
  comentario: string;
};

const TASK_STATUS_VALUES: StatusTarefa[] = [
  'CRIADA',
  'RECEBIDA',
  'TRABALHANDO',
  'FINALIZADA',
  'AVALIADA',
];

const getInitialStatusFromQuery = (): StatusTarefa | undefined => {
  if (typeof window === 'undefined') return undefined;
  const rawStatus = new URLSearchParams(window.location.search).get('status');
  if (!rawStatus) return undefined;
  return TASK_STATUS_VALUES.includes(rawStatus as StatusTarefa) ? (rawStatus as StatusTarefa) : undefined;
};

export const Zeladoria = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isZelador = user?.role === 'ZELADOR';
  const [tarefas, setTarefas] = useState<ZeladoriaTarefa[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<ListTarefasParams>(() => {
    const initialStatus = getInitialStatusFromQuery();
    return {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      ...(initialStatus ? { status: initialStatus } : {}),
    };
  });
  const [meta, setMeta] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });
  const [newTask, setNewTask] = useState(createInitialTaskState);
  const [finalizacaoDrafts, setFinalizacaoDrafts] = useState<Record<string, FinalizacaoDraft>>({});
  const [avaliacaoDrafts, setAvaliacaoDrafts] = useState<Record<string, AvaliacaoDraft>>({});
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
    void loadTarefas();
  }, []);

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let cancelled = false;

    const connect = async () => {
      try {
        const { data } = await api.post<{ sse_token: string }>('/auth/sse-token');
        if (cancelled) return;

        const baseUrl = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');
        const streamUrl = `${baseUrl}/zeladoria/tarefas/stream?token=${encodeURIComponent(data.sse_token)}`;
        eventSource = new EventSource(streamUrl);

        eventSource.onopen = () => {
          setRealtimeConnected(true);
        };

        eventSource.onmessage = async () => {
          await loadTarefas(filtersRef.current);
        };

        eventSource.onerror = () => {
          setRealtimeConnected(false);
          eventSource?.close();
          eventSource = null;

          if (!cancelled) {
            reconnectTimer = window.setTimeout(() => {
              void connect();
            }, 3000);
          }
        };
      } catch {
        setRealtimeConnected(false);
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
    const isAcompanhamentoPrestador = newTask.tipo === 'ACOMPANHAMENTO_PRESTADOR';

    if (isAcompanhamentoPrestador) {
      const requiredFields = [
        newTask.empresaNome.trim(),
        newTask.responsavelNome.trim(),
        newTask.servicoNome.trim(),
        newTask.servicoAgendadoAt,
      ];

      if (requiredFields.some((field) => !field)) {
        alert('Para tarefa de acompanhamento de prestador, preencha empresa, responsável, serviço e Serviço Agendado.');
        return;
      }
    }

    try {
      await ZeladoriaService.criar({
        titulo: newTask.titulo.trim(),
        descricao: newTask.descricao.trim(),
        local: newTask.local.trim() || undefined,
        tipo: newTask.tipo,
        empresaNome: isAcompanhamentoPrestador ? newTask.empresaNome.trim() : undefined,
        responsavelNome: isAcompanhamentoPrestador ? newTask.responsavelNome.trim() : undefined,
        servicoNome: isAcompanhamentoPrestador ? newTask.servicoNome.trim() : undefined,
        servicoAgendadoAt: isAcompanhamentoPrestador ? newTask.servicoAgendadoAt : undefined,
      });
      setNewTask(createInitialTaskState());
      await loadTarefas({ ...filters, page: 1 });
    } catch (error) {
      console.error(error);
      alert('Não foi possível criar a tarefa.');
    }
  };

  const apiBaseUrl = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');
  const resolveMediaUrl = (url: string) => (url.startsWith('http') ? url : `${apiBaseUrl}${url}`);

  const handleReceber = async (id: string) => {
    try {
      setActionLoadingId(id);
      await ZeladoriaService.receber(id);
      await loadTarefas();
    } catch (error) {
      console.error(error);
      alert('Não foi possível receber a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleIniciar = async (id: string) => {
    try {
      setActionLoadingId(id);
      await ZeladoriaService.iniciar(id);
      await loadTarefas();
    } catch (error) {
      console.error(error);
      alert('Não foi possível iniciar a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getFinalizacaoDraft = (id: string): FinalizacaoDraft =>
    finalizacaoDrafts[id] || { observacaoFinal: '', anexosAntes: [], anexosDepois: [] };

  const updateFinalizacaoDraft = (id: string, patch: Partial<FinalizacaoDraft>) => {
    setFinalizacaoDrafts((prev) => ({
      ...prev,
      [id]: {
        ...getFinalizacaoDraft(id),
        ...patch,
      },
    }));
  };

  const handleFinalizar = async (id: string) => {
    const draft = getFinalizacaoDraft(id);
    if (!draft.observacaoFinal.trim()) {
      alert('Informe a observação de finalização.');
      return;
    }
    try {
      setActionLoadingId(id);
      await ZeladoriaService.finalizar(id, {
        observacaoFinal: draft.observacaoFinal.trim(),
        anexosAntes: draft.anexosAntes,
        anexosDepois: draft.anexosDepois,
      });
      setFinalizacaoDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await loadTarefas();
    } catch (error) {
      console.error(error);
      alert('Não foi possível finalizar a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getAvaliacaoDraft = (id: string): AvaliacaoDraft =>
    avaliacaoDrafts[id] || { nota: 'EXCELENTE', comentario: '' };

  const updateAvaliacaoDraft = (id: string, patch: Partial<AvaliacaoDraft>) => {
    setAvaliacaoDrafts((prev) => ({
      ...prev,
      [id]: {
        ...getAvaliacaoDraft(id),
        ...patch,
      },
    }));
  };

  const handleAvaliar = async (id: string) => {
    const draft = getAvaliacaoDraft(id);

    if (draft.nota === 'BOM' && !draft.comentario.trim()) {
      alert('Comentário é obrigatório quando a nota for BOM.');
      return;
    }

    try {
      setActionLoadingId(id);
      await ZeladoriaService.avaliar(id, {
        nota: draft.nota,
        comentario: draft.comentario.trim() || undefined,
      });

      setAvaliacaoDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });

      await loadTarefas();
    } catch (error) {
      console.error(error);
      alert('Não foi possível avaliar a tarefa.');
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
              to={getHomeRouteForRole(user?.role)}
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
            className="bg-white border border-slate-100 rounded-3xl p-6 mb-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-3"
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
            <select
              required
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.local}
              onChange={(e) => setNewTask((s) => ({ ...s, local: e.target.value }))}
            >
              <option value="">Selecione o local da tarefa</option>
              {LOCAL_TAREFA_OPTIONS.map((local) => (
                <option key={local} value={local}>
                  {local}
                </option>
              ))}
            </select>
            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.tipo}
              onChange={(e) =>
                setNewTask((s) => ({
                  ...s,
                  tipo: e.target.value as TipoTarefa,
                }))
              }
            >
              <option value="GERAL">Tipo: Tarefa Geral</option>
              <option value="ACOMPANHAMENTO_PRESTADOR">Tipo: Acompanhar Prestador de Serviço</option>
            </select>

            {newTask.tipo === 'ACOMPANHAMENTO_PRESTADOR' && (
              <>
                <input
                  required
                  placeholder="Nome da empresa"
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                  value={newTask.empresaNome}
                  onChange={(e) => setNewTask((s) => ({ ...s, empresaNome: e.target.value }))}
                />
                <input
                  required
                  placeholder="Nome do responsável"
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                  value={newTask.responsavelNome}
                  onChange={(e) => setNewTask((s) => ({ ...s, responsavelNome: e.target.value }))}
                />
                <input
                  required
                  placeholder="Serviço a executar"
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                  value={newTask.servicoNome}
                  onChange={(e) => setNewTask((s) => ({ ...s, servicoNome: e.target.value }))}
                />
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600">Serviço Agendado</label>
                  <input
                    required
                    type="datetime-local"
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                    value={newTask.servicoAgendadoAt}
                    onChange={(e) => setNewTask((s) => ({ ...s, servicoAgendadoAt: e.target.value }))}
                  />
                </div>
              </>
            )}

            <button className="bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition px-4 py-3 md:col-span-2">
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
              <option value="CRIADA">Criada</option>
              <option value="RECEBIDA">Recebida</option>
              <option value="TRABALHANDO">Trabalhando</option>
              <option value="FINALIZADA">Finalizada</option>
              <option value="AVALIADA">Avaliada</option>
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
            {tarefas.map((tarefa) => {
              const draft = getFinalizacaoDraft(tarefa.id);
              const avaliacaoDraft = getAvaliacaoDraft(tarefa.id);

              return (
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
                      {tarefa.tipo === 'ACOMPANHAMENTO_PRESTADOR' && (
                        <div className="mt-3 text-xs text-slate-600 space-y-1">
                          {tarefa.empresaNome && (
                            <p>
                              <strong>Empresa:</strong> {tarefa.empresaNome}
                            </p>
                          )}
                          {tarefa.responsavelNome && (
                            <p>
                              <strong>Responsável:</strong> {tarefa.responsavelNome}
                            </p>
                          )}
                          {tarefa.servicoNome && (
                            <p>
                              <strong>Serviço:</strong> {tarefa.servicoNome}
                            </p>
                          )}
                          {tarefa.previstoInicioAt && (
                            <p>
                              <strong>Serviço Agendado:</strong> {new Date(tarefa.previstoInicioAt).toLocaleString()}
                            </p>
                          )}
                          {(tarefa.anexosAntes?.length || 0) > 0 && (
                            <p>
                              <strong>Anexos Antes:</strong>{' '}
                              {tarefa.anexosAntes.map((url, index) => (
                                <a
                                  key={`antes-${tarefa.id}-${index}`}
                                  href={resolveMediaUrl(url)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-600 underline mr-2"
                                >
                                  Arquivo {index + 1}
                                </a>
                              ))}
                            </p>
                          )}
                          {(tarefa.anexosDepois?.length || 0) > 0 && (
                            <p>
                              <strong>Anexos Depois:</strong>{' '}
                              {tarefa.anexosDepois.map((url, index) => (
                                <a
                                  key={`depois-${tarefa.id}-${index}`}
                                  href={resolveMediaUrl(url)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-600 underline mr-2"
                                >
                                  Arquivo {index + 1}
                                </a>
                              ))}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${statusColorMap[tarefa.status]}`}
                    >
                      {statusLabelMap[tarefa.status]}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap gap-4">
                    <span>Criada: {new Date(tarefa.createdAt).toLocaleString()}</span>
                    {tarefa.funcionarioId && <span>Responsável: {tarefa.funcionarioId}</span>}
                    {tarefa.startedAt && <span>Início: {new Date(tarefa.startedAt).toLocaleString()}</span>}
                    {tarefa.finishedAt && <span>Fim: {new Date(tarefa.finishedAt).toLocaleString()}</span>}
                    {tarefa.avaliadoAt && <span>Avaliada: {new Date(tarefa.avaliadoAt).toLocaleString()}</span>}
                  </div>

                  {isZelador && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap gap-2">
                        {tarefa.status === 'CRIADA' && (
                          <button
                            onClick={() => handleReceber(tarefa.id)}
                            disabled={actionLoadingId === tarefa.id}
                            className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-black uppercase hover:bg-amber-700 disabled:opacity-60 flex items-center gap-1"
                          >
                            <Inbox size={14} /> Receber
                          </button>
                        )}
                        {tarefa.status === 'RECEBIDA' && (
                          <button
                            onClick={() => handleIniciar(tarefa.id)}
                            disabled={actionLoadingId === tarefa.id}
                            className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-black uppercase hover:bg-blue-700 disabled:opacity-60 flex items-center gap-1"
                          >
                            <PlayCircle size={14} /> Iniciar
                          </button>
                        )}
                        {tarefa.status === 'TRABALHANDO' && (
                          <button
                            onClick={() => handleFinalizar(tarefa.id)}
                            disabled={actionLoadingId === tarefa.id}
                            className="px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-black uppercase hover:bg-green-700 disabled:opacity-60 flex items-center gap-1"
                          >
                            <CheckCircle2 size={14} /> Finalizar
                          </button>
                        )}
                      </div>

                      {tarefa.status === 'TRABALHANDO' && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3">
                          <textarea
                            placeholder="Observação de finalização"
                            className="md:col-span-3 p-3 rounded-xl bg-white border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            value={draft.observacaoFinal}
                            onChange={(e) => updateFinalizacaoDraft(tarefa.id, { observacaoFinal: e.target.value })}
                          />

                          <div className="p-3 rounded-xl bg-white border border-slate-200">
                            <p className="text-xs font-bold text-slate-600 mb-2">Anexos Antes (Zelador)</p>
                            <input
                              type="file"
                              accept="image/*,video/*"
                              multiple
                              onChange={(e) =>
                                updateFinalizacaoDraft(tarefa.id, {
                                  anexosAntes: Array.from(e.target.files || []),
                                })
                              }
                            />
                            {draft.anexosAntes.length > 0 && (
                              <p className="text-[11px] text-slate-500 mt-2">
                                {draft.anexosAntes.length} arquivo(s) selecionado(s)
                              </p>
                            )}
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-200 md:col-span-2">
                            <p className="text-xs font-bold text-slate-600 mb-2">Anexos Depois (Zelador)</p>
                            <input
                              type="file"
                              accept="image/*,video/*"
                              multiple
                              onChange={(e) =>
                                updateFinalizacaoDraft(tarefa.id, {
                                  anexosDepois: Array.from(e.target.files || []),
                                })
                              }
                            />
                            {draft.anexosDepois.length > 0 && (
                              <p className="text-[11px] text-slate-500 mt-2">
                                {draft.anexosDepois.length} arquivo(s) selecionado(s)
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {isAdmin && tarefa.status === 'FINALIZADA' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-violet-50 border border-violet-200 rounded-2xl p-3">
                      <div className="md:col-span-1">
                        <label className="text-xs font-bold text-slate-600 block mb-1">Nota da avaliação</label>
                        <select
                          className="w-full p-3 rounded-xl bg-white border border-slate-200"
                          value={avaliacaoDraft.nota}
                          onChange={(e) =>
                            updateAvaliacaoDraft(tarefa.id, {
                              nota: e.target.value as AvaliacaoDraft['nota'],
                            })
                          }
                        >
                          <option value="EXCELENTE">EXCELENTE</option>
                          <option value="BOM">BOM</option>
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-slate-600 block mb-1">Comentário</label>
                        <textarea
                          placeholder="Obrigatório quando a nota for BOM"
                          className="w-full p-3 rounded-xl bg-white border border-slate-200 outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                          value={avaliacaoDraft.comentario}
                          onChange={(e) => updateAvaliacaoDraft(tarefa.id, { comentario: e.target.value })}
                        />
                      </div>

                      <div className="md:col-span-3 flex justify-end">
                        <button
                          onClick={() => handleAvaliar(tarefa.id)}
                          disabled={actionLoadingId === tarefa.id}
                          className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-black uppercase hover:bg-violet-700 disabled:opacity-60 flex items-center gap-1"
                        >
                          <ClipboardCheck size={14} /> Avaliar tarefa
                        </button>
                      </div>
                    </div>
                  )}

                  {tarefa.status === 'AVALIADA' && (
                    <div className="bg-violet-50 border border-violet-200 rounded-2xl p-3 text-xs text-slate-700">
                      <p>
                        <strong>Nota:</strong> {tarefa.avaliacaoNota || 'N/A'}
                      </p>
                      {tarefa.avaliacaoComentario && (
                        <p className="mt-1">
                          <strong>Comentário:</strong> {tarefa.avaliacaoComentario}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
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
