import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Building2, CalendarClock, Camera, Droplets, ExternalLink, Home, LifeBuoy, Megaphone, MessageCircle, PlusSquare, Shapes } from 'lucide-react';
import { PortalSupportPanel } from '../components/PortalSupportPanel';
import { WeatherClockWidget } from '../components/WeatherClockWidget';
import { useAuth } from '../context/AuthContext';
import { usePortalConfig } from '../hooks/usePortalConfig';
import api from '../services/api';
import { AnuncioService } from '../services/anuncios';
import {
  AREA_COMUM_TYPE_LABELS,
  AreaComumLazerRecord,
  LazerService,
  PiscinaStatusRecord,
  ReservaEspacoLazerRecord,
  areaAllowsReservation,
  isPoolArea,
} from '../services/lazer';
import { getHomeRouteForRole } from '../utils/access';
import { FEATURE_WEATHER_WIDGET } from '../utils/features';
import { useBackOrFallback } from '../utils/navigation';
import {
  CreateMoradorAvisoInput,
  MoradorAviso,
  MoradorMuralPost,
  MoradorService,
  StatusMoradorAviso,
  StatusMoradorMural,
  TipoMoradorAviso,
  TipoMoradorMural,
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

const muralCategoryLabelMap: Record<TipoMoradorMural, string> = {
  ACHADOS_PERDIDOS: 'Achados e perdidos',
  DOACAO: 'Doação',
  COMUNIDADE: 'Comunidade',
  OUTROS: 'Outros',
};

const muralStatusLabelMap: Record<StatusMoradorMural, string> = {
  ATIVO: 'Ativo',
  ENCERRADO: 'Encerrado',
};

const muralCategoryClassMap: Record<TipoMoradorMural, string> = {
  ACHADOS_PERDIDOS: 'bg-amber-100 text-amber-700',
  DOACAO: 'bg-emerald-100 text-emerald-700',
  COMUNIDADE: 'bg-blue-100 text-blue-700',
  OUTROS: 'bg-slate-100 text-slate-700',
};

const muralStatusClassMap: Record<StatusMoradorMural, string> = {
  ATIVO: 'bg-green-100 text-green-700',
  ENCERRADO: 'bg-slate-200 text-slate-600',
};

const API_URL = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');
const CAMERA_CAPTURE_MODE = 'environment';
const MAX_AVISO_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_MURAL_IMAGE_BYTES = 15 * 1024 * 1024;

type CondominioAtual = {
  id: string;
  nome: string;
  slug: string;
  dominio?: string | null;
  ativo: boolean;
  updatedAt?: string;
};

type Comunicado = {
  id: string;
  titulo: string;
  conteudo: string;
  tipo: 'URGENTE' | 'INFORMATIVO' | 'MANUTENCAO';
  status?: 'ATIVO' | 'FECHADO';
  createdAt: string;
  removeAfterAt?: string | null;
};

type Anuncio = {
  id: string;
  titulo: string;
  descricao: string;
  whatsapp?: string | null;
  imagemUrl?: string | null;
};

type MoradorAvisosPageMode = 'hub' | 'minha-unidade' | 'mural' | 'comunidade' | 'contatos';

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

function validateMuralImage(file: File | null) {
  if (!file) return null;
  if (file.size > MAX_MURAL_IMAGE_BYTES) {
    return `${file.name} excede o limite de 15 MB para a imagem do mural.`;
  }
  return null;
}

function onlyDigits(value: string) {
  return value.replace(/\D/g, '');
}

function resolveWhatsappHref(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://wa.me/${onlyDigits(trimmed)}`;
}

const POOL_USAGE_RECOMMENDATIONS = {
  adulto: [
    'Use a piscina apenas quando o status estiver como livre.',
    'Evite recipientes de vidro, alimentos na borda e brincadeiras que coloquem outros moradores em risco.',
    'Em manutencao ou limpeza, aguarde a liberacao oficial do condominio para voltar a utilizar o espaco.',
  ],
  infantil: [
    'A piscina infantil deve ser usada sempre com acompanhamento de um adulto responsavel.',
    'Brinquedos e boias devem ser usados sem bloquear a circulacao de outras criancas.',
    'Ao notar sujeira, agua turva ou qualquer risco, informe o condominio antes de liberar o uso.',
  ],
};

function comunicadoTypeClass(tipo: string) {
  if (tipo === 'URGENTE') return 'border-red-500 bg-red-50';
  if (tipo === 'MANUTENCAO') return 'border-amber-500 bg-amber-50';
  return 'border-blue-500 bg-blue-50';
}

function comunicadoStatusClass(status?: string) {
  if (status === 'FECHADO') return 'bg-slate-100 text-slate-600';
  return 'bg-green-100 text-green-700';
}

export const MoradorAvisos = ({ pageMode = 'hub' }: { pageMode?: MoradorAvisosPageMode }) => {
  const { user } = useAuth();
  const location = useLocation();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role));
  const isAdmin = user?.role === 'ADMIN';
  const isMorador = user?.role === 'MORADOR';
  const portalConfig = usePortalConfig(user?.id, user?.tenantId);
  const pageConfig =
    pageMode === 'minha-unidade'
      ? {
          title: 'Minha Unidade',
          description: 'Registre avisos, acompanhe o histórico e mantenha o condomínio informado sobre a sua unidade.',
        }
      : pageMode === 'mural'
        ? {
            title: 'Mural de Avisos',
            description: 'Veja os comunicados oficiais do condomínio em uma tela própria, sem os demais blocos do portal.',
          }
        : pageMode === 'comunidade'
          ? {
              title: 'Achados e Perdidos',
              description: 'Entre direto no mural da comunidade para itens encontrados, doações e recados entre moradores.',
            }
          : pageMode === 'contatos'
            ? {
                title: 'Contatos',
                description: 'Acesse prestadores, anúncios e canais úteis do condomínio em uma tela dedicada.',
              }
            : {
                title: isMorador ? 'Meu Condomínio' : 'Condomínio e Avisos',
                description: isMorador
                  ? 'Acompanhe as áreas comuns, os comunicados do condomínio e publique achados e perdidos ou recados para a comunidade.'
                  : 'Acompanhe as áreas comuns cadastradas e os avisos publicados pelos moradores.',
              };

  const [avisos, setAvisos] = useState<MoradorAviso[]>([]);
  const [areasComuns, setAreasComuns] = useState<AreaComumLazerRecord[]>([]);
  const [condominio, setCondominio] = useState<CondominioAtual | null>(null);
  const [comunicados, setComunicados] = useState<Comunicado[]>([]);
  const [communityPosts, setCommunityPosts] = useState<MoradorMuralPost[]>([]);
  const [proximasReservas, setProximasReservas] = useState<ReservaEspacoLazerRecord[]>([]);
  const [anuncios, setAnuncios] = useState<Anuncio[]>([]);
  const [poolStatus, setPoolStatus] = useState<PiscinaStatusRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingAreas, setLoadingAreas] = useState(false);
  const [loadingCondominio, setLoadingCondominio] = useState(false);
  const [loadingComunicados, setLoadingComunicados] = useState(false);
  const [loadingCommunity, setLoadingCommunity] = useState(false);
  const [loadingReservas, setLoadingReservas] = useState(false);
  const [loadingAnuncios, setLoadingAnuncios] = useState(false);
  const [loadingPoolStatus, setLoadingPoolStatus] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusMoradorAviso | ''>('');
  const [tipoFilter, setTipoFilter] = useState<TipoMoradorAviso | ''>('');
  const [communityStatusFilter, setCommunityStatusFilter] = useState<StatusMoradorMural | ''>('');
  const [communityCategoryFilter, setCommunityCategoryFilter] = useState<TipoMoradorMural | ''>('');
  const [form, setForm] = useState<CreateMoradorAvisoInput>({
    titulo: '',
    descricao: '',
    detalhes: '',
    tipo: 'OBRA',
    status: 'INICIADO',
    fotosAntes: [],
    fotosDepois: [],
  });
  const [communityForm, setCommunityForm] = useState<{
    titulo: string;
    descricao: string;
    categoria: TipoMoradorMural;
    localReferencia: string;
    contato: string;
    imagem: File | null;
  }>({
    titulo: '',
    descricao: '',
    categoria: 'ACHADOS_PERDIDOS',
    localReferencia: '',
    contato: '',
    imagem: null,
  });

  const latestFiltersRef = useRef({ status: statusFilter, tipo: tipoFilter });
  const latestCommunityFiltersRef = useRef({
    status: communityStatusFilter,
    categoria: communityCategoryFilter,
  });

  useEffect(() => {
    latestFiltersRef.current = { status: statusFilter, tipo: tipoFilter };
  }, [statusFilter, tipoFilter]);

  useEffect(() => {
    latestCommunityFiltersRef.current = {
      status: communityStatusFilter,
      categoria: communityCategoryFilter,
    };
  }, [communityCategoryFilter, communityStatusFilter]);

  useEffect(() => {
    if (!location.hash) return;

    const sectionId = location.hash.replace('#', '');
    const scrollTimer = window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

    return () => window.clearTimeout(scrollTimer);
  }, [location.hash]);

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

  const loadAreasComuns = async () => {
    try {
      setLoadingAreas(true);
      const res = await LazerService.listarAreasComuns();
      setAreasComuns(res.data.filter((item) => item.ativo));
    } catch (error) {
      console.error('Erro ao carregar áreas comuns:', error);
      setAreasComuns([]);
    } finally {
      setLoadingAreas(false);
    }
  };

  const loadCondominio = async () => {
    try {
      setLoadingCondominio(true);
      const res = await api.get<CondominioAtual>('/condominios/current');
      setCondominio(res.data);
    } catch (error) {
      console.error('Erro ao carregar condomínio atual:', error);
      setCondominio(null);
    } finally {
      setLoadingCondominio(false);
    }
  };

  const loadComunicados = async () => {
    try {
      setLoadingComunicados(true);
      const res = await api.get<Comunicado[]>('/comunicados');
      const nextItems = Array.isArray(res.data) ? res.data.slice(0, 3) : [];
      setComunicados(nextItems);
    } catch (error) {
      console.error('Erro ao carregar comunicados:', error);
      setComunicados([]);
    } finally {
      setLoadingComunicados(false);
    }
  };

  const loadCommunityPosts = async (
    nextStatus = communityStatusFilter,
    nextCategoria = communityCategoryFilter,
  ) => {
    try {
      setLoadingCommunity(true);
      const res = await MoradorService.listarMural({
        page: 1,
        limit: 50,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        status: nextStatus || undefined,
        categoria: nextCategoria || undefined,
      });
      setCommunityPosts(res.data.items);
    } catch (error) {
      console.error('Erro ao carregar posts da comunidade:', error);
      setCommunityPosts([]);
    } finally {
      setLoadingCommunity(false);
    }
  };

  const loadProximasReservas = async () => {
    try {
      setLoadingReservas(true);
      const res = await LazerService.listarReservas({ ownOnly: true });
      const now = Date.now();
      const nextItems = res.data
        .filter((item) => new Date(item.fimAt).getTime() >= now)
        .sort((a, b) => new Date(a.inicioAt).getTime() - new Date(b.inicioAt).getTime())
        .slice(0, 4);
      setProximasReservas(nextItems);
    } catch (error) {
      console.error('Erro ao carregar próximas reservas:', error);
      setProximasReservas([]);
    } finally {
      setLoadingReservas(false);
    }
  };

  const loadAnuncios = async () => {
    try {
      setLoadingAnuncios(true);
      const res = await AnuncioService.listar();
      const nextItems = Array.isArray(res.data) ? (res.data as Anuncio[]).slice(0, 6) : [];
      setAnuncios(nextItems);
    } catch (error) {
      console.error('Erro ao carregar anúncios do condomínio:', error);
      setAnuncios([]);
    } finally {
      setLoadingAnuncios(false);
    }
  };

  const loadPoolStatus = async () => {
    try {
      setLoadingPoolStatus(true);
      const res = await LazerService.obterStatusPiscina();
      setPoolStatus(res.data);
    } catch (error) {
      console.error('Erro ao carregar status da piscina:', error);
      setPoolStatus(null);
    } finally {
      setLoadingPoolStatus(false);
    }
  };

  useEffect(() => {
    void loadAvisos();
    void loadAreasComuns();
    void loadCondominio();
    void loadComunicados();
    void loadCommunityPosts();
    void loadProximasReservas();
    void loadAnuncios();
    void loadPoolStatus();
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
          const { status: muralStatus, categoria } = latestCommunityFiltersRef.current;
          void loadAvisos(status, tipo);
          void loadCommunityPosts(muralStatus, categoria);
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
  const communityPreview = useMemo(
    () => (communityForm.imagem ? URL.createObjectURL(communityForm.imagem) : null),
    [communityForm.imagem],
  );
  const reservableAreas = useMemo(
    () => areasComuns.filter((area) => areaAllowsReservation(area)),
    [areasComuns],
  );
  const poolAreas = useMemo(
    () => areasComuns.filter((area) => isPoolArea(area)),
    [areasComuns],
  );
  const primaryPoolArea = poolAreas[0] || null;
  const regimentoInternoHref = '/regimento-interno';
  const portalShortcuts = [
    {
      key: 'minha-unidade',
      label: 'Minha unidade',
      description: 'Avisos e informacoes da sua unidade.',
      to: '#minha-unidade-avisos',
      icon: Home,
      kind: 'anchor' as const,
      iconClass: 'bg-blue-50 text-blue-700',
    },
    {
      key: 'reservas',
      label: 'Reservas',
      description: 'Salao de festas, churrasqueira e areas liberadas pelo sindico.',
      to: '#reservas-areas',
      icon: CalendarClock,
      kind: 'anchor' as const,
      iconClass: 'bg-emerald-50 text-emerald-700',
    },
    {
      key: 'piscina',
      label: 'Piscina',
      description: 'Status, capacidade e orientacoes de uso.',
      to: '#status-piscina',
      icon: Droplets,
      kind: 'anchor' as const,
      iconClass: 'bg-cyan-50 text-cyan-700',
    },
    {
      key: 'ocorrencias',
      label: 'Ocorrencias',
      description: 'Abra e acompanhe chamados do condominio.',
      to: '/ocorrencias',
      icon: AlertCircle,
      kind: 'route' as const,
      iconClass: 'bg-rose-50 text-rose-700',
    },
    {
      key: 'mural',
      label: 'Mural',
      description: 'Comunicados oficiais do Terra do Sol.',
      to: '#mural-condominio',
      icon: Megaphone,
      kind: 'anchor' as const,
      iconClass: 'bg-orange-50 text-orange-700',
    },
    {
      key: 'comunidade',
      label: 'Achados e perdidos',
      description: 'Objetos encontrados e recados da comunidade.',
      to: '#comunidade',
      icon: MessageCircle,
      kind: 'anchor' as const,
      iconClass: 'bg-fuchsia-50 text-fuchsia-700',
    },
    {
      key: 'contatos',
      label: 'Contatos',
      description: 'Telefones, prestadores e canais uteis.',
      to: '#servicos-contatos',
      icon: ExternalLink,
      kind: 'anchor' as const,
      iconClass: 'bg-teal-50 text-teal-700',
    },
    {
      key: 'classificados',
      label: 'Classificados',
      description: 'Compra, venda e servicos entre moradores.',
      to: '/anuncios',
      icon: ExternalLink,
      kind: 'route' as const,
      iconClass: 'bg-amber-50 text-amber-700',
    },
    {
      key: 'ouvidoria',
      label: 'Ouvidoria',
      description: 'Sugestoes e demandas para a administracao.',
      to: '/ouvidoria',
      icon: LifeBuoy,
      kind: 'route' as const,
      iconClass: 'bg-sky-50 text-sky-700',
    },
    {
      key: 'regimento',
      label: 'Regimento interno',
      description: 'Regras, convivencia e orientacoes do condominio.',
      to: regimentoInternoHref,
      icon: ExternalLink,
      kind: 'route' as const,
      iconClass: 'bg-slate-100 text-slate-700',
    },
  ];

  useEffect(() => {
    return () => {
      previewBefore.forEach((url) => URL.revokeObjectURL(url));
      previewAfter.forEach((url) => URL.revokeObjectURL(url));
      if (communityPreview) {
        URL.revokeObjectURL(communityPreview);
      }
    };
  }, [communityPreview, previewBefore, previewAfter]);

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

  const handleCreateCommunityPost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await MoradorService.criarMuralPost({
        titulo: communityForm.titulo.trim(),
        descricao: communityForm.descricao.trim(),
        categoria: communityForm.categoria,
        localReferencia: communityForm.localReferencia.trim() || undefined,
        contato: communityForm.contato.trim() || undefined,
        imagem: communityForm.imagem,
      });

      setCommunityForm({
        titulo: '',
        descricao: '',
        categoria: 'ACHADOS_PERDIDOS',
        localReferencia: '',
        contato: '',
        imagem: null,
      });

      await loadCommunityPosts();
    } catch (error) {
      console.error(error);
      alert('Não foi possível publicar o post da comunidade.');
    }
  };

  const handleCommunityStatusUpdate = async (postId: string, status: StatusMoradorMural) => {
    try {
      await MoradorService.atualizarStatusMural(postId, status);
      await loadCommunityPosts();
    } catch (error) {
      console.error(error);
      alert('Não foi possível atualizar o status do post.');
    }
  };

  return (
    <div data-morador-page={pageMode} className="min-h-screen bg-slate-50 p-4 sm:p-6 md:p-10">
      {pageMode !== 'hub' && (
        <style>{`
          [data-morador-page="mural"] [data-morador-group]:not([data-morador-group="mural"]) { display: none !important; }
          [data-morador-page="comunidade"] [data-morador-group]:not([data-morador-group="comunidade"]) { display: none !important; }
          [data-morador-page="contatos"] [data-morador-group]:not([data-morador-group="contatos"]) { display: none !important; }
          [data-morador-page="minha-unidade"] [data-morador-group]:not([data-morador-group="minha-unidade"]) { display: none !important; }
        `}</style>
      )}
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col gap-4">
          <div className="flex items-start gap-3 sm:items-center">
            <button type="button" onClick={goBack} className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-800 md:text-3xl">{pageConfig.title}</h1>
              <p className="text-slate-500 text-sm">{pageConfig.description}</p>
            </div>
          </div>

          <section data-morador-group="hub" className="overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 p-5 text-white shadow-lg shadow-slate-200 sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-white/90">
                  <Building2 size={14} />
                  Meu Condomínio
                </div>
              <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">
                  {condominio?.nome || 'Seu condomínio'} em uma tela principal única
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85">
                  Tudo o que faz sentido para o morador agora fica reunido aqui, com navegação direta para os blocos e módulos principais.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Condomínio</p>
                  <p className="mt-2 text-sm font-black">{condominio?.slug || user?.tenantId || 'Tenant ativo'}</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Áreas</p>
                  <p className="mt-2 text-sm font-black">{areasComuns.length} ativas</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Avisos</p>
                  <p className="mt-2 text-sm font-black">{avisos.length} registros</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Reservas</p>
                  <p className="mt-2 text-sm font-black">{proximasReservas.length} próximas</p>
                </div>
              </div>
            </div>
          </section>
        </header>

        <section data-morador-group="hub" className="rounded-3xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-teal-600">Portal do Morador</p>
              <h2 className="text-xl font-black tracking-tight text-slate-800">Acesso rapido para o dia a dia do condominio</h2>
              <p className="text-sm text-slate-500">
                Esta tela agora funciona como portal principal do morador, sem depender de um dashboard separado.
              </p>
            </div>
            <Link
              to={regimentoInternoHref}
              className="inline-flex items-center justify-center rounded-2xl bg-slate-800 px-4 py-2 text-xs font-black uppercase text-white transition hover:bg-slate-900"
            >
              Abrir regimento interno
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {portalShortcuts.map((shortcut) => {
              const Icon = shortcut.icon;
              const cardClass = 'group rounded-3xl border border-slate-200 bg-slate-50 p-5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md';

              if (shortcut.kind === 'route') {
                return (
                  <Link key={shortcut.key} to={shortcut.to} className={cardClass}>
                    <div className="flex items-start justify-between gap-4">
                      <div className={`rounded-2xl p-3 ${shortcut.iconClass}`}>
                        <Icon size={20} />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Acessar</span>
                    </div>
                    <h3 className="mt-4 text-lg font-black text-slate-800">{shortcut.label}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">{shortcut.description}</p>
                  </Link>
                );
              }

              return (
                <a
                  key={shortcut.key}
                  href={shortcut.to}
                  target={shortcut.kind === 'external' ? '_blank' : undefined}
                  rel={shortcut.kind === 'external' ? 'noreferrer' : undefined}
                  className={cardClass}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className={`rounded-2xl p-3 ${shortcut.iconClass}`}>
                      <Icon size={20} />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                      {shortcut.kind === 'external' ? 'Arquivo' : 'Acessar'}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-black text-slate-800">{shortcut.label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{shortcut.description}</p>
                </a>
              );
            })}
          </div>
        </section>

        <section data-morador-group="hub" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <article id="minha-unidade" className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Minha unidade</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">
                <Home size={20} />
              </div>
              <div>
                <p className="text-sm font-black text-slate-800">
                  {user?.bloco ? `Bloco ${user.bloco}` : 'Bloco não informado'}
                </p>
                <p className="text-xs text-slate-500">
                  {user?.apto ? `Unidade ${user.apto}` : 'Unidade não informada'}
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Condomínio ativo</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
                <Building2 size={20} />
              </div>
              <div>
                <p className="text-sm font-black text-slate-800">
                  {loadingCondominio ? 'Carregando...' : condominio?.nome || 'Condomínio não identificado'}
                </p>
                <p className="text-xs text-slate-500">
                  {condominio?.slug || user?.tenantId || 'Tenant não disponível'}
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Áreas mapeadas</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-700">
                <Shapes size={20} />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-800">{areasComuns.length}</p>
                <p className="text-xs text-slate-500">áreas comuns disponíveis</p>
              </div>
            </div>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Avisos registrados</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="rounded-2xl bg-amber-50 p-3 text-amber-600">
                <CalendarClock size={20} />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-800">{avisos.length}</p>
                <p className="text-xs text-slate-500">avisos publicados na unidade</p>
              </div>
            </div>
          </article>
        </section>

        <section className={`grid grid-cols-1 gap-4 ${FEATURE_WEATHER_WIDGET ? 'xl:grid-cols-[1.4fr_0.8fr]' : ''}`}>
          {FEATURE_WEATHER_WIDGET && <WeatherClockWidget />}

          <article
            className={`rounded-3xl border p-5 shadow-sm sm:p-6 ${
              poolStatus?.status === 'LIVRE'
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500 flex items-center gap-2">
                  <Droplets size={14} className="text-cyan-700" /> Piscina agora
                </p>
                <h2 className="mt-3 text-2xl font-black text-slate-800">
                  {loadingPoolStatus ? 'Carregando...' : poolStatus?.statusLabel || 'Sem status'}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {poolStatus?.observacao || 'Consulte o módulo de lazer para reservas e detalhes de uso.'}
                </p>
                {primaryPoolArea?.capacidadeMaxima ? (
                  <p className="mt-3 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                    Capacidade cadastrada: {primaryPoolArea.capacidadeMaxima} pessoas
                  </p>
                ) : null}
              </div>
              <Link
                to="/lazer"
                className="rounded-2xl border border-white/60 bg-white/80 px-3 py-2 text-[11px] font-black uppercase text-slate-700 transition hover:bg-white"
              >
                Ver lazer
              </Link>
            </div>
            {poolStatus?.updatedAt && (
              <p className="mt-4 text-[11px] text-slate-500">
                Atualizado em {new Date(poolStatus.updatedAt).toLocaleString('pt-BR')}
              </p>
            )}
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-[1.3fr_1fr] gap-4">
          <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <Building2 size={18} className="text-blue-600" />
              Informações do condomínio
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Nome</p>
                <p className="mt-2 font-black text-slate-800">{condominio?.nome || 'Não disponível'}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Status</p>
                <p className="mt-2 font-black text-slate-800">{condominio?.ativo ? 'Ativo' : 'Indisponível'}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Slug</p>
                <p className="mt-2 font-black text-slate-800">{condominio?.slug || '-'}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Domínio</p>
                <p className="mt-2 font-black text-slate-800">{condominio?.dominio || 'Não configurado'}</p>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              {condominio?.updatedAt
                ? `Dados atualizados em ${new Date(condominio.updatedAt).toLocaleString('pt-BR')}.`
                : 'Os dados do condomínio são exibidos conforme o tenant ativo do seu acesso.'}
            </p>
          </article>

          <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <ExternalLink size={18} className="text-emerald-600" />
              Documentos e canais
            </div>

            <div className="grid grid-cols-1 gap-3">
              <Link
                to={regimentoInternoHref}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 transition hover:bg-slate-100"
              >
                <div>
                  <p className="text-sm font-black text-slate-800">Regimento interno e regras</p>
                  <p className="text-xs text-slate-500">Abra o arquivo com orientacoes de convivencia e normas do condominio.</p>
                </div>
                <ExternalLink size={18} className="text-slate-700" />
              </Link>

              <a
                href="#status-piscina"
                className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 transition hover:bg-cyan-100"
              >
                <div>
                  <p className="text-sm font-black text-slate-800">Status da piscina</p>
                  <p className="text-xs text-slate-500">Veja rapidamente se a piscina esta livre e confira as recomendacoes de uso.</p>
                </div>
                <Droplets size={18} className="text-cyan-700" />
              </a>

              {portalConfig.whatsappChannels[0] && (
                <a
                  href={resolveWhatsappHref(portalConfig.whatsappChannels[0].value)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 transition hover:bg-green-100"
                >
                  <div>
                    <p className="text-sm font-black text-slate-800">{portalConfig.whatsappChannels[0].label}</p>
                    <p className="text-xs text-slate-500">Canal direto para falar com o condomínio no WhatsApp.</p>
                  </div>
                  <MessageCircle size={18} className="text-green-700" />
                </a>
              )}

              {!portalConfig.whatsappChannels[0] && (
                <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-400">
                  Nenhuma ação rápida adicional foi configurada para este condomínio.
                </div>
              )}
            </div>
          </article>
        </section>

        <section data-morador-group="mural" id="mural-condominio" className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500 flex items-center gap-2">
                <Megaphone size={16} className="text-blue-600" /> Mural do condomínio
              </h2>
              <p className="mt-1 text-sm text-slate-500">Comunicados gerais publicados para os moradores.</p>
            </div>
          </div>

          {loadingComunicados ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-400">
              Carregando comunicados...
            </div>
          ) : comunicados.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6">
              <p className="text-sm font-bold text-slate-700">Nenhum comunicado ativo no momento.</p>
              <p className="mt-1 text-sm text-slate-500">
                Os avisos gerais do condomínio vão aparecer aqui assim que forem publicados.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              {comunicados.map((comunicado) => (
                <article key={comunicado.id} className={`rounded-2xl border-l-4 p-4 ${comunicadoTypeClass(comunicado.tipo)}`}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-black text-slate-800">{comunicado.titulo}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${comunicadoStatusClass(comunicado.status)}`}>
                      {comunicado.status || 'ATIVO'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-slate-600 line-clamp-4">
                    {comunicado.conteudo}
                  </p>
                  <p className="mt-3 text-[11px] text-slate-400">
                    Publicado em {new Date(comunicado.createdAt).toLocaleString('pt-BR')}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section data-morador-group="hub" id="status-piscina" className="rounded-3xl border border-cyan-100 bg-cyan-50/70 p-4 shadow-sm sm:p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-white p-3 text-cyan-700 shadow-sm">
              <Droplets size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.18em] text-cyan-800">Piscina</h2>
              <p className="mt-1 text-sm text-slate-600">
                A piscina fica separada das reservas, mostrando apenas status de uso e orientacoes para piscina infantil e adulto.
              </p>
            </div>
          </div>
        </section>

        <section data-morador-group="hub" className="grid grid-cols-1 gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <article
            className={`rounded-3xl border p-5 shadow-sm sm:p-6 ${
              poolStatus?.status === 'LIVRE'
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500 flex items-center gap-2">
                  <Droplets size={14} className="text-cyan-700" /> Status atual
                </p>
                <h2 className="mt-3 text-2xl font-black text-slate-800">
                  {loadingPoolStatus ? 'Carregando...' : poolStatus?.statusLabel || 'Sem status'}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {poolStatus?.observacao || 'Consulte o condominio caso o status nao esteja livre.'}
                </p>
                {primaryPoolArea && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {primaryPoolArea.capacidadeMaxima ? (
                      <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase text-slate-700">
                        Capacidade: {primaryPoolArea.capacidadeMaxima} pessoas
                      </span>
                    ) : null}
                    {primaryPoolArea.localizacao && (
                      <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase text-slate-700">
                        {primaryPoolArea.localizacao}
                      </span>
                    )}
                    {primaryPoolArea.horarioFuncionamento && (
                      <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase text-slate-700">
                        {primaryPoolArea.horarioFuncionamento}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <Link
                to="/lazer"
                className="rounded-2xl border border-white/60 bg-white/80 px-3 py-2 text-[11px] font-black uppercase text-slate-700 transition hover:bg-white"
              >
                Abrir pagina
              </Link>
            </div>
            {poolStatus?.updatedAt && (
              <p className="mt-4 text-[11px] text-slate-500">
                Atualizado em {new Date(poolStatus.updatedAt).toLocaleString('pt-BR')}
              </p>
            )}
          </article>

          <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500">Piscina adulto</h3>
                <div className="mt-3 space-y-3">
                  {POOL_USAGE_RECOMMENDATIONS.adulto.map((recommendation) => (
                    <div key={recommendation} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                      {recommendation}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500">Piscina infantil</h3>
                <div className="mt-3 space-y-3">
                  {POOL_USAGE_RECOMMENDATIONS.infantil.map((recommendation) => (
                    <div key={recommendation} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                      {recommendation}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {primaryPoolArea?.orientacoesUso && (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600">
                {primaryPoolArea.orientacoesUso}
              </div>
            )}
          </article>
        </section>

        <section data-morador-group="hub" id="reservas-areas" className="rounded-3xl border border-cyan-100 bg-cyan-50/70 p-4 shadow-sm sm:p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-white p-3 text-cyan-700 shadow-sm">
              <Shapes size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.18em] text-cyan-800">Reservas de areas comuns</h2>
              <p className="mt-1 text-sm text-slate-600">
                Salao de festas, churrasqueira e demais espacos reservaveis ficam aqui, separados do status da piscina.
              </p>
            </div>
          </div>
        </section>

        <section data-morador-group="hub" className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-4">
          <article className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500 flex items-center gap-2">
                  <CalendarClock size={16} className="text-cyan-700" /> Próximas reservas
                </h2>
                <p className="mt-1 text-sm text-slate-500">Seus próximos agendamentos e eventos nas áreas comuns.</p>
              </div>
              <Link to="/lazer" className="text-[11px] font-black uppercase text-cyan-700 hover:underline">
                Ver agenda
              </Link>
            </div>

            {loadingReservas ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-400">
                Carregando reservas...
              </div>
            ) : proximasReservas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6">
                <p className="text-sm font-bold text-slate-700">Você ainda não possui reservas futuras.</p>
                <p className="mt-1 text-sm text-slate-500">As áreas comuns reserváveis podem ser agendadas pelo módulo de lazer.</p>
                <Link
                  to="/lazer"
                  className="mt-4 inline-flex rounded-2xl bg-cyan-600 px-4 py-2 text-xs font-black uppercase text-white transition hover:bg-cyan-700"
                >
                  Ir para reservas
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {proximasReservas.map((reserva) => (
                  <article key={reserva.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-black text-slate-800">{reserva.titulo?.trim() || reserva.areaComumNome}</h3>
                        <p className="mt-1 text-xs text-slate-500">{reserva.areaComumNome}</p>
                      </div>
                      {reserva.meuAgendamento && (
                        <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-[10px] font-black uppercase text-cyan-700">
                          Meu
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-slate-600">
                      {new Date(reserva.inicioAt).toLocaleString('pt-BR')} até {new Date(reserva.fimAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    {reserva.observacao && (
                      <p className="mt-2 text-xs text-slate-500 line-clamp-3">{reserva.observacao}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </article>

          <article className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm space-y-4 sm:p-6">
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500 flex items-center gap-2">
                <Shapes size={16} className="text-emerald-600" /> Areas reservaveis
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Todos os itens cadastrados em areas comuns aparecem como botoes de acesso para a pagina da respectiva area.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Areas de reserva</p>
                <p className="mt-2 text-3xl font-black text-slate-800">{reservableAreas.length}</p>
                <p className="mt-1 text-sm text-slate-500">Espacos habilitados para reserva no condominio.</p>
              </div>

              {reservableAreas.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-400">
                  Nenhuma area reservavel foi cadastrada para este condominio.
                </div>
              ) : (
                reservableAreas.map((area) => (
                  <Link
                    key={area.id}
                    to={`/lazer?area=${encodeURIComponent(area.id)}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 transition hover:bg-emerald-100"
                  >
                    <div>
                      <p className="text-sm font-black text-slate-800">{area.nome}</p>
                      <p className="text-xs text-slate-500">
                        {area.descricao?.trim() || 'Abrir a pagina desta area para consultar agenda e reservas.'}
                      </p>
                    </div>
                    <Shapes size={18} className="text-emerald-700" />
                  </Link>
                ))
              )}
            </div>
          </article>
        </section>

        <section data-morador-group="hub" className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
          <div className="flex items-center gap-2 text-slate-700 font-bold">
            <Shapes size={18} className="text-emerald-600" />
            Botoes das areas comuns
          </div>

          <p className="text-sm text-slate-500">
            Todos os itens cadastrados em `Areas Comuns` viram um botao de acesso para a pagina correspondente.
          </p>

          {loadingAreas ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-400">
              Carregando áreas do condomínio...
            </div>
          ) : areasComuns.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-400">
              Nenhuma área comum está cadastrada para este condomínio no momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {areasComuns.map((area) => {
                const href = `/lazer?area=${encodeURIComponent(area.id)}`;
                const tagLabel = AREA_COMUM_TYPE_LABELS[area.tipo];
                const helperText = area.descricao?.trim()
                  || (areaAllowsReservation(area)
                    ? 'Abrir agenda e reservas desta área comum.'
                    : 'Abrir a página desta área com informações e orientações de uso.');

                return (
                  <a key={area.id} href={href} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-black text-slate-800">{area.nome}</h2>
                        <p className="mt-2 text-xs text-slate-500">{helperText}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${areaAllowsReservation(area) ? 'bg-emerald-100 text-emerald-700' : 'bg-cyan-100 text-cyan-700'}`}>
                        {tagLabel}
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </section>

        <section data-morador-group="comunidade" id="comunidade" className="rounded-3xl border border-fuchsia-100 bg-fuchsia-50/70 p-4 shadow-sm sm:p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-white p-3 text-fuchsia-700 shadow-sm">
              <MessageCircle size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.18em] text-fuchsia-800">Achados e Perdidos e Comunidade</h2>
              <p className="mt-1 text-sm text-slate-600">
                Tudo o que é comunitário fica aqui: itens encontrados, doações e recados entre moradores.
              </p>
            </div>
          </div>
        </section>

            <section data-morador-group="comunidade" className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500">Achados e perdidos e comunidade</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Use os atalhos abaixo para entrar direto em `Achados e perdidos`, `Doações` ou nos recados da comunidade.
                  </p>
                </div>
                <span className="rounded-full bg-fuchsia-100 px-3 py-1 text-[10px] font-black uppercase text-fuchsia-700">
                  Dentro da aba Comunidade
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    setCommunityCategoryFilter('ACHADOS_PERDIDOS');
                    setCommunityForm((prev) => ({ ...prev, categoria: 'ACHADOS_PERDIDOS' }));
                    void loadCommunityPosts(communityStatusFilter, 'ACHADOS_PERDIDOS');
                  }}
                  className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left transition hover:bg-amber-100"
                >
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-700">Achados e perdidos</p>
                  <p className="mt-2 text-lg font-black text-slate-800">
                    {communityPosts.filter((post) => post.categoria === 'ACHADOS_PERDIDOS').length}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">Itens encontrados, documentos, chaves e objetos esquecidos.</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCommunityCategoryFilter('DOACAO');
                    setCommunityForm((prev) => ({ ...prev, categoria: 'DOACAO' }));
                    void loadCommunityPosts(communityStatusFilter, 'DOACAO');
                  }}
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-left transition hover:bg-emerald-100"
                >
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-emerald-700">Doações</p>
                  <p className="mt-2 text-lg font-black text-slate-800">
                    {communityPosts.filter((post) => post.categoria === 'DOACAO').length}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">Itens úteis que um morador quer repassar para outro.</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCommunityCategoryFilter('COMUNIDADE');
                    setCommunityForm((prev) => ({ ...prev, categoria: 'COMUNIDADE' }));
                    void loadCommunityPosts(communityStatusFilter, 'COMUNIDADE');
                  }}
                  className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-left transition hover:bg-blue-100"
                >
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-blue-700">Recados da comunidade</p>
                  <p className="mt-2 text-lg font-black text-slate-800">
                    {communityPosts.filter((post) => post.categoria === 'COMUNIDADE').length}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">Avisos entre moradores, combinados e mensagens coletivas.</p>
                </button>
              </div>
            </section>

            <section data-morador-group="comunidade" className="grid grid-cols-1 gap-4 xl:grid-cols-[0.95fr_1.05fr]">
              {isMorador && (
                <form onSubmit={handleCreateCommunityPost} className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
                  <div className="flex items-center gap-2 text-slate-700 font-bold">
                    <MessageCircle size={18} className="text-fuchsia-600" />
                    Novo post da comunidade
                  </div>

                  <p className="text-sm text-slate-500">
                    Publique `achados e perdidos`, `doações` ou recados úteis para os moradores do condomínio.
                  </p>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <input
                      required
                      placeholder="Título (ex.: Chaves encontradas na torre B)"
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                      value={communityForm.titulo}
                      onChange={(e) => setCommunityForm((prev) => ({ ...prev, titulo: e.target.value }))}
                    />
                    <select
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                      value={communityForm.categoria}
                      onChange={(e) =>
                        setCommunityForm((prev) => ({ ...prev, categoria: e.target.value as TipoMoradorMural }))
                      }
                    >
                      <option value="ACHADOS_PERDIDOS">Achados e perdidos</option>
                      <option value="DOACAO">Doação</option>
                      <option value="COMUNIDADE">Comunidade</option>
                      <option value="OUTROS">Outros</option>
                    </select>
                  </div>

                  <textarea
                    required
                    placeholder="Descreva o item, a situação ou o recado para a comunidade."
                    className="w-full min-h-28 p-3 rounded-xl border border-slate-200 bg-slate-50"
                    value={communityForm.descricao}
                    onChange={(e) => setCommunityForm((prev) => ({ ...prev, descricao: e.target.value }))}
                  />

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <input
                      placeholder="Local de referência (opcional)"
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                      value={communityForm.localReferencia}
                      onChange={(e) => setCommunityForm((prev) => ({ ...prev, localReferencia: e.target.value }))}
                    />
                    <input
                      placeholder="Contato para retorno (opcional)"
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                      value={communityForm.contato}
                      onChange={(e) => setCommunityForm((prev) => ({ ...prev, contato: e.target.value }))}
                    />
                  </div>

                  <label className="block rounded-2xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
                    <span className="mb-2 inline-flex items-center gap-2 text-sm font-bold text-slate-700">
                      <Camera size={14} className="text-fuchsia-600" /> Imagem do post
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture={CAMERA_CAPTURE_MODE}
                      className="block w-full text-[11px] font-medium text-slate-500"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        const validation = validateMuralImage(file);
                        if (validation) {
                          alert(validation);
                          e.currentTarget.value = '';
                          return;
                        }
                        setCommunityForm((prev) => ({ ...prev, imagem: file }));
                      }}
                    />
                    <p className="mt-2 text-[11px] text-slate-500">
                      Use a foto para facilitar a identificação do item ou contexto do post. Limite de 15 MB.
                    </p>
                  </label>

                  {communityPreview && (
                    <div>
                      <p className="mb-2 text-xs font-black uppercase tracking-[0.18em] text-slate-500">Prévia da imagem</p>
                      <img src={communityPreview} alt="Prévia do post da comunidade" className="h-48 w-full rounded-2xl border border-slate-200 object-cover" />
                    </div>
                  )}

                  <button className="w-full rounded-xl bg-fuchsia-600 px-5 py-3 font-bold text-white transition hover:bg-fuchsia-700 sm:w-auto">
                    Publicar para a comunidade
                  </button>
                </form>
              )}

              <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-fuchsia-50 p-3 text-fuchsia-600">
                    <MessageCircle size={20} />
                  </div>
                  <div>
                    <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500">Como funciona</h2>
                    <p className="mt-2 text-sm text-slate-600">
                      Esta área serve para publicações rápidas entre moradores, como itens encontrados, doações e avisos de utilidade coletiva.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Posts ativos</p>
                    <p className="mt-2 text-2xl font-black text-slate-800">
                      {communityPosts.filter((post) => post.status === 'ATIVO').length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Achados e perdidos</p>
                    <p className="mt-2 text-2xl font-black text-slate-800">
                      {communityPosts.filter((post) => post.categoria === 'ACHADOS_PERDIDOS').length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Doações</p>
                    <p className="mt-2 text-2xl font-black text-slate-800">
                      {communityPosts.filter((post) => post.categoria === 'DOACAO').length}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                  Posts encerrados continuam visíveis para consulta, mas saem do fluxo principal de acompanhamento.
                </div>
              </article>
            </section>

            <section data-morador-group="comunidade" className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500">Mural da comunidade</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Acompanhe os posts publicados pelos moradores e filtre por tipo ou status.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <select
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                  value={communityStatusFilter}
                  onChange={async (e) => {
                    const value = (e.target.value || '') as StatusMoradorMural | '';
                    setCommunityStatusFilter(value);
                    await loadCommunityPosts(value, communityCategoryFilter);
                  }}
                >
                  <option value="">Todos os status</option>
                  <option value="ATIVO">Ativos</option>
                  <option value="ENCERRADO">Encerrados</option>
                </select>

                <select
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                  value={communityCategoryFilter}
                  onChange={async (e) => {
                    const value = (e.target.value || '') as TipoMoradorMural | '';
                    setCommunityCategoryFilter(value);
                    await loadCommunityPosts(communityStatusFilter, value);
                  }}
                >
                  <option value="">Todas as categorias</option>
                  <option value="ACHADOS_PERDIDOS">Achados e perdidos</option>
                  <option value="DOACAO">Doação</option>
                  <option value="COMUNIDADE">Comunidade</option>
                  <option value="OUTROS">Outros</option>
                </select>
              </div>

              {loadingCommunity ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-400">
                  Carregando posts da comunidade...
                </div>
              ) : communityPosts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6">
                  <p className="text-sm font-bold text-slate-700">Nenhum post foi publicado ainda.</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {isMorador
                      ? 'Use o formulário acima para iniciar o mural com achados e perdidos, doações ou recados.'
                      : 'Assim que os moradores publicarem algo, os posts aparecerão aqui.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {communityPosts.map((post) => {
                    const canUpdateStatus = isAdmin || post.moradorId === user?.id;
                    return (
                      <article key={post.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-50">
                        {post.imagemUrl && (
                          <a href={toAbsoluteUrl(post.imagemUrl)} target="_blank" rel="noreferrer">
                            <img
                              src={toAbsoluteUrl(post.imagemUrl)}
                              alt={post.titulo}
                              className="h-52 w-full object-cover"
                            />
                          </a>
                        )}

                        <div className="space-y-4 p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="text-lg font-black text-slate-800">{post.titulo}</h3>
                              <p className="mt-2 text-sm leading-relaxed text-slate-600">{post.descricao}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${muralCategoryClassMap[post.categoria]}`}>
                                {muralCategoryLabelMap[post.categoria]}
                              </span>
                              <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${muralStatusClassMap[post.status]}`}>
                                {muralStatusLabelMap[post.status]}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Publicado por</p>
                              <p className="mt-2 font-black text-slate-800">{post.morador?.nome}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                Unidade {post.morador?.apto} | Bloco {post.morador?.bloco}
                              </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Referência</p>
                              <p className="mt-2 font-black text-slate-800">{post.localReferencia || 'Sem local informado'}</p>
                              <p className="mt-1 text-xs text-slate-500">{new Date(post.createdAt).toLocaleString('pt-BR')}</p>
                            </div>
                          </div>

                          {post.contato && (
                            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-emerald-700">Contato</p>
                              <p className="mt-2 text-sm font-bold text-slate-800">{post.contato}</p>
                            </div>
                          )}

                          {canUpdateStatus && (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleCommunityStatusUpdate(post.id, 'ATIVO')}
                                className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black uppercase text-white transition hover:bg-emerald-700"
                              >
                                Marcar como ativo
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCommunityStatusUpdate(post.id, 'ENCERRADO')}
                                className="rounded-xl bg-slate-700 px-3 py-2 text-xs font-black uppercase text-white transition hover:bg-slate-800"
                              >
                                Encerrar post
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

        <section data-morador-group="contatos" id="servicos-contatos" className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4 shadow-sm sm:p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-white p-3 text-emerald-700 shadow-sm">
              <ExternalLink size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.18em] text-emerald-800">Serviços e Contatos</h2>
              <p className="mt-1 text-sm text-slate-600">
                Prestadores, canais úteis e contatos públicos do condomínio em um único bloco.
              </p>
            </div>
          </div>
        </section>

            <section data-morador-group="contatos" className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500">Serviços e contatos do condomínio</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Prestadores, oportunidades, contatos e links úteis publicados para os moradores.
                  </p>
                </div>
                <Link to="/anuncios" className="text-[11px] font-black uppercase text-blue-600 hover:underline">
                  Ver mural completo
                </Link>
              </div>

              {loadingAnuncios ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-400">
                  Carregando serviços e anúncios...
                </div>
              ) : anuncios.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6">
                  <p className="text-sm font-bold text-slate-700">Nenhum anúncio ativo foi publicado.</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Quando o condomínio cadastrar prestadores e serviços, eles aparecerão aqui para acesso rápido.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {anuncios.map((anuncio) => (
                    <article key={anuncio.id} className="rounded-3xl border border-slate-200 bg-slate-50 overflow-hidden">
                      {anuncio.imagemUrl && (
                        <img
                          src={toAbsoluteUrl(anuncio.imagemUrl)}
                          alt={anuncio.titulo}
                          className="h-44 w-full object-cover"
                        />
                      )}
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="text-sm font-black text-slate-800">{anuncio.titulo}</h3>
                          <p className="mt-2 text-xs leading-relaxed text-slate-600">
                            {anuncio.descricao || 'Serviço disponível no condomínio.'}
                          </p>
                        </div>
                        {anuncio.whatsapp && (
                          <a
                            href={resolveWhatsappHref(anuncio.whatsapp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-2xl bg-green-600 px-4 py-2 text-xs font-black text-white transition hover:bg-green-700"
                          >
                            Falar no WhatsApp
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            {isMorador && (
              <div data-morador-group="contatos">
                <PortalSupportPanel portalConfig={portalConfig} audience="MORADOR" />
              </div>
            )}

        <section data-morador-group="minha-unidade" id="minha-unidade-avisos" className="rounded-3xl border border-amber-100 bg-amber-50/70 p-4 shadow-sm sm:p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-white p-3 text-amber-700 shadow-sm">
              <PlusSquare size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.18em] text-amber-800">Avisos da Unidade</h2>
              <p className="mt-1 text-sm text-slate-600">
                Registre obras, vazamentos e informes da sua unidade sem sair da tela principal.
              </p>
            </div>
          </div>
        </section>

        <form data-morador-group="minha-unidade" onSubmit={handleCreate} className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 sm:p-6">
          <div className="flex items-center gap-2 text-slate-700 font-bold">
            <PlusSquare size={18} className="text-blue-600" />
            Novo aviso da unidade
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              placeholder="Título (ex.: Obras na unidade 302)"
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
            <div className="grid grid-cols-1 gap-2 text-xs md:grid-cols-2">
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
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <p className="text-xs font-black text-slate-500 uppercase mb-2">Prévia Antes</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {previewBefore.map((url) => (
                    <img key={url} src={url} className="w-full h-24 object-cover rounded-lg border border-slate-200" />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-black text-slate-500 uppercase mb-2">Prévia Depois</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {previewAfter.map((url) => (
                    <img key={url} src={url} className="w-full h-24 object-cover rounded-lg border border-slate-200" />
                  ))}
                </div>
              </div>
            </div>
          )}

          <button className="w-full rounded-xl bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700 sm:w-auto">
            Publicar aviso
          </button>
        </form>

        <section data-morador-group="minha-unidade" className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-sm font-black uppercase tracking-[0.18em] text-slate-500">Histórico de avisos</h2>
            <p className="mt-1 text-sm text-slate-500">
              Acompanhe o andamento das comunicações da sua unidade com fotos, status e data de publicação.
            </p>
          </div>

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
          <div data-morador-group="minha-unidade" className="text-center py-16 text-slate-400">Carregando avisos...</div>
        ) : avisos.length === 0 ? (
          <div data-morador-group="minha-unidade" className="bg-white border border-dashed border-slate-200 rounded-3xl py-16 text-center px-6">
            <p className="text-sm font-bold text-slate-700">Nenhum aviso da unidade foi registrado.</p>
            <p className="mt-2 text-sm text-slate-500">
              Use o formulário acima para comunicar obras, vazamentos ou outros informes importantes ao condomínio.
            </p>
          </div>
        ) : (
          <div data-morador-group="minha-unidade" className="space-y-4">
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
                    <span>Unidade {aviso.morador?.apto} | Bloco {aviso.morador?.bloco}</span>
                    <span>{new Date(aviso.createdAt).toLocaleString('pt-BR')}</span>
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
