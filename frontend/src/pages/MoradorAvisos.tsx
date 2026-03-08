import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Camera, Droplets, Hammer, Megaphone, PlusSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getHomeRouteForRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';
import {
  CreateMoradorAvisoInput,
  MoradorAviso,
  MoradorService,
  StatusMoradorAviso,
  TipoMoradorAviso,
} from '../services/morador';

const statusLabelMap: Record<StatusMoradorAviso, string> = {
  INICIADO: 'Iniciado',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDO: 'Concluído',
};

const tipoLabelMap: Record<TipoMoradorAviso, string> = {
  OBRA: 'Obra',
  VAZAMENTO: 'Vazamento',
  INFORME: 'Informe',
  OUTROS: 'Outros',
};

const statusClassMap: Record<StatusMoradorAviso, string> = {
  INICIADO: 'bg-amber-100 text-amber-700',
  EM_ANDAMENTO: 'bg-blue-100 text-blue-700',
  CONCLUIDO: 'bg-green-100 text-green-700',
};

const API_URL = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');
const CAMERA_CAPTURE_MODE = 'environment';
const MAX_AVISO_PHOTO_BYTES = 15 * 1024 * 1024;

function toAbsoluteUrl(url: string) {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

function validateMoradorAvisoFiles(files: File[], stageLabel: string) {
  for (const file of files) {
    if (file.size > MAX_AVISO_PHOTO_BYTES) {
      return `${file.name} excede o limite de 15 MB em ${stageLabel}.`;
    }
  }

  return null;
}

export const MoradorAvisos = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role));
  const isAdmin = user?.role === 'ADMIN';

  const [avisos, setAvisos] = useState<MoradorAviso[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusMoradorAviso | ''>('');
  const [tipoFilter, setTipoFilter] = useState<TipoMoradorAviso | ''>('');
  const [form, setForm] = useState<CreateMoradorAvisoInput>({
    titulo: '',
    descricao: '',
    detalhes: '',
    tipo: 'OBRA',
    status: 'INICIADO',
    fotosAntes: [],
    fotosDepois: [],
  });

  const latestFiltersRef = useRef({ status: statusFilter, tipo: tipoFilter });

  useEffect(() => {
    latestFiltersRef.current = { status: statusFilter, tipo: tipoFilter };
  }, [statusFilter, tipoFilter]);

  const loadAvisos = async (nextStatus = statusFilter, nextTipo = tipoFilter) => {
    try {
      setLoading(true);
      const res = await MoradorService.listar({
        page: 1,
        limit: 50,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        status: nextStatus || undefined,
        tipo: nextTipo || undefined,
      });
      setAvisos(res.data.items);
    } catch (error) {
      console.error('Erro ao carregar avisos:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAvisos();
  }, []);

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let cancelled = false;

    const connect = async () => {
      try {
        const { data } = await api.post<{ sse_token: string }>('/auth/sse-token');
        if (cancelled) return;

        const streamUrl = `${API_URL}/morador/avisos/stream?token=${encodeURIComponent(data.sse_token)}`;
        eventSource = new EventSource(streamUrl);

        eventSource.onmessage = () => {
          const { status, tipo } = latestFiltersRef.current;
          void loadAvisos(status, tipo);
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

  const groupedPhotos = (aviso: MoradorAviso) => {
    const fotosAntes = aviso.fotos.filter((foto) => foto.tipo === 'ANTES');
    const fotosDepois = aviso.fotos.filter((foto) => foto.tipo === 'DEPOIS');
    return { fotosAntes, fotosDepois };
  };

  const previewBefore = useMemo(() => (form.fotosAntes || []).map((file) => URL.createObjectURL(file)), [form.fotosAntes]);
  const previewAfter = useMemo(() => (form.fotosDepois || []).map((file) => URL.createObjectURL(file)), [form.fotosDepois]);

  useEffect(() => {
    return () => {
      previewBefore.forEach((url) => URL.revokeObjectURL(url));
      previewAfter.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewBefore, previewAfter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await MoradorService.criar({
        ...form,
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim(),
        detalhes: form.detalhes?.trim() || undefined,
      });

      setForm({
        titulo: '',
        descricao: '',
        detalhes: '',
        tipo: 'OBRA',
        status: 'INICIADO',
        fotosAntes: [],
        fotosDepois: [],
      });

      await loadAvisos();
    } catch (error) {
      console.error(error);
      alert('Não foi possível publicar o aviso.');
    }
  };

  const handleStatusUpdate = async (avisoId: string, status: StatusMoradorAviso) => {
    try {
      await MoradorService.atualizarStatus(avisoId, status);
      await loadAvisos();
    } catch (error) {
      console.error(error);
      alert('Não foi possível atualizar o status.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={goBack} className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-800">Avisos do Morador</h1>
              <p className="text-slate-500 text-sm">Comunique obras, vazamentos e atualizações no apartamento</p>
            </div>
          </div>
        </header>

        <form onSubmit={handleCreate} className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-700 font-bold">
            <PlusSquare size={18} className="text-blue-600" />
            Novo aviso
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              placeholder="Título (ex.: Obras no apto 302)"
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={form.titulo}
              onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
            />
            <select
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={form.tipo}
              onChange={(e) => setForm((prev) => ({ ...prev, tipo: e.target.value as TipoMoradorAviso }))}
            >
              <option value="OBRA">Obra</option>
              <option value="VAZAMENTO">Vazamento</option>
              <option value="INFORME">Informe</option>
              <option value="OUTROS">Outros</option>
            </select>
          </div>

          <textarea
            required
            placeholder="Descrição"
            className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-28"
            value={form.descricao}
            onChange={(e) => setForm((prev) => ({ ...prev, descricao: e.target.value }))}
          />

          <textarea
            placeholder="Detalhes adicionais (opcional)"
            className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-24"
            value={form.detalhes || ''}
            onChange={(e) => setForm((prev) => ({ ...prev, detalhes: e.target.value }))}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as StatusMoradorAviso }))}
            >
              <option value="INICIADO">Status: Iniciado</option>
              <option value="EM_ANDAMENTO">Status: Em andamento</option>
              <option value="CONCLUIDO">Status: Concluído</option>
            </select>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              <label className="p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="mb-2 inline-flex items-center gap-2 font-bold">
                  <Camera size={14} className="text-blue-600" /> Fotos Antes
                </span>
                <input
                  multiple
                  type="file"
                  accept="image/*"
                  capture={CAMERA_CAPTURE_MODE}
                  className="block w-full text-[11px] font-medium text-slate-500"
                  onChange={(e) => {
                    const nextFiles = Array.from(e.target.files || []);
                    const validation = validateMoradorAvisoFiles(nextFiles, 'as fotos de antes');
                    if (validation) {
                      alert(validation);
                      e.currentTarget.value = '';
                      return;
                    }
                    setForm((prev) => ({ ...prev, fotosAntes: nextFiles }));
                  }}
                />
                <p className="mt-2 text-[11px] text-slate-500">
                  No celular, a câmera é priorizada. No desktop, o navegador usa o seletor de arquivos.
                </p>
              </label>
              <label className="p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="mb-2 inline-flex items-center gap-2 font-bold">
                  <Camera size={14} className="text-emerald-600" /> Fotos Depois
                </span>
                <input
                  multiple
                  type="file"
                  accept="image/*"
                  capture={CAMERA_CAPTURE_MODE}
                  className="block w-full text-[11px] font-medium text-slate-500"
                  onChange={(e) => {
                    const nextFiles = Array.from(e.target.files || []);
                    const validation = validateMoradorAvisoFiles(nextFiles, 'as fotos de depois');
                    if (validation) {
                      alert(validation);
                      e.currentTarget.value = '';
                      return;
                    }
                    setForm((prev) => ({ ...prev, fotosDepois: nextFiles }));
                  }}
                />
                <p className="mt-2 text-[11px] text-slate-500">
                  Limite de 15 MB por imagem.
                </p>
              </label>
            </div>
          </div>

          {(previewBefore.length > 0 || previewAfter.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-black text-slate-500 uppercase mb-2">Prévia Antes</p>
                <div className="grid grid-cols-3 gap-2">
                  {previewBefore.map((url) => (
                    <img key={url} src={url} className="w-full h-24 object-cover rounded-lg border border-slate-200" />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-black text-slate-500 uppercase mb-2">Prévia Depois</p>
                <div className="grid grid-cols-3 gap-2">
                  {previewAfter.map((url) => (
                    <img key={url} src={url} className="w-full h-24 object-cover rounded-lg border border-slate-200" />
                  ))}
                </div>
              </div>
            </div>
          )}

          <button className="bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700">
            Publicar aviso
          </button>
        </form>

        <section className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={statusFilter}
              onChange={async (e) => {
                const value = (e.target.value || '') as StatusMoradorAviso | '';
                setStatusFilter(value);
                await loadAvisos(value, tipoFilter);
              }}
            >
              <option value="">Todos os status</option>
              <option value="INICIADO">Iniciado</option>
              <option value="EM_ANDAMENTO">Em andamento</option>
              <option value="CONCLUIDO">Concluído</option>
            </select>

            <select
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={tipoFilter}
              onChange={async (e) => {
                const value = (e.target.value || '') as TipoMoradorAviso | '';
                setTipoFilter(value);
                await loadAvisos(statusFilter, value);
              }}
            >
              <option value="">Todos os tipos</option>
              <option value="OBRA">Obra</option>
              <option value="VAZAMENTO">Vazamento</option>
              <option value="INFORME">Informe</option>
              <option value="OUTROS">Outros</option>
            </select>
          </div>
        </section>

        {loading ? (
          <div className="text-center py-16 text-slate-400">Carregando avisos...</div>
        ) : avisos.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl py-16 text-center text-slate-400">
            Nenhum aviso encontrado.
          </div>
        ) : (
          <div className="space-y-4">
            {avisos.map((aviso) => {
              const { fotosAntes, fotosDepois } = groupedPhotos(aviso);

              return (
                <article key={aviso.id} className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-black text-slate-800">{aviso.titulo}</h3>
                      <p className="text-sm text-slate-600">{aviso.descricao}</p>
                      {aviso.detalhes && <p className="text-sm text-slate-500 mt-2">{aviso.detalhes}</p>}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${statusClassMap[aviso.status]}`}>
                        {statusLabelMap[aviso.status]}
                      </span>
                      <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-slate-100 text-slate-700">
                        {tipoLabelMap[aviso.tipo]}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap gap-4">
                    <span className="font-bold">Morador: {aviso.morador?.nome}</span>
                    <span>Apto {aviso.morador?.apto} | Bloco {aviso.morador?.bloco}</span>
                    <span>{new Date(aviso.createdAt).toLocaleString()}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Antes</p>
                      {fotosAntes.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-xs text-slate-400">Sem fotos antes</div>
                      ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {fotosAntes.map((foto) => (
                            <a key={foto.id} href={toAbsoluteUrl(foto.url)} target="_blank" rel="noreferrer">
                              <img src={toAbsoluteUrl(foto.url)} className="w-full h-24 object-cover rounded-lg border border-slate-200" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Depois</p>
                      {fotosDepois.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-xs text-slate-400">Sem fotos depois</div>
                      ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {fotosDepois.map((foto) => (
                            <a key={foto.id} href={toAbsoluteUrl(foto.url)} target="_blank" rel="noreferrer">
                              <img src={toAbsoluteUrl(foto.url)} className="w-full h-24 object-cover rounded-lg border border-slate-200" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {(isAdmin || aviso.moradorId === user?.id) && (
                      <>
                        <button
                          onClick={() => handleStatusUpdate(aviso.id, 'INICIADO')}
                          className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-black uppercase"
                        >
                          Iniciado
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(aviso.id, 'EM_ANDAMENTO')}
                          className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-black uppercase"
                        >
                          Em andamento
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(aviso.id, 'CONCLUIDO')}
                          className="px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-black uppercase"
                        >
                          Concluído
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
