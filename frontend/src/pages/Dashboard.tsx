import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  ClipboardList,
  CheckCircle,
  Clock,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  MessageCircle,
  Phone,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { WhatsappGrupoService } from '../services/whatsappGrupo';

const DISK_DENUNCIAS = [
  { label: 'Ouvidoria do Condomínio', phone: '(11) 4000-1090' },
  { label: 'Canal Externo Anônimo', phone: '0800 555 0100' },
];

const CONTATOS_EMERGENCIA = [
  { label: 'Polícia Militar', phone: '190' },
  { label: 'Bombeiros', phone: '193' },
  { label: 'SAMU', phone: '192' },
  { label: 'Defesa Civil', phone: '199' },
];

interface Comunicado {
  id: string;
  titulo: string;
  conteudo: string;
  tipo: 'URGENTE' | 'INFORMATIVO' | 'MANUTENCAO';
  status?: 'ATIVO' | 'FECHADO';
  createdAt: string;
  removeAfterAt?: string | null;
}

interface WhatsappSolicitacao {
  id: string;
  telefoneContato: string;
  observacaoMorador?: string | null;
  observacaoAdmin?: string | null;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA';
  createdAt: string;
  morador?: {
    id: string;
    nome: string;
    bloco: string;
    apto: string;
  };
}

function onlyDigits(value: string) {
  return value.replace(/\D/g, '');
}

function comunicadoTypeClass(tipo: string) {
  if (tipo === 'URGENTE') return 'border-red-500 bg-red-50';
  if (tipo === 'MANUTENCAO') return 'border-amber-500 bg-amber-50';
  return 'border-blue-500 bg-blue-50';
}

function statusClass(status?: string) {
  if (status === 'FECHADO') return 'bg-slate-100 text-slate-600';
  return 'bg-green-100 text-green-700';
}

export const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    abertas: 0,
    resolvidas: 0,
    tarefasZelador: 0,
    moradores: 0,
    zeladores: 0,
    anuncios: 0,
  });
  const [comunicados, setComunicados] = useState<Comunicado[]>([]);
  const [loading, setLoading] = useState(true);

  const [pendingWhatsappRequests, setPendingWhatsappRequests] = useState<WhatsappSolicitacao[]>([]);
  const [loadingWhatsappRequests, setLoadingWhatsappRequests] = useState(false);
  const [processingWhatsappRequestId, setProcessingWhatsappRequestId] = useState<string | null>(null);

  const [myWhatsappRequests, setMyWhatsappRequests] = useState<WhatsappSolicitacao[]>([]);
  const [requestPhone, setRequestPhone] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [showCreateUsersModal, setShowCreateUsersModal] = useState(false);

  const latestMyWhatsappRequest = useMemo(() => myWhatsappRequests[0], [myWhatsappRequests]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [resOcorrencias, resComunicados, resAnuncios] = await Promise.all([
        api.get('/ocorrencias'),
        api.get('/comunicados'),
        api.get('/anuncios'),
      ]);

      let totalTarefasZelador = 0;
      if (user?.role === 'ADMIN') {
        try {
          const resTarefasCriadas = await api.get('/zeladoria/tarefas', {
            params: { status: 'CRIADA', page: 1, limit: 1 },
          });
          totalTarefasZelador = Number(resTarefasCriadas?.data?.meta?.total ?? 0);
        } catch (error) {
          console.warn('Não foi possível carregar total de tarefas para zelador:', error);
        }
      }

      let totalMoradores = 0;
      let totalZeladores = 0;
      if (user?.role === 'ADMIN') {
        const resUsers = await api.get('/users');
        totalMoradores = resUsers.data.filter((u: any) => u.role === 'MORADOR').length;
        totalZeladores = resUsers.data.filter((u: any) => u.role === 'ZELADOR').length;
      }

      setStats({
        abertas: resOcorrencias.data.filter((o: any) => o.status === 'ABERTO').length,
        resolvidas: resOcorrencias.data.filter((o: any) => o.status === 'RESOLVIDO').length,
        tarefasZelador: totalTarefasZelador,
        moradores: totalMoradores,
        zeladores: totalZeladores,
        anuncios: resAnuncios.data.length,
      });
      setComunicados(resComunicados.data.slice(0, 4));
    } catch (error) {
      console.error('Erro ao carregar Dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWhatsappRequestsForAdmin = async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      setLoadingWhatsappRequests(true);
      const res = await WhatsappGrupoService.listarSolicitacoes({ status: 'PENDENTE' });
      setPendingWhatsappRequests(res.data);
    } catch (error) {
      console.error('Erro ao carregar solicitações pendentes de WhatsApp:', error);
    } finally {
      setLoadingWhatsappRequests(false);
    }
  };

  const loadMyWhatsappRequests = async () => {
    if (user?.role !== 'MORADOR') return;
    try {
      const res = await WhatsappGrupoService.listarMinhasSolicitacoes();
      setMyWhatsappRequests(res.data);
    } catch (error) {
      console.error('Erro ao carregar solicitações do morador:', error);
    }
  };

  useEffect(() => {
    void loadDashboardData();
    if (user?.role === 'ADMIN') {
      void loadWhatsappRequestsForAdmin();
    }
    if (user?.role === 'MORADOR') {
      void loadMyWhatsappRequests();
    }
  }, [user?.role]);

  const processWhatsappRequest = async (
    id: string,
    status: 'APROVADA' | 'REJEITADA',
    observacaoAdmin?: string,
  ) => {
    try {
      setProcessingWhatsappRequestId(id);
      await WhatsappGrupoService.atualizarStatus(id, { status, observacaoAdmin });
      await loadWhatsappRequestsForAdmin();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Não foi possível processar a solicitação.');
    } finally {
      setProcessingWhatsappRequestId(null);
    }
  };

  const submitMoradorWhatsappRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestPhone.trim()) {
      alert('Informe o número de telefone para contato.');
      return;
    }

    try {
      setRequestSubmitting(true);
      await WhatsappGrupoService.criarSolicitacao({
        telefoneContato: requestPhone,
        observacaoMorador: requestNote.trim() || undefined,
      });
      setRequestNote('');
      await loadMyWhatsappRequests();
      alert('Solicitação enviada para aprovação da administração.');
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Não foi possível enviar a solicitação.');
    } finally {
      setRequestSubmitting(false);
    }
  };

  const openCreateUsersWindow = () => {
    setShowCreateUsersModal(true);
  };

  const goToCreateUser = (perfil: 'MORADOR' | 'ZELADOR' | 'ADMIN') => {
    setShowCreateUsersModal(false);
    navigate(`/admin/usuarios?perfil=${perfil}&novo=1`);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-lg shadow-blue-100">
            <LayoutDashboard size={20} />
          </div>
          <span className="font-bold text-slate-800 text-xl tracking-tight">CondoApp - Terra Do Sol</span>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-sm font-bold text-red-500 hover:bg-red-50 px-4 py-2 rounded-xl transition-all"
        >
          <LogOut size={18} /> Sair
        </button>
      </nav>

      <main className="p-6 md:p-10 max-w-6xl mx-auto">
        <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Olá, {user?.nome?.split(' ')[0]}</h1>
            <p className="text-slate-500 font-medium italic">
              Bem-vindo ao painel de {user?.role === 'ADMIN' ? 'Administração' : 'Morador'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user?.role === 'ADMIN' && (
              <button
                type="button"
                onClick={openCreateUsersWindow}
                className="flex items-center gap-2 bg-blue-600 px-4 py-2 rounded-xl text-xs font-black text-white border border-blue-600 hover:bg-blue-700 shadow-sm transition-all uppercase"
              >
                <UserPlus size={16} /> Criar Usuários
              </button>
            )}
            {user?.role === 'ADMIN' && (
              <button
                type="button"
                onClick={openCreateUsersWindow}
                className="flex items-center gap-2 bg-amber-100 px-4 py-2 rounded-xl text-xs font-black text-amber-800 border border-amber-300 hover:bg-amber-200 shadow-sm transition-all uppercase"
              >
                <ClipboardList size={16} /> Status Solicitações
              </button>
            )}
            <Link
              to="/ouvidoria"
              className="flex items-center gap-2 bg-sky-100 px-4 py-2 rounded-xl text-xs font-bold text-sky-800 border border-sky-300 hover:bg-sky-200 shadow-sm transition-all"
            >
              <LifeBuoy size={16} className="text-sky-700" /> Ouvidoria / Sugestões
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div
            onClick={() => navigate('/ocorrencias')}
            className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
          >
            <div className="p-2.5 bg-orange-50 rounded-xl text-orange-600">
              <Clock size={20} />
            </div>
            <div className="flex flex-col">
              <p className="text-slate-400 text-[9px] font-black uppercase tracking-wider">Abertas</p>
              <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.abertas}</h2>
            </div>
          </div>

          <div
            onClick={() => navigate('/ocorrencias')}
            className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
          >
            <div className="p-2.5 bg-green-50 rounded-xl text-green-600">
              <CheckCircle size={20} />
            </div>
            <div className="flex flex-col">
              <p className="text-slate-400 text-[9px] font-black uppercase tracking-wider">Resolvidas</p>
              <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.resolvidas}</h2>
            </div>
          </div>

          {user?.role === 'ADMIN' && (
            <div
              onClick={() => navigate('/admin/usuarios?perfil=MORADOR')}
              className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
            >
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
                <Users size={20} />
              </div>
              <div className="flex flex-col">
                <p className="text-slate-400 text-[9px] font-black uppercase tracking-wider">Moradores</p>
                <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.moradores}</h2>
              </div>
            </div>
          )}

          {user?.role === 'ADMIN' && (
            <div
              onClick={() => navigate('/admin/usuarios?perfil=ZELADOR')}
              className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all flex items-center gap-4"
            >
              <div className="p-2.5 bg-violet-50 rounded-xl text-violet-600">
                <Wrench size={20} />
              </div>
              <div className="flex flex-col">
                <p className="text-slate-400 text-[9px] font-black uppercase tracking-wider">Zeladores</p>
                <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.zeladores}</h2>
              </div>
            </div>
          )}
        </div>

        <section className="mb-10">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 px-2">
            <Phone size={14} className="text-blue-600" /> Canais de Contato
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <a
              href="https://wa.me/5500000000000"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:border-green-500 transition-all group"
            >
              <div className="bg-green-100 p-2 rounded-xl text-green-600 group-hover:bg-green-600 group-hover:text-white transition-colors">
                <MessageCircle size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-black text-slate-400 uppercase">WhatsApp</span>
                <span className="text-xs font-bold text-slate-700">Administração</span>
              </div>
            </a>
            {user?.role === 'ADMIN' && (
              <a
                href="https://wa.me/5500000000000?text=Ol%C3%A1%2C%20sobre%20comunicados%20do%20condom%C3%ADnio."
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:border-blue-500 transition-all group"
              >
                <div className="bg-blue-100 p-2 rounded-xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Megaphone size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] font-black text-slate-400 uppercase">WhatsApp</span>
                  <span className="text-xs font-bold text-slate-700">Comunicados</span>
                </div>
              </a>
            )}
            <a
              href="tel:0800000000"
              className="flex items-center gap-3 bg-slate-900 p-3 rounded-2xl shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all group"
            >
              <div className="bg-slate-800 p-2 rounded-xl text-blue-400">
                <ShieldCheck size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-black text-slate-400 uppercase">Interfone</span>
                <span className="text-xs font-bold text-white">Portaria 24h</span>
              </div>
            </a>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Megaphone size={20} className="text-blue-600" /> Mural de Avisos
              </h3>
              {user?.role === 'ADMIN' && (
                <Link to="/admin/comunicados" className="text-[10px] font-black text-blue-600 hover:underline uppercase">
                  Gerenciar
                </Link>
              )}
            </div>
            <div className="space-y-4">
              {comunicados.length > 0 ? (
                comunicados.map((aviso) => (
                  <div key={aviso.id} className={`p-4 rounded-2xl border-l-4 ${comunicadoTypeClass(aviso.tipo)}`}>
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <h4 className="font-bold text-slate-800 text-sm">{aviso.titulo}</h4>
                      <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-full ${statusClass(aviso.status)}`}>
                        {aviso.status || 'ATIVO'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed whitespace-pre-line">{aviso.conteudo}</p>
                    <p className="text-[10px] text-slate-400 mt-2">
                      Publicado em {new Date(aviso.createdAt).toLocaleString('pt-BR')}
                    </p>
                    {aviso.status === 'FECHADO' && aviso.removeAfterAt && (
                      <p className="text-[10px] text-slate-400">
                        Remoção automática em {new Date(aviso.removeAfterAt).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-10 italic text-slate-400 text-sm">Nenhum comunicado ativo.</div>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-5">
            <div className="bg-blue-600 rounded-[2.2rem] p-5 text-white shadow-lg shadow-blue-100 relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-lg font-black mb-1.5">Central de Ocorrências</h2>
                <p className="text-blue-100 text-xs mb-4 leading-relaxed">
                  Visualize e responda os reportes feito pelos moradores
                </p>
                <Link
                  to="/ocorrencias"
                  className="inline-flex items-center gap-1.5 bg-white text-blue-600 px-4 py-2 rounded-lg font-bold text-xs hover:bg-blue-50 transition-all"
                >
                  Acessar Central <ArrowRight size={14} />
                </Link>
              </div>
              <AlertCircle size={92} className="absolute -bottom-6 -right-6 text-white/10 rotate-12" />
            </div>

            {user?.role === 'ADMIN' && (
              <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">
                  Aprovação WhatsApp
                </h3>
                {loadingWhatsappRequests ? (
                  <p className="text-sm text-slate-400">Carregando solicitações...</p>
                ) : pendingWhatsappRequests.length === 0 ? (
                  <p className="text-sm text-slate-500">Sem solicitações pendentes.</p>
                ) : (
                  <div className="space-y-3">
                    {pendingWhatsappRequests.slice(0, 4).map((request) => (
                      <div key={request.id} className="border border-slate-100 rounded-2xl p-3 bg-slate-50">
                        <p className="text-sm font-bold text-slate-800">
                          {request.morador?.nome} ({request.morador?.bloco}-{request.morador?.apto})
                        </p>
                        <p className="text-xs text-slate-500">{request.telefoneContato}</p>
                        {request.observacaoMorador && (
                          <p className="text-xs text-slate-600 mt-1">{request.observacaoMorador}</p>
                        )}
                        <div className="flex gap-2 mt-2">
                          <button
                            disabled={processingWhatsappRequestId === request.id}
                            onClick={() => processWhatsappRequest(request.id, 'APROVADA')}
                            className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-[11px] font-black uppercase hover:bg-green-700 disabled:opacity-60"
                          >
                            Aprovar
                          </button>
                          <button
                            disabled={processingWhatsappRequestId === request.id}
                            onClick={() => processWhatsappRequest(request.id, 'REJEITADA')}
                            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-black uppercase hover:bg-red-700 disabled:opacity-60"
                          >
                            Rejeitar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            )}

            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <ImageIcon size={14} /> Publicidade
              </h3>
              <div className="flex gap-6">
                <Link to="/anuncios" className="flex flex-col items-center gap-2 group">
                  <div className="w-12 h-12 bg-orange-50 border border-orange-100 rounded-2xl flex items-center justify-center text-orange-600 shadow-sm group-hover:bg-orange-600 group-hover:text-white transition-all">
                    <ImageIcon size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Classificados</span>
                </Link>

                {user?.role === 'ADMIN' && (
                  <Link to="/admin/anuncios" className="flex flex-col items-center gap-2 group">
                    <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <Settings size={20} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Gerenciar</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Settings size={14} /> Serviços do Condomínio
              </h3>
              <div className="flex gap-6">
                {user?.role === 'ADMIN' ? (
                  <>
                    <Link to="/zeladoria" className="flex flex-col items-center gap-2 group">
                      <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                        <Wrench size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Zeladoria</span>
                    </Link>

                    <Link to="/admin/servicos-agendados" className="flex flex-col items-center gap-2 group">
                      <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm group-hover:bg-emerald-600 group-hover:text-white transition-all">
                        <CalendarClock size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Serviços Agendados</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/morador/avisos" className="flex flex-col items-center gap-2 group">
                      <div className="w-12 h-12 bg-teal-50 border border-teal-100 rounded-2xl flex items-center justify-center text-teal-600 shadow-sm group-hover:bg-teal-600 group-hover:text-white transition-all">
                        <Megaphone size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Avisos Morador</span>
                    </Link>
                    <a
                      href="https://cliente.llzgarantidora.com.br/"
                      target="_blank"
                      rel="noreferrer"
                      className="flex flex-col items-center gap-2 group"
                    >
                      <div className="w-12 h-12 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:border-blue-500 group-hover:shadow-md transition-all">
                        <FileText size={20} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">2ª Via Boleto</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          </section>
        </div>

        {user?.role === 'MORADOR' && (
          <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5">
            <h3 className="text-[11px] font-black text-slate-700 uppercase tracking-[0.2em] mb-3">
              Grupo WhatsApp do Condomínio
            </h3>
            <form onSubmit={submitMoradorWhatsappRequest} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="Telefone com DDD"
                className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                value={requestPhone}
                onChange={(e) => setRequestPhone(e.target.value)}
              />
              <input
                placeholder="Observação (opcional)"
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 md:col-span-2"
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
              />
              <button
                disabled={requestSubmitting}
                className="md:col-span-3 justify-self-start px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black uppercase hover:bg-blue-700 disabled:opacity-60"
              >
                {requestSubmitting ? 'Enviando...' : 'Solicitar participação no grupo'}
              </button>
            </form>

            {latestMyWhatsappRequest && (
              <div className="mt-4 border border-slate-200 rounded-xl p-3 bg-slate-50">
                <p className="text-xs text-slate-600">
                  Última solicitação: {new Date(latestMyWhatsappRequest.createdAt).toLocaleString('pt-BR')}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {latestMyWhatsappRequest.status === 'APROVADA' && (
                    <CheckCircle size={14} className="text-green-600" />
                  )}
                  {latestMyWhatsappRequest.status === 'REJEITADA' && (
                    <XCircle size={14} className="text-red-600" />
                  )}
                  {latestMyWhatsappRequest.status === 'PENDENTE' && (
                    <Clock size={14} className="text-amber-600" />
                  )}
                  <span className="text-xs font-bold text-slate-700">
                    Status: {latestMyWhatsappRequest.status}
                  </span>
                </div>
                {latestMyWhatsappRequest.observacaoAdmin && (
                  <p className="text-xs text-slate-500 mt-1">{latestMyWhatsappRequest.observacaoAdmin}</p>
                )}
              </div>
            )}
          </section>
        )}

        {user?.role === 'MORADOR' && (
          <section className="mt-8 rounded-3xl border border-slate-200 bg-slate-100/70 p-4 md:p-5">
            <div className="mb-4">
              <h3 className="text-[11px] font-black text-slate-700 uppercase tracking-[0.2em] flex items-center gap-2">
                <ShieldCheck size={14} className="text-red-600" /> Rodapé de Segurança
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">Acesso rápido para denúncias e contatos de emergência.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                <h4 className="text-sm font-black text-slate-800 mb-3">Disk Denúncias</h4>
                <div className="space-y-2">
                  {DISK_DENUNCIAS.map((item) => (
                    <a
                      key={item.label}
                      href={`tel:${onlyDigits(item.phone)}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 hover:bg-amber-100 transition-all"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-700">{item.label}</p>
                        <p className="text-[11px] text-slate-500">{item.phone}</p>
                      </div>
                      <AlertCircle size={16} className="text-amber-600" />
                    </a>
                  ))}
                </div>
              </article>

              <article className="bg-red-50 border border-red-200 rounded-3xl p-3 shadow-sm">
                <h4 className="text-xs font-black text-red-700 mb-2">Contatos de Emergência</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CONTATOS_EMERGENCIA.map((item) => (
                    <a
                      key={item.label}
                      href={`tel:${onlyDigits(item.phone)}`}
                      className="flex items-center justify-between gap-1.5 rounded-md border border-red-200 bg-white px-2 py-1.5 hover:bg-red-50 transition-all"
                    >
                      <div>
                        <p className="text-[10px] font-bold text-slate-700 leading-tight">{item.label}</p>
                        <p className="text-[9px] text-slate-500 leading-tight">{item.phone}</p>
                      </div>
                      <span className="text-[9px] font-black text-red-600 uppercase border border-red-200 rounded px-1.5 py-0.5">
                        Ligar
                      </span>
                    </a>
                  ))}
                </div>
              </article>
            </div>
          </section>
        )}
      </main>

      {user?.role === 'ADMIN' && showCreateUsersModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <header className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-800 uppercase tracking-wide">Criar Usuários e Status</h3>
              <button
                type="button"
                onClick={() => setShowCreateUsersModal(false)}
                className="p-1 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                aria-label="Fechar janela de criação de usuários"
              >
                <X size={18} />
              </button>
            </header>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="rounded-2xl border border-slate-100 p-4 bg-white">
                <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-3">Criar Usuários</h4>
                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => goToCreateUser('MORADOR')}
                    className="w-full h-14 rounded-2xl border border-blue-200 bg-blue-50 px-4 text-left hover:bg-blue-100 transition-all flex items-center"
                  >
                    <span className="block text-sm font-black text-blue-700">Criar Morador</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToCreateUser('ZELADOR')}
                    className="w-full h-14 rounded-2xl border border-violet-200 bg-violet-50 px-4 text-left hover:bg-violet-100 transition-all flex items-center"
                  >
                    <span className="block text-sm font-black text-violet-700">Criar Zelador</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToCreateUser('ADMIN')}
                    className="w-full h-14 rounded-2xl border border-rose-200 bg-rose-50 px-4 text-left hover:bg-rose-100 transition-all flex items-center"
                  >
                    <span className="block text-sm font-black text-rose-700">Criar Admin</span>
                  </button>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">Crie usuários conforme o perfil.</p>
              </section>

              <section className="rounded-2xl border border-slate-100 p-4 bg-slate-50">
                <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-3">Status das Solicitações</h4>
                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateUsersModal(false);
                      navigate('/ocorrencias');
                    }}
                    className="w-full h-14 rounded-2xl border border-amber-200 bg-amber-50 px-4 flex items-center justify-between gap-3 hover:bg-amber-100 transition-all"
                  >
                    <span className="text-xs font-black text-amber-700 uppercase">Abertas</span>
                    <span className="text-sm sm:text-base font-black text-slate-800 leading-tight tabular-nums">{loading ? '...' : stats.abertas}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateUsersModal(false);
                      navigate('/ocorrencias');
                    }}
                    className="w-full h-14 rounded-2xl border border-green-200 bg-green-50 px-4 flex items-center justify-between gap-3 hover:bg-green-100 transition-all"
                  >
                    <span className="text-xs font-black text-green-700 uppercase">Resolvidas</span>
                    <span className="text-sm sm:text-base font-black text-slate-800 leading-tight tabular-nums">{loading ? '...' : stats.resolvidas}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateUsersModal(false);
                      navigate('/zeladoria?status=CRIADA');
                    }}
                    className="w-full h-14 rounded-2xl border border-violet-200 bg-violet-50 px-4 flex items-center justify-between gap-3 hover:bg-violet-100 transition-all"
                  >
                    <span className="text-xs font-black text-violet-700 uppercase">Tarefas Zelador</span>
                    <span className="text-sm sm:text-base font-black text-slate-800 leading-tight tabular-nums">{loading ? '...' : stats.tarefasZelador}</span>
                  </button>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">Acompanhe as solicitações gerais</p>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
