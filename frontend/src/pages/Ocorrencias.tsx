import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeLocation,
  sanitizeText,
} from '../utils/formRules';
import { 
  AlertCircle, Send, CheckCircle, Clock, 
  Camera, MapPin, ArrowLeft,
  Film, X, Mic, Paperclip
} from 'lucide-react';

type OcorrenciaStatusFilter = 'TODOS' | 'ABERTO' | 'EM_ANDAMENTO' | 'RESOLVIDO';

const STATUS_FILTER_OPTIONS: Array<{ value: OcorrenciaStatusFilter; label: string }> = [
  { value: 'TODOS', label: 'Todas' },
  { value: 'ABERTO', label: 'Abertas' },
  { value: 'EM_ANDAMENTO', label: 'Em andamento' },
  { value: 'RESOLVIDO', label: 'Resolvidas' },
];

const normalizeStatusFilter = (value: string | null): OcorrenciaStatusFilter => {
  if (value === 'ABERTO' || value === 'EM_ANDAMENTO' || value === 'RESOLVIDO') {
    return value;
  }
  return 'TODOS';
};

export const Ocorrencias = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: isAdminLikeRole(user?.role) });
  const isOperationalScope = isAdminLikeRole(user?.role) || user?.role === 'ZELADOR';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusFilter, setStatusFilter] = useState<OcorrenciaStatusFilter>(() => normalizeStatusFilter(searchParams.get('status')));
  
  const [lista, setLista] = useState([]);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [form, setForm] = useState({ titulo: '', descricao: '', local: '' });
  const [fieldErrors, setFieldErrors] = useState<{ titulo?: string; descricao?: string; local?: string }>({});
  const [respostasDraft, setRespostasDraft] = useState<Record<string, string>>({});
  const [statusLoadingId, setStatusLoadingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  // URL base para renderizar anexos da API no mesmo ambiente do frontend/dispositivo móvel
  const API_URL = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ocorrencias');
      setLista(res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    setStatusFilter(normalizeStatusFilter(searchParams.get('status')));
  }, [searchParams]);

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let cancelled = false;

    const connect = async () => {
      try {
        const { data } = await api.post<{ sse_token: string }>('/auth/sse-token');
        if (cancelled) return;

        const streamUrl = `${API_URL}/ocorrencias/stream?token=${encodeURIComponent(data.sse_token)}`;
        eventSource = new EventSource(streamUrl);

        eventSource.onopen = () => {
          setRealtimeConnected(true);
        };

        eventSource.onmessage = async () => {
          await loadData();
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

  const updateOcorrenciaStatus = async (id: string, status: 'ABERTO' | 'EM_ANDAMENTO' | 'RESOLVIDO') => {
    try {
      setStatusLoadingId(id);
      const observacaoAtendimento = respostasDraft[id]?.trim();
      await api.patch(`/ocorrencias/${id}/status`, {
        status,
        ...(observacaoAtendimento ? { observacaoAtendimento } : {}),
      });
      setRespostasDraft((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await loadData();
    } catch (error) {
      console.error(error);
      alert('Não foi possível atualizar o status da ocorrência.');
    } finally {
      setStatusLoadingId(null);
    }
  };

  const ocorrenciasFiltradas = useMemo(() => {
    if (statusFilter === 'TODOS') return lista;
    return lista.filter((item: any) => item.status === statusFilter);
  }, [lista, statusFilter]);

  const statusCounts = useMemo(
    () => ({
      TODAS: lista.length,
      ABERTO: lista.filter((item: any) => item.status === 'ABERTO').length,
      EM_ANDAMENTO: lista.filter((item: any) => item.status === 'EM_ANDAMENTO').length,
      RESOLVIDO: lista.filter((item: any) => item.status === 'RESOLVIDO').length,
    }),
    [lista],
  );

  const handleStatusFilterChange = (nextFilter: OcorrenciaStatusFilter) => {
    setStatusFilter(nextFilter);
    const nextParams = new URLSearchParams(searchParams);

    if (nextFilter === 'TODOS') {
      nextParams.delete('status');
    } else {
      nextParams.set('status', nextFilter);
    }

    setSearchParams(nextParams, { replace: true });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setArquivo(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fieldErrors.titulo || fieldErrors.descricao || fieldErrors.local) {
      alert('Revise os campos destacados antes de continuar.');
      return;
    }
    const formData = new FormData();
    formData.append('titulo', form.titulo);
    formData.append('descricao', form.descricao);
    formData.append('local', form.local);
    if (arquivo) formData.append('file', arquivo);

    try {
      await api.post('/ocorrencias', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setForm({ titulo: '', descricao: '', local: '' });
      setArquivo(null);
      setPreview(null);
      loadData();
    } catch (err) { alert("Erro ao enviar. Verifique o tamanho."); }
  };

  const updateField = (
    field: 'titulo' | 'descricao' | 'local',
    rawValue: string,
    maxLength: number,
    sanitizer: (value: string) => string,
    allowedMessage: string,
  ) => {
    const nextValue = normalizeForInput(rawValue, sanitizer, maxLength);
    setForm((current) => ({ ...current, [field]: nextValue }));
    setFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, allowedMessage, maxLength),
    }));
  };

  // RENDERIZADOR QUE CORRIGE URLS ANTIGAS E NOVAS
  const renderMedia = (fotoURL: string, isPreview = false) => {
    let finalUrl = "";

    if (isPreview) {
      finalUrl = fotoURL; // Blob local
    } else {
      // Se a URL já começar com http ou /, usamos ela, senão montamos o caminho
      if (fotoURL.startsWith('http')) {
        finalUrl = fotoURL;
      } else if (fotoURL.startsWith('/')) {
        finalUrl = `${API_URL}${fotoURL}`;
      } else {
        finalUrl = `${API_URL}/ocorrencias/file_ocorrencia/${fotoURL}`;
      }
    }

    const ext = fotoURL.split('.').pop()?.toLowerCase();
    const isVideo = ['mp4', 'webm', 'mov', 'quicktime'].includes(ext || '') || (isPreview && arquivo?.type.includes('video'));
    const isAudio = ['mp3', 'wav', 'm4a', 'aac'].includes(ext || '') || (isPreview && arquivo?.type.includes('audio'));

    if (isVideo) {
      return (
        <video controls className="w-full h-full object-contain bg-black" preload="metadata">
          <source src={finalUrl} />
        </video>
      );
    }

    if (isAudio) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 p-4">
          <Mic className="text-blue-500 mb-2" size={isPreview ? 32 : 24} />
          <audio src={finalUrl} controls className="w-full scale-75" />
        </div>
      );
    }

    return (
      <img 
        src={finalUrl} 
        className="w-full h-full object-contain bg-slate-100" 
        alt="Anexo" 
        onClick={() => !isPreview && window.open(finalUrl, '_blank', 'noopener,noreferrer')}
      />
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        
        <header className="mb-8 flex items-center gap-4">
          <button onClick={goBack} className="p-2 bg-white rounded-xl shadow-sm hover:text-blue-600 transition-all">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Ocorrências</h1>
          <span
            className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${
              realtimeConnected ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {realtimeConnected ? 'Tempo real: conectado' : 'Tempo real: reconectando'}
          </span>
        </header>

        <section className="mb-6 rounded-[1.8rem] border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Filtro de status</p>
              <h2 className="mt-1 text-sm font-black text-slate-800">Selecione a fila que deseja acompanhar</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTER_OPTIONS.map((option) => {
                const isActive = statusFilter === option.value;
                const count =
                  option.value === 'TODOS'
                    ? statusCounts.TODAS
                    : option.value === 'ABERTO'
                      ? statusCounts.ABERTO
                      : option.value === 'EM_ANDAMENTO'
                        ? statusCounts.EM_ANDAMENTO
                        : statusCounts.RESOLVIDO;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleStatusFilterChange(option.value)}
                    className={`rounded-full border px-4 py-2 text-xs font-black transition-all ${
                      isActive
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {option.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {user?.role === 'MORADOR' && (
          <section className="bg-white rounded-[2rem] p-6 shadow-sm mb-10 border border-slate-100">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">Título</label>
                  <input
                    required
                    type="text"
                    maxLength={FIELD_LIMITS.titulo}
                    placeholder="Título"
                    className="w-full p-4 bg-slate-50 rounded-xl outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
                    value={form.titulo}
                    onChange={e => updateField('titulo', e.target.value, FIELD_LIMITS.titulo, sanitizeText, ALLOWED_MESSAGES.texto)}
                  />
                  {fieldErrors.titulo && <p className="mt-1 text-xs text-red-600">{fieldErrors.titulo}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">Local</label>
                  <input
                    required
                    type="text"
                    maxLength={FIELD_LIMITS.local}
                    placeholder="Local"
                    className="w-full p-4 bg-slate-50 rounded-xl outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
                    value={form.local}
                    onChange={e => updateField('local', e.target.value, FIELD_LIMITS.local, sanitizeLocation, ALLOWED_MESSAGES.apto)}
                  />
                  {fieldErrors.local && <p className="mt-1 text-xs text-red-600">{fieldErrors.local}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">Descrição</label>
                  <textarea
                    required
                    maxLength={FIELD_LIMITS.descricaoMedia}
                    placeholder="Descrição..."
                    className="w-full p-4 bg-slate-50 rounded-xl outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 h-28"
                    value={form.descricao}
                    onChange={e => updateField('descricao', e.target.value, FIELD_LIMITS.descricaoMedia, sanitizeText, ALLOWED_MESSAGES.texto)}
                  />
                  {fieldErrors.descricao && <p className="mt-1 text-xs text-red-600">{fieldErrors.descricao}</p>}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                {/* PREVIEW COM TAMANHO TRAVADO EM QUADRADO */}
                <div className="relative w-full aspect-square md:aspect-auto md:h-full max-h-[250px] bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 overflow-hidden flex items-center justify-center">
                  {preview ? (
                    <div className="w-full h-full relative">
                      {renderMedia(preview, true)}
                      <button type="button" onClick={() => {setPreview(null); setArquivo(null)}} className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full shadow-lg z-10"><X size={16}/></button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 p-4 w-full">
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-slate-100 hover:bg-blue-50 transition-all">
                        <Camera size={24} className="text-slate-400" />
                        <span className="text-[9px] font-bold mt-2 uppercase">Capturar evidência</span>
                        <span className="text-[10px] font-medium mt-1 text-slate-500 text-center">
                          Câmera no celular, seletor de arquivos no desktop.
                        </span>
                      </button>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" className="hidden" accept="image/*,video/*,audio/*" capture="environment" onChange={handleFileChange} />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-xl font-black uppercase tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all">Publicar</button>
              </div>
            </form>
          </section>
        )}

        <div className="space-y-6">
          {ocorrenciasFiltradas.length === 0 && (
            <div className="rounded-[2rem] border border-dashed border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-400 shadow-sm">
              Nenhuma ocorrência encontrada para o filtro selecionado.
            </div>
          )}

          {ocorrenciasFiltradas.map((item: any) => (
            <div key={item.id} className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-slate-100 flex flex-col md:flex-row h-auto md:h-64">
              
              {/* ÁREA DA MÍDIA (CARD ANTIGO E NOVO) */}
              <div className="w-full md:w-80 h-56 md:h-full bg-slate-900 shrink-0 flex items-center justify-center overflow-hidden border-r border-slate-50">
                {item.fotoURL ? renderMedia(item.fotoURL) : (
                  <div className="flex flex-col items-center opacity-20">
                    <AlertCircle size={32} className="text-white" />
                    <span className="text-[10px] font-black mt-2 text-white uppercase">Sem anexo</span>
                  </div>
                )}
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                      item.status === 'RESOLVIDO'
                        ? 'bg-green-100 text-green-600'
                        : item.status === 'EM_ANDAMENTO'
                          ? 'bg-blue-100 text-blue-600'
                          : 'bg-amber-100 text-amber-600'
                    }`}>
                      {item.status}
                    </span>
                    <span className="text-slate-400 text-[10px] font-bold flex items-center gap-1">
                      <Clock size={12} /> {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-slate-800 uppercase truncate">{item.titulo}</h3>
                  <p className="text-slate-400 text-[10px] font-bold flex items-center gap-1 mb-2 uppercase"><MapPin size={12}/> {item.local}</p>
                  <p className="text-slate-600 text-sm line-clamp-3 leading-relaxed">{item.descricao}</p>

                  {(item.observacaoAtendimento || item.atendidoPorNome || item.atendidoEm) && (
                    <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
                      <p className="text-[10px] font-black uppercase tracking-wide text-blue-700">
                        Retorno de Atendimento
                      </p>
                      {item.observacaoAtendimento && (
                        <p className="text-xs text-slate-700 mt-1 whitespace-pre-line">{item.observacaoAtendimento}</p>
                      )}
                      {(item.atendidoPorNome || item.atendidoEm) && (
                        <p className="text-[10px] text-slate-500 mt-1">
                          {item.atendidoPorNome ? `Atendido por ${item.atendidoPorNome}` : 'Atendimento registrado'}
                          {item.atendidoEm ? ` em ${new Date(item.atendidoEm).toLocaleString('pt-BR')}` : ''}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {isOperationalScope && (
                  <div className="mt-4 pt-4 border-t border-slate-50">
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.2fr)] gap-3 lg:gap-4 items-start">
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-wide text-slate-500">Solicitante</p>
                        <div className="text-[10px] font-black text-blue-700 bg-blue-50 px-3 py-2 rounded-lg break-words">
                          👤 {item.morador?.nome || 'Morador'} | Apto {item.morador?.apto || '-'}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                          Resposta do atendimento
                        </label>
                        <textarea
                          placeholder="Resposta/observação de atendimento (visível ao morador)"
                          className="w-full min-h-[108px] md:min-h-[120px] p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs leading-relaxed resize-y"
                          value={respostasDraft[item.id] || ''}
                          onChange={(e) =>
                            setRespostasDraft((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                        />
                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          {item.status === 'ABERTO' && (
                            <button
                              onClick={() => updateOcorrenciaStatus(item.id, 'EM_ANDAMENTO')}
                              disabled={statusLoadingId === item.id}
                              className="bg-blue-600 text-white px-4 py-2 rounded-xl text-[10px] font-black hover:bg-blue-700 disabled:opacity-60"
                            >
                              ATENDER
                            </button>
                          )}
                          {item.status !== 'RESOLVIDO' && (
                            <button
                              onClick={() => updateOcorrenciaStatus(item.id, 'RESOLVIDO')}
                              disabled={statusLoadingId === item.id}
                              className="bg-green-600 text-white px-4 py-2 rounded-xl text-[10px] font-black hover:bg-green-700 disabled:opacity-60"
                            >
                              RESOLVER
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
