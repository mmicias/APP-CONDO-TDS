import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import {
  AvaliarTarefaInput,
  CreateRotinaInput,
  ListTarefasParams,
  PrioridadeTarefa,
  StatusTarefa,
  StatusFluxoTarefa,
  TipoTarefa,
  ZeladoriaRotina,
  ZeladoriaChecklistSemanalResponse,
  ZeladoriaService,
  ZeladoriaTarefa,
} from '../services/zeladoria';
import { ArrowLeft, CheckCircle2, ClipboardCheck, PlayCircle, Wrench } from 'lucide-react';
import { useCondominioLocais } from '../hooks/useCondominioLocais';
import { useBackOrFallback } from '../utils/navigation';

const statusColorMap: Record<StatusTarefa, string> = {
  CRIADA: 'bg-amber-100 text-amber-700',
  RECEBIDA: 'bg-amber-100 text-amber-700',
  TRABALHANDO: 'bg-blue-100 text-blue-700',
  FINALIZADA: 'bg-green-100 text-green-700',
  AVALIADA: 'bg-violet-100 text-violet-700',
};

const statusLabelMap: Record<StatusTarefa, string> = {
  CRIADA: 'Aberta',
  RECEBIDA: 'Aberta',
  TRABALHANDO: 'Em Andamento',
  FINALIZADA: 'Concluído',
  AVALIADA: 'Concluído',
};

const prioridadeColorMap: Record<PrioridadeTarefa, string> = {
  BAIXA: 'bg-emerald-100 text-emerald-700',
  MEDIA: 'bg-amber-100 text-amber-700',
  ALTA: 'bg-rose-100 text-rose-700',
};

const prioridadeLabelMap: Record<PrioridadeTarefa, string> = {
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
};

const STATUS_FLUXO_OPTIONS: Array<{ value: StatusFluxoTarefa; label: string }> = [
  { value: 'ABERTA', label: 'Aberta' },
  { value: 'EM_ANDAMENTO', label: 'Em Andamento' },
  { value: 'CONCLUIDO', label: 'Concluído' },
];

const PRIORIDADE_OPTIONS: Array<{ value: PrioridadeTarefa; label: string }> = [
  { value: 'BAIXA', label: 'Baixa' },
  { value: 'MEDIA', label: 'Média' },
  { value: 'ALTA', label: 'Alta' },
];

const ROTINA_CATEGORIA_OPTIONS = [
  { value: 'ZELADORIA', label: 'Zeladoria' },
  { value: 'LIMPEZA', label: 'Limpeza' },
];

const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_UPLOAD_BYTES = 20 * 1024 * 1024;
const MAX_ATTACHMENTS_PER_STAGE = 10;

const createInitialTaskState = () => ({
  titulo: '',
  descricao: '',
  local: '',
  tipo: 'GERAL' as TipoTarefa,
  prioridade: 'MEDIA' as PrioridadeTarefa,
  status: 'ABERTA' as StatusFluxoTarefa,
  enviarPush: true,
  empresaNome: '',
  responsavelNome: '',
  servicoNome: '',
  servicoAgendadoAt: '',
});

type InicioDraft = {
  anexosAntes: File[];
};

type FinalizacaoDraft = {
  observacaoFinal: string;
  anexosDepois: File[];
};

type ChecklistEvidenciasDraft = {
  anexosConclusao: File[];
};

type AvaliacaoDraft = {
  nota: AvaliarTarefaInput['nota'];
  comentario: string;
};

const TASK_STATUS_VALUES: Array<StatusTarefa | StatusFluxoTarefa> = [
  'ABERTA',
  'EM_ANDAMENTO',
  'CONCLUIDO',
  'CRIADA',
  'RECEBIDA',
  'TRABALHANDO',
  'FINALIZADA',
  'AVALIADA',
];

const DIA_SEMANA_LABEL: Record<number, string> = {
  1: 'Segunda',
  2: 'Terça',
  3: 'Quarta',
  4: 'Quinta',
  5: 'Sexta',
  6: 'Sábado',
  7: 'Domingo',
};

const getCurrentWeekStartDateInput = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = today.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  today.setDate(today.getDate() + diffToMonday);
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const date = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${date}`;
};

type ZeladoriaViewMode = 'geral' | 'minhas' | 'solicitacoes';

const VIEW_MODE_OPTIONS: Array<{ value: ZeladoriaViewMode; label: string }> = [
  { value: 'geral', label: 'Visão Geral' },
  { value: 'minhas', label: 'Rotinas e Histórico' },
  { value: 'solicitacoes', label: 'Solicitações da Administração' },
];

const getStatusFromQuery = (rawStatus: string | null): StatusTarefa | undefined => {
  if (!rawStatus) return undefined;
  return TASK_STATUS_VALUES.includes(rawStatus as StatusTarefa) ? (rawStatus as StatusTarefa) : undefined;
};

const isOpenStatus = (status: StatusTarefa) => status === 'CRIADA' || status === 'RECEBIDA';

const createInitialRotinaState = (): CreateRotinaInput => ({
  diaSemana: 1,
  categoria: 'ZELADORIA',
  titulo: '',
  descricao: '',
  ativa: true,
});
const isConcludedStatus = (status: StatusTarefa) => status === 'FINALIZADA' || status === 'AVALIADA';
const isImageFile = (file: File) => file.type.toLowerCase().startsWith('image/');
const formatFileSizeMb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
const CAMERA_CAPTURE_MODE = 'environment';

const validateEvidenceFiles = (files: File[], stageLabel: string) => {
  if (files.length > MAX_ATTACHMENTS_PER_STAGE) {
    return `Selecione no máximo ${MAX_ATTACHMENTS_PER_STAGE} arquivos em ${stageLabel}.`;
  }

  for (const file of files) {
    const maxBytes = isImageFile(file) ? MAX_IMAGE_UPLOAD_BYTES : MAX_VIDEO_UPLOAD_BYTES;
    if (file.size > maxBytes) {
      const limitLabel = isImageFile(file) ? formatFileSizeMb(MAX_IMAGE_UPLOAD_BYTES) : formatFileSizeMb(MAX_VIDEO_UPLOAD_BYTES);
      return `${file.name} excede o limite de ${limitLabel} para ${stageLabel}.`;
    }
  }

  return null;
};

const mergeEvidenceFiles = (currentFiles: File[], nextFiles: File[]) => [...currentFiles, ...nextFiles];

const getViewModeFromQuery = (rawView: string | null): ZeladoriaViewMode => {
  if (rawView === 'minhas' || rawView === 'solicitacoes') {
    return rawView;
  }
  return 'geral';
};

export const Zeladoria = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: isAdminLikeRole(user?.role) });
  const { loadingLocations, locationOptions } = useCondominioLocais();
  const isAdmin = user?.role === 'ADMIN';
  const isZelador = user?.role === 'ZELADOR';
  const viewMode = useMemo(() => getViewModeFromQuery(searchParams.get('view')), [searchParams]);
  const initialStatus = useMemo(() => getStatusFromQuery(searchParams.get('status')), [searchParams]);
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
  const [newTask, setNewTask] = useState(createInitialTaskState);
  const [inicioDrafts, setInicioDrafts] = useState<Record<string, InicioDraft>>({});
  const [finalizacaoDrafts, setFinalizacaoDrafts] = useState<Record<string, FinalizacaoDraft>>({});
  const [avaliacaoDrafts, setAvaliacaoDrafts] = useState<Record<string, AvaliacaoDraft>>({});
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [checklistSemanal, setChecklistSemanal] = useState<ZeladoriaChecklistSemanalResponse | null>(null);
  const [checklistLoading, setChecklistLoading] = useState(false);
  const [checklistActionId, setChecklistActionId] = useState<string | null>(null);
  const [checklistEvidenciasDrafts, setChecklistEvidenciasDrafts] = useState<Record<string, ChecklistEvidenciasDraft>>({});
  const [checklistWeekStart, setChecklistWeekStart] = useState<string>(getCurrentWeekStartDateInput);
  const [rotinas, setRotinas] = useState<ZeladoriaRotina[]>([]);
  const [rotinasLoading, setRotinasLoading] = useState(false);
  const [rotinaDraft, setRotinaDraft] = useState<CreateRotinaInput>(createInitialRotinaState);
  const [rotinaActionId, setRotinaActionId] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const filtersRef = useRef(filters);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const buildDefaultFilters = (): ListTarefasParams => {
    const next: ListTarefasParams = {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };

    if (isZelador && viewMode === 'solicitacoes') {
      next.status = 'ABERTA';
      return next;
    }

    if (isZelador && viewMode === 'minhas' && user?.id) {
      next.funcionarioId = user.id;
      next.sortBy = 'updatedAt';
      next.sortOrder = 'desc';
      return next;
    }

    if (initialStatus) {
      next.status = initialStatus;
    }

    return next;
  };

  const enforceViewFilters = (next: ListTarefasParams): ListTarefasParams => {
    if (isZelador && viewMode === 'solicitacoes') {
      return {
        ...next,
        status: 'ABERTA',
        funcionarioId: undefined,
      };
    }

    if (isZelador && viewMode === 'minhas' && user?.id) {
      return {
        ...next,
        funcionarioId: user.id,
      };
    }

    return next;
  };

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

  const loadChecklistSemanal = async (weekStart = checklistWeekStart) => {
    try {
      setChecklistLoading(true);
      const res = await ZeladoriaService.listarChecklistSemanal(weekStart);
      setChecklistSemanal(res.data);
    } catch (error) {
      console.error('Erro ao carregar checklist semanal da zeladoria:', error);
    } finally {
      setChecklistLoading(false);
    }
  };

  const loadRotinas = async () => {
    if (!isAdmin) return;
    try {
      setRotinasLoading(true);
      const res = await ZeladoriaService.listarRotinas();
      setRotinas(res.data);
    } catch (error) {
      console.error('Erro ao carregar rotinas da zeladoria:', error);
    } finally {
      setRotinasLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    const next = buildDefaultFilters();
    setFilters(next);
    void loadTarefas(next);
  }, [user?.id, user?.role, viewMode]);

  useEffect(() => {
    if (!user) return;
    if (!isAdmin && !isZelador) return;
    void loadChecklistSemanal(checklistWeekStart);
  }, [user?.id, user?.role, checklistWeekStart]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    void loadRotinas();
  }, [user?.id, user?.role, isAdmin]);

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
          await Promise.all([
            loadTarefas(filtersRef.current),
            loadChecklistSemanal(checklistWeekStart),
          ]);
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
  }, [checklistWeekStart]);

  const applyFilters = async (patch: Partial<ListTarefasParams>) => {
    const merged = { ...filters, ...patch, page: patch.page ?? 1 };
    const next = enforceViewFilters(merged);
    setFilters(next);
    await loadTarefas(next);
  };

  const handleViewModeChange = (nextView: ZeladoriaViewMode) => {
    const nextParams = new URLSearchParams(searchParams);

    if (nextView === 'geral') {
      nextParams.delete('view');
    } else {
      nextParams.set('view', nextView);
      nextParams.delete('status');
    }

    setSearchParams(nextParams, { replace: true });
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
        prioridade: newTask.prioridade,
        status: newTask.status,
        enviarPush: newTask.enviarPush,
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

  const handleCreateRotina = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      setRotinaActionId('create');
      await ZeladoriaService.criarRotina({
        diaSemana: rotinaDraft.diaSemana,
        categoria: String(rotinaDraft.categoria).trim().toUpperCase(),
        titulo: rotinaDraft.titulo.trim(),
        descricao: rotinaDraft.descricao?.trim() || undefined,
        ativa: rotinaDraft.ativa,
      });
      setRotinaDraft(createInitialRotinaState());
      await Promise.all([loadRotinas(), loadChecklistSemanal(checklistWeekStart)]);
    } catch (error) {
      console.error(error);
      alert('Não foi possível criar a rotina de zeladoria.');
    } finally {
      setRotinaActionId(null);
    }
  };

  const apiBaseUrl = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');
  const resolveMediaUrl = (url: string) => (url.startsWith('http') ? url : `${apiBaseUrl}${url}`);

  const getInicioDraft = (id: string): InicioDraft => inicioDrafts[id] || { anexosAntes: [] };

  const updateInicioDraft = (id: string, patch: Partial<InicioDraft>) => {
    setInicioDrafts((prev) => ({
      ...prev,
      [id]: {
        ...getInicioDraft(id),
        ...patch,
      },
    }));
  };

  const handleIniciar = async (id: string) => {
    const draft = getInicioDraft(id);
    try {
      setActionLoadingId(id);
      await ZeladoriaService.iniciar(id, { anexosAntes: draft.anexosAntes });
      setInicioDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await loadTarefas(filtersRef.current);
    } catch (error) {
      console.error(error);
      alert('Não foi possível iniciar a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReceber = async (id: string) => {
    try {
      setActionLoadingId(id);
      await ZeladoriaService.receber(id);
      await loadTarefas(filtersRef.current);
    } catch (error) {
      console.error(error);
      alert('Não foi possível receber a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getFinalizacaoDraft = (id: string): FinalizacaoDraft =>
    finalizacaoDrafts[id] || { observacaoFinal: '', anexosDepois: [] };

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
    try {
      setActionLoadingId(id);
      await ZeladoriaService.finalizar(id, {
        observacaoFinal: draft.observacaoFinal.trim() || undefined,
        anexosDepois: draft.anexosDepois,
      });
      setFinalizacaoDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await loadTarefas(filtersRef.current);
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

      await loadTarefas(filtersRef.current);
    } catch (error) {
      console.error(error);
      alert('Não foi possível avaliar a tarefa.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const getChecklistDraft = (id: string): ChecklistEvidenciasDraft =>
    checklistEvidenciasDrafts[id] || { anexosConclusao: [] };

  const updateChecklistDraft = (id: string, patch: Partial<ChecklistEvidenciasDraft>) => {
    setChecklistEvidenciasDrafts((prev) => ({
      ...prev,
      [id]: {
        ...getChecklistDraft(id),
        ...patch,
      },
    }));
  };

  const clearChecklistDraft = (id: string) => {
    setChecklistEvidenciasDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleConcluirChecklist = async (id: string) => {
    if (!isZelador) return;

    const draft = getChecklistDraft(id);

    try {
      setChecklistActionId(id);

      if (draft.anexosConclusao.length > 0) {
        await ZeladoriaService.atualizarChecklistEvidencias(id, draft);
        clearChecklistDraft(id);
      }

      await ZeladoriaService.alternarChecklistItem(id);
      await loadChecklistSemanal(checklistWeekStart);
    } catch (error) {
      console.error(error);
      alert('Não foi possível concluir a rotina de zeladoria.');
    } finally {
      setChecklistActionId(null);
    }
  };

  const formatWeekRange = (weekStartAt?: string, weekEndAt?: string) => {
    if (!weekStartAt || !weekEndAt) return '';
    const start = new Date(weekStartAt).toLocaleDateString('pt-BR');
    const end = new Date(weekEndAt).toLocaleDateString('pt-BR');
    return `${start} até ${end}`;
  };

  const isMinhasTarefasView = isZelador && viewMode === 'minhas';
  const isSolicitacoesAdminView = isZelador && viewMode === 'solicitacoes';
  const hasFixedStatusByView = isMinhasTarefasView || isSolicitacoesAdminView;

  const pageSubtitle = isSolicitacoesAdminView
    ? 'Solicitações da administração para iniciar, executar e concluir com evidências.'
    : isMinhasTarefasView
      ? 'Acompanhe suas rotinas de zeladoria e o histórico das tarefas recebidas da administração.'
      : 'Gestão de tarefas operacionais do condomínio';

  const tarefasHistorico = useMemo(
    () =>
      isMinhasTarefasView
        ? tarefas.filter((tarefa) => !isOpenStatus(tarefa.status))
        : [],
    [isMinhasTarefasView, tarefas],
  );

  const checklistAgrupadoPorDia = useMemo(
    () =>
      (checklistSemanal?.items || []).reduce(
        (acc, item) => {
          if (!acc[item.diaSemana]) {
            acc[item.diaSemana] = [];
          }
          acc[item.diaSemana].push(item);
          return acc;
        },
        {} as Record<number, ZeladoriaChecklistSemanalResponse['items']>,
      ),
    [checklistSemanal?.items],
  );

  const checklistDias = useMemo(
    () =>
      Object.keys(checklistAgrupadoPorDia)
        .map((dia) => Number(dia))
        .sort((a, b) => a - b)
        .filter((dia) => dia >= 1 && dia <= 7),
    [checklistAgrupadoPorDia],
  );

  const checklistResumoCategorias = useMemo(
    () =>
      checklistSemanal?.summary.categorias.slice().sort((a, b) => a.categoria.localeCompare(b.categoria)) || [],
    [checklistSemanal?.summary.categorias],
  );

  const checklistConcluidasPercentual = useMemo(
    () =>
      checklistSemanal?.summary.total
        ? Math.round((checklistSemanal.summary.concluidas / checklistSemanal.summary.total) * 100)
        : 0,
    [checklistSemanal?.summary.concluidas, checklistSemanal?.summary.total],
  );

  const renderTaskCard = (tarefa: ZeladoriaTarefa) => {
    const inicioDraft = getInicioDraft(tarefa.id);
    const draft = getFinalizacaoDraft(tarefa.id);
    const avaliacaoDraft = getAvaliacaoDraft(tarefa.id);
    const assignedToCurrentZelador = !tarefa.funcionarioId || tarefa.funcionarioId === user?.id;
    const canReceiveTask = isZelador && tarefa.status === 'CRIADA' && assignedToCurrentZelador;
    const canStartTask = isZelador && tarefa.status === 'RECEBIDA' && assignedToCurrentZelador;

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
            <div className="mt-3 flex flex-wrap gap-2">
              <span
                className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${statusColorMap[tarefa.status]}`}
              >
                {statusLabelMap[tarefa.status]}
              </span>
              <span
                className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${prioridadeColorMap[tarefa.prioridade]}`}
              >
                Prioridade {prioridadeLabelMap[tarefa.prioridade]}
              </span>
            </div>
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
              </div>
            )}
          </div>
        </div>

        <div className="text-xs text-slate-500 flex flex-wrap gap-4">
          <span>Criada: {new Date(tarefa.createdAt).toLocaleString()}</span>
          {tarefa.funcionarioId && <span>Responsável: {tarefa.funcionarioId}</span>}
          {tarefa.startedAt && <span>Início: {new Date(tarefa.startedAt).toLocaleString()}</span>}
          {tarefa.finishedAt && <span>Fim: {new Date(tarefa.finishedAt).toLocaleString()}</span>}
          {tarefa.avaliadoAt && <span>Avaliada: {new Date(tarefa.avaliadoAt).toLocaleString()}</span>}
        </div>

        {((tarefa.anexosAntes?.length || 0) > 0 || (tarefa.anexosDepois?.length || 0) > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-black text-slate-600 uppercase mb-2">Antes da execução</p>
              {(tarefa.anexosAntes?.length || 0) === 0 ? (
                <p className="text-xs text-slate-500">Nenhum arquivo enviado.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {tarefa.anexosAntes.map((url, index) => (
                    <a
                      key={`antes-${tarefa.id}-${index}`}
                      href={resolveMediaUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-blue-700 underline break-all"
                    >
                      Arquivo {index + 1}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-black text-slate-600 uppercase mb-2">Depois da execução</p>
              {(tarefa.anexosDepois?.length || 0) === 0 ? (
                <p className="text-xs text-slate-500">Nenhum arquivo enviado.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {tarefa.anexosDepois.map((url, index) => (
                    <a
                      key={`depois-${tarefa.id}-${index}`}
                      href={resolveMediaUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-blue-700 underline break-all"
                    >
                      Arquivo {index + 1}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {isZelador && (
          <div className="flex flex-col gap-3">
            {canReceiveTask && (
              <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-black uppercase text-amber-700">Solicitação da administração</p>
                  <p className="mt-1 text-sm text-slate-700">
                    Receba a tarefa para assumir a execução e manter o status como aberta até o início do atendimento.
                  </p>
                </div>
                <button
                  onClick={() => handleReceber(tarefa.id)}
                  disabled={actionLoadingId === tarefa.id}
                  className="px-4 py-3 rounded-xl bg-amber-600 text-white text-xs font-black uppercase hover:bg-amber-700 disabled:opacity-60"
                >
                  Receber tarefa
                </button>
              </div>
            )}

            {canStartTask && (
              <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_auto] gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-3">
                <div className="rounded-xl bg-white border border-amber-100 p-3">
                  <p className="text-xs font-bold text-slate-700 mb-2">Foto ou vídeo de antes</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <label className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-[11px] font-bold text-slate-700 cursor-pointer">
                      <span>Capturar evidência</span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        capture={CAMERA_CAPTURE_MODE}
                        className="text-[11px] font-medium text-slate-500"
                        onChange={(e) => {
                          const nextFiles = Array.from(e.target.files || []);
                          const mergedFiles = mergeEvidenceFiles(inicioDraft.anexosAntes, nextFiles);
                          const validation = validateEvidenceFiles(mergedFiles, 'antes da execução');
                          if (validation) {
                            alert(validation);
                            e.currentTarget.value = '';
                            return;
                          }

                          updateInicioDraft(tarefa.id, { anexosAntes: mergedFiles });
                        }}
                      />
                      <span className="text-[10px] font-medium text-slate-500">
                        No celular, a câmera é priorizada. No desktop, o navegador usa o seletor de arquivos.
                      </span>
                    </label>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Imagens até {formatFileSizeMb(MAX_IMAGE_UPLOAD_BYTES)} e vídeos até {formatFileSizeMb(MAX_VIDEO_UPLOAD_BYTES)}.
                  </p>
                  {inicioDraft.anexosAntes.length > 0 && (
                    <p className="mt-2 text-[11px] text-slate-600">
                      {inicioDraft.anexosAntes.length} arquivo(s) selecionado(s).
                    </p>
                  )}
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => handleIniciar(tarefa.id)}
                    disabled={actionLoadingId === tarefa.id}
                    className="w-full px-4 py-3 rounded-xl bg-blue-600 text-white text-xs font-black uppercase hover:bg-blue-700 disabled:opacity-60 flex items-center justify-center gap-1"
                  >
                    <PlayCircle size={14} /> Iniciar tarefa
                  </button>
                </div>
              </div>
            )}

            {tarefa.status === 'TRABALHANDO' && (
              <>
                <button
                  onClick={() => handleFinalizar(tarefa.id)}
                  disabled={actionLoadingId === tarefa.id}
                  className="self-start px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-black uppercase hover:bg-green-700 disabled:opacity-60 flex items-center gap-1"
                >
                  <CheckCircle2 size={14} /> Concluir tarefa
                </button>
                <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3">
                  <div className="rounded-xl bg-white border border-slate-200 p-3">
                    <p className="text-xs font-bold text-slate-600 mb-2">Descrição final opcional</p>
                    <textarea
                      placeholder="Descreva o que foi executado, se necessário."
                      className="min-h-32 w-full p-3 rounded-xl bg-white border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      value={draft.observacaoFinal}
                      onChange={(e) => updateFinalizacaoDraft(tarefa.id, { observacaoFinal: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[0.95fr_1.05fr] gap-3">
                    <div className="rounded-xl bg-white border border-slate-200 p-3">
                      <p className="text-xs font-bold text-slate-600 mb-2">Solicitante</p>
                      <div className="text-sm text-slate-700 space-y-1">
                        <p>
                          <strong>Origem:</strong> Administração / Síndica
                        </p>
                        <p>
                          <strong>Status atual:</strong> {statusLabelMap[tarefa.status]}
                        </p>
                        <p>
                          <strong>Prioridade:</strong> {prioridadeLabelMap[tarefa.prioridade]}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200 p-3">
                      <p className="text-xs font-bold text-slate-600 mb-2">Foto ou vídeo de depois</p>
                      <div className="grid grid-cols-1 gap-2">
                        <label className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-[11px] font-bold text-slate-700 cursor-pointer">
                          <span>Capturar evidência</span>
                          <input
                            type="file"
                            accept="image/*,video/*"
                            multiple
                            capture={CAMERA_CAPTURE_MODE}
                            className="text-[11px] font-medium text-slate-500"
                            onChange={(e) => {
                              const nextFiles = Array.from(e.target.files || []);
                              const mergedFiles = mergeEvidenceFiles(draft.anexosDepois, nextFiles);
                              const validation = validateEvidenceFiles(mergedFiles, 'depois da execução');
                              if (validation) {
                                alert(validation);
                                e.currentTarget.value = '';
                                return;
                              }

                              updateFinalizacaoDraft(tarefa.id, {
                                anexosDepois: mergedFiles,
                              });
                            }}
                          />
                          <span className="text-[10px] font-medium text-slate-500">
                            Câmera no celular, seletor de arquivos no desktop.
                          </span>
                        </label>
                      </div>
                      <p className="mt-2 text-[11px] text-slate-500">
                        Imagens até {formatFileSizeMb(MAX_IMAGE_UPLOAD_BYTES)} e vídeos até {formatFileSizeMb(MAX_VIDEO_UPLOAD_BYTES)}.
                      </p>
                      {draft.anexosDepois.length > 0 && (
                        <p className="mt-2 text-[11px] text-slate-600">
                          {draft.anexosDepois.length} arquivo(s) selecionado(s).
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </>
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
  };

  const renderTaskSection = (items: ZeladoriaTarefa[], emptyText: string) => {
    if (items.length === 0) {
      return (
        <div className="bg-white border border-dashed border-slate-200 rounded-3xl py-14 text-center text-slate-400">
          {emptyText}
        </div>
      );
    }

    return <div className="grid gap-4">{items.map(renderTaskCard)}</div>;
  };

  const renderChecklistSemanal = () => {
    if (checklistLoading) {
      return (
        <div className="bg-white border border-slate-100 rounded-3xl p-6 text-sm text-slate-500">
          Carregando rotinas de zeladoria...
        </div>
      );
    }

    if (!checklistSemanal || checklistSemanal.items.length === 0) {
      return (
        <div className="bg-white border border-dashed border-slate-200 rounded-3xl p-6 text-sm text-slate-400">
          Nenhuma rotina cadastrada para a semana.
        </div>
      );
    }

    return (
      <section className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-black text-slate-800">
              Rotinas Zeladoria
            </h2>
            <p className="text-xs text-slate-500">Acompanhamento semanal das rotinas definidas pela síndica.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={checklistWeekStart}
              onChange={(e) => setChecklistWeekStart(e.target.value)}
              className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
            />
            <span className="text-[11px] font-bold text-slate-500">
              Semana: {formatWeekRange(checklistSemanal.weekStartAt, checklistSemanal.weekEndAt)}
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] text-slate-500 uppercase font-bold">Total</p>
            <p className="text-lg font-black text-slate-800">{checklistSemanal.summary.total}</p>
          </div>
          <div className="rounded-xl border border-green-200 bg-green-50 px-3 py-2">
            <p className="text-[11px] text-green-700 uppercase font-bold">Concluídas</p>
            <p className="text-lg font-black text-green-700">{checklistSemanal.summary.concluidas}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
            <p className="text-[11px] text-amber-700 uppercase font-bold">Pendentes</p>
            <p className="text-lg font-black text-amber-700">{checklistSemanal.summary.pendentes}</p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2">
            <p className="text-[11px] text-blue-700 uppercase font-bold">Progresso</p>
            <p className="text-lg font-black text-blue-700">{checklistConcluidasPercentual}%</p>
          </div>
        </div>

        {checklistResumoCategorias.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {checklistResumoCategorias.map((categoria) => (
              <span
                key={`cat-${categoria.categoria}`}
                className="text-[11px] font-bold uppercase px-2 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-600"
              >
                {categoria.categoria}: {categoria.concluidas}/{categoria.total}
              </span>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {checklistDias.map((dia) => (
            <div key={`dia-${dia}`} className="border border-slate-200 rounded-2xl p-3 bg-slate-50">
              <h3 className="text-sm font-black text-slate-700 mb-2">{DIA_SEMANA_LABEL[dia]}</h3>
              <div className="space-y-2">
                {(checklistAgrupadoPorDia[dia] || []).map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3 ${
                      item.concluida ? 'border-green-200 bg-green-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex-1">
                      {(() => {
                        const draft = getChecklistDraft(item.id);
                        const hasUploadedEvidence = item.anexosConclusao.length > 0 || draft.anexosConclusao.length > 0;
                        return (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-slate-800">{item.titulo}</p>
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                                {item.categoria}
                              </span>
                              {item.concluida ? (
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-green-200 text-green-800">
                                  Concluída
                                </span>
                              ) : (
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                                  Pendente
                                </span>
                              )}
                            </div>
                            {item.descricao && <p className="text-xs text-slate-600 mt-1">{item.descricao}</p>}
                            <div className="mt-3 grid grid-cols-1 xl:grid-cols-[1fr_auto] gap-3">
                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                <p className="text-[11px] font-bold text-slate-600 mb-2">Foto da tarefa concluída</p>
                                <label className="inline-flex items-center justify-center rounded-xl bg-white border border-slate-200 px-4 py-3 text-[11px] font-black uppercase text-slate-700 cursor-pointer hover:bg-slate-100">
                                  Abrir câmera para tirar a foto
                                  <input
                                    type="file"
                                    accept="image/*"
                                    capture={CAMERA_CAPTURE_MODE}
                                    disabled={!isZelador || checklistActionId === item.id || item.concluida}
                                    className="hidden"
                                    onChange={(e) => {
                                      const nextFiles = Array.from(e.target.files || []).slice(0, 1);
                                      const mergedFiles = nextFiles;
                                      const validation = validateEvidenceFiles(mergedFiles, 'conclusão da rotina');
                                      if (validation) {
                                        alert(validation);
                                        e.currentTarget.value = '';
                                        return;
                                      }

                                      updateChecklistDraft(item.id, { anexosConclusao: mergedFiles });
                                    }}
                                  />
                                </label>
                                <p className="mt-2 text-[11px] text-slate-500">
                                  {draft.anexosConclusao.length > 0
                                    ? 'Foto capturada e pronta para concluir a rotina.'
                                    : item.anexosConclusao.length > 0
                                      ? `${item.anexosConclusao.length} foto(s) já enviada(s).`
                                      : 'Tire uma foto para liberar a conclusão da tarefa.'}
                                </p>
                              </div>

                              <div className="flex items-end">
                                <button
                                  type="button"
                                  onClick={() => handleConcluirChecklist(item.id)}
                                  disabled={!isZelador || item.concluida || checklistActionId === item.id || !hasUploadedEvidence}
                                  className="w-full xl:w-auto px-4 py-3 rounded-xl bg-slate-800 text-white text-[11px] font-black uppercase hover:bg-slate-900 disabled:opacity-60"
                                >
                                  Concluir Tarefa
                                </button>
                              </div>
                            </div>
                            {(item.anexosConclusao?.length || 0) > 0 && (
                              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
                                <p className="text-[11px] font-bold text-slate-600 mb-2">Fotos da conclusão</p>
                                <div className="flex flex-wrap gap-2">
                                  {item.anexosConclusao.map((url, index) => (
                                    <a
                                      key={`checklist-conclusao-${item.id}-${index}`}
                                      href={resolveMediaUrl(url)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[11px] font-semibold text-blue-700 underline break-all"
                                    >
                                      Foto {index + 1}
                                    </a>
                                  ))}
                                </div>
                              </div>
                            )}
                            {item.concluidaAt && (
                              <p className="text-[11px] text-slate-500 mt-1">
                                Concluída em {new Date(item.concluidaAt).toLocaleString('pt-BR')}
                                {item.concluidaPorNome ? ` por ${item.concluidaPorNome}` : ''}
                              </p>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100 transition"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                <Wrench className="text-blue-600" size={22} />
                Zeladoria
              </h1>
              <p className="text-slate-500 text-sm">{pageSubtitle}</p>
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
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
          <form
            onSubmit={handleCreate}
            className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <div className="md:col-span-2">
              <h2 className="text-base font-black text-slate-800">Solicitação da administração</h2>
              <p className="text-xs text-slate-500 mt-1">Crie tarefas operacionais para a equipe de zeladoria.</p>
            </div>
            <input
              required
              placeholder="Título da tarefa"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.titulo}
              onChange={(e) => setNewTask((s) => ({ ...s, titulo: e.target.value }))}
            />
            <input
              required
              placeholder="Descrição da tarefa"
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.descricao}
              onChange={(e) => setNewTask((s) => ({ ...s, descricao: e.target.value }))}
            />
            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.status}
              onChange={(e) => setNewTask((s) => ({ ...s, status: e.target.value as StatusFluxoTarefa }))}
            >
              {STATUS_FLUXO_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Status: {option.label}
                </option>
              ))}
            </select>
            <select
              required
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.local}
              onChange={(e) => setNewTask((s) => ({ ...s, local: e.target.value }))}
              disabled={loadingLocations || locationOptions.length === 0}
            >
              <option value="">{loadingLocations ? 'Carregando locais...' : 'Selecione o local da tarefa'}</option>
              {locationOptions.map((local) => (
                <option key={local} value={local}>
                  {local}
                </option>
              ))}
            </select>
            <select
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
              value={newTask.prioridade}
              onChange={(e) =>
                setNewTask((s) => ({
                  ...s,
                  prioridade: e.target.value as PrioridadeTarefa,
                }))
              }
            >
              {PRIORIDADE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Prioridade: {option.label}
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

            <label className="md:col-span-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={newTask.enviarPush}
                onChange={(e) => setNewTask((s) => ({ ...s, enviarPush: e.target.checked }))}
                className="h-4 w-4 accent-blue-600"
              />
              Enviar notificação push para a zeladoria ao salvar
            </label>

            <button className="bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition px-4 py-3 md:col-span-2">
              Criar solicitação da administração
            </button>
          </form>

          <section className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
            <form onSubmit={handleCreateRotina} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <h2 className="text-base font-black text-slate-800">Criar Rotina</h2>
                <p className="text-xs text-slate-500 mt-1">Defina as tarefas diárias que devem aparecer em Rotinas Zeladoria.</p>
              </div>
              <select
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                value={rotinaDraft.diaSemana}
                onChange={(e) => setRotinaDraft((s) => ({ ...s, diaSemana: Number(e.target.value) }))}
              >
                {Object.entries(DIA_SEMANA_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    Dia: {label}
                  </option>
                ))}
              </select>
              <select
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
                value={rotinaDraft.categoria}
                onChange={(e) => setRotinaDraft((s) => ({ ...s, categoria: e.target.value }))}
              >
                {ROTINA_CATEGORIA_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    Categoria: {option.label}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Título da rotina"
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 md:col-span-2"
                value={rotinaDraft.titulo}
                onChange={(e) => setRotinaDraft((s) => ({ ...s, titulo: e.target.value }))}
              />
              <input
                placeholder="Descrição da rotina"
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 md:col-span-2"
                value={rotinaDraft.descricao || ''}
                onChange={(e) => setRotinaDraft((s) => ({ ...s, descricao: e.target.value }))}
              />
              <label className="md:col-span-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={!!rotinaDraft.ativa}
                  onChange={(e) => setRotinaDraft((s) => ({ ...s, ativa: e.target.checked }))}
                  className="h-4 w-4 accent-blue-600"
                />
                Rotina ativa para a semana
              </label>
              <button
                type="submit"
                disabled={rotinaActionId === 'create'}
                className="bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-900 transition px-4 py-3 md:col-span-2 disabled:opacity-60"
              >
                Criar Rotina
              </button>
            </form>

            <div className="mt-4">
              <h3 className="text-xs font-black uppercase text-slate-500 mb-2">Rotinas cadastradas</h3>
              {rotinasLoading ? (
                <p className="text-xs text-slate-500">Carregando rotinas...</p>
              ) : rotinas.length === 0 ? (
                <p className="text-xs text-slate-500">Nenhuma rotina cadastrada ainda.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-auto pr-1">
                  {rotinas.map((rotina) => (
                    <div key={rotina.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {DIA_SEMANA_LABEL[rotina.diaSemana]}
                        </span>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                          {rotina.categoria}
                        </span>
                        {!rotina.ativa && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                            Inativa
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-slate-800 mt-2">{rotina.titulo}</p>
                      {rotina.descricao && <p className="text-xs text-slate-500 mt-1">{rotina.descricao}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
          </div>
        )}

        {isAdmin && <div className="mb-6">{renderChecklistSemanal()}</div>}

        {isZelador && (
          <section className="bg-white border border-slate-100 rounded-3xl p-5 mb-6 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Visões do módulo</p>
                <h2 className="mt-1 text-base font-black text-slate-800">Escolha como deseja acompanhar a zeladoria</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {VIEW_MODE_OPTIONS.map((option) => {
                  const isActive = viewMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleViewModeChange(option.value)}
                      className={`rounded-full border px-4 py-2 text-xs font-black transition-all ${
                        isActive
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <section className="bg-white border border-slate-100 rounded-3xl p-5 mb-6 shadow-sm">
          <div className={`grid grid-cols-1 ${hasFixedStatusByView ? 'md:grid-cols-4' : 'md:grid-cols-5'} gap-3`}>
            {!hasFixedStatusByView && (
              <select
                className="p-3 rounded-xl bg-slate-50 border border-slate-200"
                value={filters.status || ''}
                onChange={(e) =>
                  applyFilters({ status: (e.target.value || undefined) as StatusTarefa | undefined })
                }
              >
                <option value="">Todos status</option>
                <option value="ABERTA">Aberta</option>
                <option value="EM_ANDAMENTO">Em andamento</option>
                <option value="CONCLUIDO">Concluído</option>
              </select>
            )}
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
              <option value="prioridade">Ordenar: prioridade</option>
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
        ) : isMinhasTarefasView ? (
          <div className="space-y-6">
            {renderChecklistSemanal()}

            <section>
              <header className="mb-3">
                <h2 className="text-base font-black text-slate-800">Histórico de solicitações da administração</h2>
                <p className="text-xs text-slate-500">
                  Acompanhe aqui as rotinas registradas e as tarefas concluídas pela zeladoria.
                </p>
              </header>
              {renderTaskSection(
                tarefasHistorico,
                'Nenhuma solicitação recebida no histórico até o momento.',
              )}
            </section>
          </div>
        ) : tarefas.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl py-20 text-center text-slate-400">
            Nenhuma tarefa encontrada.
          </div>
        ) : (
          <div className="grid gap-4">{tarefas.map(renderTaskCard)}</div>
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
