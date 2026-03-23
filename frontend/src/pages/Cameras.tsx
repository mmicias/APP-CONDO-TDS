import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CircleDot,
  Eye,
  Globe,
  LoaderCircle,
  PlayCircle,
  RadioTower,
  RefreshCcw,
  Save,
  Search,
  Shield,
  Video,
  VideoOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CamerasService, CameraRecord, CameraGrupoAcesso, CameraStatus, CameraStreamProtocolo } from '../services/cameras';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';

type CameraFormState = {
  cameraIdExterno: string;
  nome: string;
  descricao: string;
  grupoAcesso: CameraGrupoAcesso;
  status: CameraStatus;
  integracaoTipo: 'INTELBRAS' | 'RTSP_CUSTOM';
  streamProtocolo: CameraStreamProtocolo;
  dvrNome: string;
  canalDvr: string;
  localInstalacao: string;
  rtspHost: string;
  rtspPort: string;
  rtspPath: string;
  rtspUrl: string;
  usuarioAcesso: string;
  senhaAcesso: string;
  possuiInfravermelho: boolean;
  exibirTimestamp: boolean;
  permiteMorador: boolean;
  ativo: boolean;
};

type StreamState = {
  cameraId: string;
  protocol: CameraStreamProtocolo;
  streamUrl: string | null;
  expiresInSec: number;
  gatewayConfigured: boolean;
  exibirTimestamp: boolean;
  possuiInfravermelho: boolean;
  localDatacenter: boolean;
};

const emptyForm: CameraFormState = {
  cameraIdExterno: '',
  nome: '',
  descricao: '',
  grupoAcesso: 'PRINCIPAL',
  status: 'ATIVA',
  integracaoTipo: 'INTELBRAS',
  streamProtocolo: 'HLS',
  dvrNome: '',
  canalDvr: '',
  localInstalacao: '',
  rtspHost: '',
  rtspPort: '554',
  rtspPath: '',
  rtspUrl: '',
  usuarioAcesso: '',
  senhaAcesso: '',
  possuiInfravermelho: true,
  exibirTimestamp: true,
  permiteMorador: true,
  ativo: true,
};

function toFormState(camera?: Partial<CameraRecord>): CameraFormState {
  if (!camera) return emptyForm;
  return {
    cameraIdExterno: camera.cameraIdExterno || '',
    nome: camera.nome || '',
    descricao: camera.descricao || '',
    grupoAcesso: camera.grupoAcesso || 'PRINCIPAL',
    status: camera.status || 'ATIVA',
    integracaoTipo: camera.integracaoTipo || 'INTELBRAS',
    streamProtocolo: camera.streamProtocolo || 'HLS',
    dvrNome: camera.dvrNome || '',
    canalDvr: camera.canalDvr ? String(camera.canalDvr) : '',
    localInstalacao: camera.localInstalacao || '',
    rtspHost: '',
    rtspPort: '554',
    rtspPath: '',
    rtspUrl: '',
    usuarioAcesso: '',
    senhaAcesso: '',
    possuiInfravermelho: camera.possuiInfravermelho ?? true,
    exibirTimestamp: camera.exibirTimestamp ?? true,
    permiteMorador: camera.permiteMorador ?? true,
    ativo: camera.ativo ?? true,
  };
}

function formatDateTime(value?: string | null) {
  if (!value) return '-';
  return new Date(value).toLocaleString('pt-BR');
}

export const Cameras = () => {
  const { user } = useAuth();
  const adminLike = isAdminLikeRole(user?.role);
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: adminLike });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openingStream, setOpeningStream] = useState(false);
  const [cameras, setCameras] = useState<CameraRecord[]>([]);
  const [query, setQuery] = useState('');
  const [grupoFiltro, setGrupoFiltro] = useState<'' | CameraGrupoAcesso>('');
  const [statusFiltro, setStatusFiltro] = useState<'' | CameraStatus>('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CameraFormState>(emptyForm);
  const [stream, setStream] = useState<StreamState | null>(null);
  const [clock, setClock] = useState(() => new Date());

  const selectedCamera = useMemo(
    () => cameras.find((camera) => camera.id === selectedId) || null,
    [cameras, selectedId],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadCameras = async () => {
    try {
      setLoading(true);
      const items = await CamerasService.listar({
        q: query.trim() || undefined,
        grupoAcesso: grupoFiltro || undefined,
        status: adminLike ? statusFiltro || undefined : undefined,
        includeInactive: adminLike,
        limit: 100,
        sortBy: 'nome',
        sortOrder: 'asc',
      });
      setCameras(items);

      if (!items.length) {
        setSelectedId('');
        setStream(null);
        if (!adminLike) setFormData(emptyForm);
        return;
      }

      const nextSelectedId = items.some((camera) => camera.id === selectedId) ? selectedId : items[0].id;
      setSelectedId(nextSelectedId);
      const nextSelected = items.find((camera) => camera.id === nextSelectedId);
      if (nextSelected && !editingId) {
        setFormData(toFormState(nextSelected));
      }
    } catch (error) {
      console.error('Erro ao carregar câmeras:', error);
      alert('Não foi possível carregar as câmeras do condomínio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCameras();
  }, []);

  useEffect(() => {
    if (selectedCamera && !editingId) {
      setFormData(toFormState(selectedCamera));
    }
  }, [selectedCamera, editingId]);

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    await loadCameras();
  };

  const handleSelect = (camera: CameraRecord) => {
    setSelectedId(camera.id);
    setEditingId(null);
    setFormData(toFormState(camera));
    setStream(null);
  };

  const handleNewCamera = () => {
    setEditingId('new');
    setSelectedId('');
    setFormData(emptyForm);
    setStream(null);
  };

  const handleEditCurrent = () => {
    if (!selectedCamera) return;
    setEditingId(selectedCamera.id);
    setFormData(toFormState(selectedCamera));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!adminLike) return;

    try {
      setSaving(true);
      const payload = {
        cameraIdExterno: formData.cameraIdExterno.trim() || undefined,
        nome: formData.nome.trim(),
        descricao: formData.descricao.trim() || undefined,
        grupoAcesso: formData.grupoAcesso,
        status: formData.status,
        integracaoTipo: formData.integracaoTipo,
        streamProtocolo: formData.streamProtocolo,
        dvrNome: formData.dvrNome.trim() || undefined,
        canalDvr: formData.canalDvr ? Number(formData.canalDvr) : undefined,
        localInstalacao: formData.localInstalacao.trim() || undefined,
        rtspHost: formData.rtspHost.trim() || undefined,
        rtspPort: formData.rtspPort ? Number(formData.rtspPort) : undefined,
        rtspPath: formData.rtspPath.trim() || undefined,
        rtspUrl: formData.rtspUrl.trim() || undefined,
        usuarioAcesso: formData.usuarioAcesso.trim() || undefined,
        senhaAcesso: formData.senhaAcesso.trim() || undefined,
        possuiInfravermelho: formData.possuiInfravermelho,
        exibirTimestamp: formData.exibirTimestamp,
        permiteMorador: formData.permiteMorador,
        ativo: formData.ativo,
      };

      if (!payload.nome) {
        alert('Informe o nome da câmera.');
        return;
      }

      if (editingId && editingId !== 'new') {
        await CamerasService.atualizar(editingId, payload);
      } else {
        await CamerasService.criar(payload);
      }

      alert(editingId && editingId !== 'new' ? 'Câmera atualizada com sucesso.' : 'Câmera cadastrada com sucesso.');
      setEditingId(null);
      await loadCameras();
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível salvar a câmera.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenStream = async (camera: CameraRecord, preferredProtocol?: CameraStreamProtocolo) => {
    try {
      setOpeningStream(true);
      const response = await CamerasService.emitirAcessoStream(camera.id, preferredProtocol ? { preferredProtocol } : {});
      setStream({
        cameraId: camera.id,
        protocol: response.access.protocol,
        streamUrl: response.access.streamUrl,
        expiresInSec: response.access.expiresInSec,
        gatewayConfigured: response.access.gatewayConfigured,
        exibirTimestamp: response.access.exibirTimestamp,
        possuiInfravermelho: response.access.possuiInfravermelho,
        localDatacenter: response.access.localDatacenter,
      });
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível abrir a transmissão da câmera.');
    } finally {
      setOpeningStream(false);
    }
  };

  const statusBadgeClass =
    selectedCamera?.status === 'ATIVA'
      ? 'bg-emerald-100 text-emerald-700'
      : selectedCamera?.status === 'MANUTENCAO'
        ? 'bg-amber-100 text-amber-700'
        : 'bg-slate-200 text-slate-700';

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl space-y-6">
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
              <h1 className="text-2xl font-black tracking-tight text-slate-800">Câmeras do Condomínio</h1>
              <p className="text-sm text-slate-500">
                {adminLike
                  ? 'Gerencie câmeras, grupos de acesso e tokens temporários para reprodução no gateway local.'
                  : 'Acesse as câmeras principais liberadas para moradores dentro do seu condomínio.'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Data e hora</p>
            <p className="text-sm font-bold text-slate-700">{clock.toLocaleString('pt-BR')}</p>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
          <aside className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <form onSubmit={handleSearch} className="space-y-3">
              <div className="relative">
                <Search size={18} className="absolute left-4 top-3.5 text-slate-300" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Buscar por ID, nome ou DVR"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={grupoFiltro}
                  onChange={(event) => setGrupoFiltro(event.target.value as '' | CameraGrupoAcesso)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Todos os grupos</option>
                  <option value="PRINCIPAL">Principais</option>
                  {adminLike && <option value="SECUNDARIA">Secundárias</option>}
                </select>

                {adminLike ? (
                  <select
                    value={statusFiltro}
                    onChange={(event) => setStatusFiltro(event.target.value as '' | CameraStatus)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Todos os status</option>
                    <option value="ATIVA">Ativa</option>
                    <option value="INATIVA">Inativa</option>
                    <option value="MANUTENCAO">Manutenção</option>
                  </select>
                ) : (
                  <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-medium text-blue-700">
                    Somente câmeras principais visíveis para moradores.
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
                >
                  <Search size={16} /> Buscar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setGrupoFiltro('');
                    setStatusFiltro('');
                    void loadCameras();
                  }}
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  <RefreshCcw size={16} />
                </button>
              </div>
            </form>

            {adminLike && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleNewCamera}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  <Camera size={16} /> Nova câmera
                </button>
                <button
                  type="button"
                  disabled={!selectedCamera}
                  onClick={handleEditCurrent}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={16} /> Editar
                </button>
              </div>
            )}

            <div className="space-y-3">
              {loading ? (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  Carregando catálogo de câmeras...
                </div>
              ) : cameras.length ? (
                cameras.map((camera) => (
                  <button
                    key={camera.id}
                    type="button"
                    onClick={() => handleSelect(camera)}
                    className={`w-full rounded-2xl border px-4 py-4 text-left transition-all ${
                      camera.id === selectedId
                        ? 'border-blue-500 bg-blue-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-black text-slate-800">{camera.nome}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {camera.localInstalacao || camera.cameraIdExterno || 'Sem localização informada'}
                        </p>
                      </div>
                      <span className={`rounded-full px-2 py-1 text-[11px] font-black ${camera.status === 'ATIVA' ? 'bg-emerald-100 text-emerald-700' : camera.status === 'MANUTENCAO' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-700'}`}>
                        {camera.status}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      <span>{camera.grupoAcesso === 'PRINCIPAL' ? 'Principal' : 'Secundária'}</span>
                      <span>•</span>
                      <span>{camera.integracaoTipo === 'INTELBRAS' ? 'Intelbras' : 'RTSP'}</span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  Nenhuma câmera encontrada para este filtro.
                </div>
              )}
            </div>
          </aside>

          <section className="space-y-6">
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              {selectedCamera ? (
                <div className="space-y-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-black text-slate-800">{selectedCamera.nome}</h2>
                        <span className={`rounded-full px-3 py-1 text-[11px] font-black uppercase ${statusBadgeClass}`}>
                          {selectedCamera.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-500">{selectedCamera.descricao || 'Sem descrição cadastrada.'}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleOpenStream(selectedCamera)}
                        disabled={openingStream}
                        className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-70"
                      >
                        {openingStream ? <LoaderCircle size={16} className="animate-spin" /> : <PlayCircle size={16} />}
                        Abrir transmissão
                      </button>
                      {selectedCamera.streamProtocolo !== 'RTSP' && (
                        <button
                          type="button"
                          onClick={() => void handleOpenStream(selectedCamera, 'WEBRTC')}
                          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <RadioTower size={16} />
                          Tentar WebRTC
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-4">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">Grupo</p>
                      <p className="mt-2 text-sm font-bold text-slate-700">{selectedCamera.grupoAcesso === 'PRINCIPAL' ? 'Principal' : 'Secundária'}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">Integração</p>
                      <p className="mt-2 text-sm font-bold text-slate-700">{selectedCamera.integracaoTipo === 'INTELBRAS' ? 'Intelbras' : 'RTSP customizado'}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">DVR / Canal</p>
                      <p className="mt-2 text-sm font-bold text-slate-700">{selectedCamera.dvrNome || 'Não informado'}{selectedCamera.canalDvr ? ` / Canal ${selectedCamera.canalDvr}` : ''}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">Atualizado</p>
                      <p className="mt-2 text-sm font-bold text-slate-700">{formatDateTime(selectedCamera.updatedAt)}</p>
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-slate-200 bg-slate-950 p-4 text-white shadow-inner">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Visualização em tempo real</p>
                        <p className="text-sm font-bold text-slate-100">{selectedCamera.localInstalacao || selectedCamera.nome}</p>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-right">
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Timestamp</p>
                        <p className="text-xs font-bold text-white">{clock.toLocaleString('pt-BR')}</p>
                      </div>
                    </div>

                    {stream?.cameraId === selectedCamera.id && stream.streamUrl ? (
                      <div className="space-y-4">
                        {stream.protocol === 'RTSP' ? (
                          <div className="rounded-3xl border border-amber-500/20 bg-amber-500/10 p-5 text-sm text-amber-100">
                            O protocolo RTSP não é reproduzido diretamente no navegador. Use o gateway local Intelbras/RTSP convertido para HLS ou WebRTC.
                          </div>
                        ) : (
                          <video
                            key={stream.streamUrl}
                            className="aspect-video w-full rounded-3xl border border-white/10 bg-black object-cover"
                            src={stream.streamUrl}
                            controls
                            autoPlay
                            muted
                            playsInline
                          />
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-bold text-white">
                            <Globe size={14} /> {stream.localDatacenter ? 'Datacenter local' : 'Origem externa'}
                          </span>
                          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-bold text-white">
                            <Eye size={14} /> {stream.protocol}
                          </span>
                          {stream.possuiInfravermelho && (
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-bold text-white">
                              <CircleDot size={14} /> Infravermelho ativo
                            </span>
                          )}
                          {stream.exibirTimestamp && (
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-bold text-white">
                              <Shield size={14} /> Timestamp habilitado
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <a
                            href={stream.streamUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-white hover:bg-white/10"
                          >
                            <PlayCircle size={16} />
                            Abrir em nova guia
                          </a>
                          <span className="text-xs text-slate-300">Token expira em {stream.expiresInSec} segundos.</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-black/30 text-center">
                        <VideoOff size={36} className="text-slate-500" />
                        <p className="mt-4 text-sm font-bold text-slate-200">Transmissão ainda não aberta</p>
                        <p className="mt-2 max-w-xl text-xs text-slate-400">
                          O acesso é liberado com token temporário e deve ser servido pelo gateway local do condomínio,
                          integrado ao DVR Intelbras ou à fonte RTSP configurada.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50 text-center">
                  <Video size={38} className="text-slate-300" />
                  <p className="mt-4 text-sm font-bold text-slate-700">Selecione uma câmera para visualizar</p>
                  <p className="mt-2 max-w-md text-xs text-slate-500">
                    Busque por nome, ID ou DVR e abra a transmissão autorizada pelo gateway local do condomínio.
                  </p>
                </div>
              )}
            </article>

            {adminLike && (
              <form onSubmit={handleSave} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-800">
                      {editingId && editingId !== 'new' ? 'Editar câmera' : 'Cadastro de câmera'}
                    </h3>
                    <p className="text-sm text-slate-500">
                      Catálogo por condomínio, integração Intelbras e fallback RTSP com acesso controlado.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Nome</span>
                    <input
                      value={formData.nome}
                      onChange={(event) => setFormData((current) => ({ ...current, nome: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="Ex: Portaria Pedestre"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">ID externo</span>
                    <input
                      value={formData.cameraIdExterno}
                      onChange={(event) => setFormData((current) => ({ ...current, cameraIdExterno: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="CAM-001"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Local</span>
                    <input
                      value={formData.localInstalacao}
                      onChange={(event) => setFormData((current) => ({ ...current, localInstalacao: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="Frente do bloco A"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Grupo de acesso</span>
                    <select
                      value={formData.grupoAcesso}
                      onChange={(event) => setFormData((current) => ({ ...current, grupoAcesso: event.target.value as CameraGrupoAcesso }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="PRINCIPAL">Principal</option>
                      <option value="SECUNDARIA">Secundária</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Status</span>
                    <select
                      value={formData.status}
                      onChange={(event) => setFormData((current) => ({ ...current, status: event.target.value as CameraStatus }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="ATIVA">Ativa</option>
                      <option value="INATIVA">Inativa</option>
                      <option value="MANUTENCAO">Manutenção</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Integração</span>
                    <select
                      value={formData.integracaoTipo}
                      onChange={(event) => setFormData((current) => ({ ...current, integracaoTipo: event.target.value as 'INTELBRAS' | 'RTSP_CUSTOM' }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="INTELBRAS">Intelbras</option>
                      <option value="RTSP_CUSTOM">RTSP customizado</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Protocolo</span>
                    <select
                      value={formData.streamProtocolo}
                      onChange={(event) => setFormData((current) => ({ ...current, streamProtocolo: event.target.value as CameraStreamProtocolo }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="HLS">HLS</option>
                      <option value="WEBRTC">WebRTC</option>
                      <option value="RTSP">RTSP</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">DVR/NVR</span>
                    <input
                      value={formData.dvrNome}
                      onChange={(event) => setFormData((current) => ({ ...current, dvrNome: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="DVR Portaria"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Canal DVR</span>
                    <input
                      value={formData.canalDvr}
                      onChange={(event) => setFormData((current) => ({ ...current, canalDvr: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="1"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Host RTSP</span>
                    <input
                      value={formData.rtspHost}
                      onChange={(event) => setFormData((current) => ({ ...current, rtspHost: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="192.168.0.20"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Porta RTSP</span>
                    <input
                      value={formData.rtspPort}
                      onChange={(event) => setFormData((current) => ({ ...current, rtspPort: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="554"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-sm font-bold text-slate-700">Path RTSP</span>
                    <input
                      value={formData.rtspPath}
                      onChange={(event) => setFormData((current) => ({ ...current, rtspPath: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="/cam/realmonitor?channel=1&subtype=0"
                    />
                  </label>

                  <label className="space-y-1 xl:col-span-2">
                    <span className="text-sm font-bold text-slate-700">URL RTSP completa</span>
                    <input
                      value={formData.rtspUrl}
                      onChange={(event) => setFormData((current) => ({ ...current, rtspUrl: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="rtsp://usuario:senha@host:554/path"
                    />
                  </label>

                  <label className="space-y-1 xl:col-span-3">
                    <span className="text-sm font-bold text-slate-700">Descrição operacional</span>
                    <textarea
                      value={formData.descricao}
                      onChange={(event) => setFormData((current) => ({ ...current, descricao: event.target.value }))}
                      className="min-h-[110px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="Ex.: câmera principal da portaria de pedestres, liberada para moradores."
                    />
                  </label>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  {[
                    ['Possui infravermelho', 'possuiInfravermelho'],
                    ['Exibir timestamp', 'exibirTimestamp'],
                    ['Permitir morador', 'permiteMorador'],
                    ['Registro ativo', 'ativo'],
                  ].map(([label, key]) => (
                    <label key={key} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(formData[key as keyof CameraFormState])}
                        onChange={(event) =>
                          setFormData((current) => ({ ...current, [key]: event.target.checked }))
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-70"
                  >
                    <Save size={16} />
                    {saving ? 'Salvando...' : editingId && editingId !== 'new' ? 'Salvar alterações' : 'Cadastrar câmera'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setFormData(selectedCamera ? toFormState(selectedCamera) : emptyForm);
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <RefreshCcw size={16} />
                    Cancelar edição
                  </button>
                </div>
              </form>
            )}
          </section>
        </section>
      </div>
    </div>
  );
};
