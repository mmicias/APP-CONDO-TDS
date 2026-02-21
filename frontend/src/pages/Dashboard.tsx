import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { 
  LayoutDashboard, AlertCircle, CheckCircle, 
  Users, Megaphone, ArrowRight, Clock, LogOut,
  Phone, MessageCircle, ShieldCheck, FileText,
  BarChart3, LifeBuoy, Settings, Image as ImageIcon, Wrench, BellRing
} from 'lucide-react';

export const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ abertas: 0, resolvidas: 0, moradores: 0, anuncios: 0 });
  const [comunicados, setComunicados] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [resOcorrencias, resComunicados, resAnuncios] = await Promise.all([
          api.get('/ocorrencias'),
          api.get('/comunicados'),
          api.get('/anuncios') // Busca total de anúncios ativos
        ]);

        let totalMoradores = 0;
        if (user?.role === 'ADMIN') {
          const resUsers = await api.get('/users');
          totalMoradores = resUsers.data.length;
        }

        setStats({
          abertas: resOcorrencias.data.filter((o: any) => o.status === 'ABERTO').length,
          resolvidas: resOcorrencias.data.filter((o: any) => o.status === 'RESOLVIDO').length,
          moradores: totalMoradores,
          anuncios: resAnuncios.data.length
        });
        
        setComunicados(resComunicados.data.slice(0, 3));
      } catch (err) {
        console.error("Erro ao carregar Dashboard:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [user?.role]);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Navbar Superior */}
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-lg shadow-blue-100">
            <LayoutDashboard size={20} />
          </div>
          <span className="font-bold text-slate-800 text-xl tracking-tight">CondoApp - Terra Do Sol </span>
        </div>
        <button onClick={logout} className="flex items-center gap-2 text-sm font-bold text-red-500 hover:bg-red-50 px-4 py-2 rounded-xl transition-all">
          <LogOut size={18} /> Sair
        </button>
      </nav>

      <main className="p-6 md:p-10 max-w-6xl mx-auto">
        <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Olá, {user?.nome?.split(' ')[0]}! 👋</h1>
            <p className="text-slate-500 font-medium italic">Bem-vindo ao painel de {user?.role === 'ADMIN' ? 'Administração' : 'Morador'}</p>
          </div>
          <div className="flex gap-2">
             <Link to="/ouvidoria" className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl text-xs font-bold text-slate-600 border border-slate-200 hover:bg-slate-50 shadow-sm transition-all">
               <LifeBuoy size={16} className="text-blue-600" /> Ouvidoria / Sugestões
             </Link>
          </div>
        </header>

        {/* 1. Indicadores Principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Ocorrências Abertas */}
          <div onClick={() => navigate('/ocorrencias')} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all group flex items-center gap-4">
            <div className="p-2.5 bg-orange-50 rounded-xl text-orange-600">
              <Clock size={20} />
            </div>
            <div className="flex flex-col">
              <p className="text-slate-400 text-[9px] font-black uppercase tracking-wider">Abertas</p>
              <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.abertas}</h2>
            </div>
          </div>

          {/* Resolvidas */}
          <div onClick={() => navigate('/ocorrencias')} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all group flex items-center gap-4">
            <div className="p-2.5 bg-green-50 rounded-xl text-green-600">
              <CheckCircle size={20} />
            </div>
            <div className="flex flex-col">
              <p className="text-slate-400 text-[9px] font-black uppercase tracking-wider">Resolvidas</p>
              <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.resolvidas}</h2>
            </div>
          </div>

         {/* Total Moradores (Apenas ADMIN) */}
          {user?.role === 'ADMIN' && (
            <div onClick={() => navigate('/admin/usuarios')} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer transition-all group flex items-center gap-4">
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
                <Users size={20} />
              </div>
              <div className="flex flex-col">
                <p className="text-slate-400 text-[9px] font-black uppercase tracking-wider">Moradores</p>
                <h2 className="text-xl font-black text-slate-800 leading-none">{loading ? '...' : stats.moradores}</h2>
              </div>
            </div>
          )}
        </div>

        {/* 2. Canais de Contato */}
        <section className="mb-10">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 px-2">
            <Phone size={14} className="text-blue-600" /> Canais de Contato
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <a href="https://wa.me/5500000000000" target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:border-green-500 transition-all group">
              <div className="bg-green-100 p-2 rounded-xl text-green-600 group-hover:bg-green-600 group-hover:text-white transition-colors">
                <MessageCircle size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-black text-slate-400 uppercase">WhatsApp</span>
                <span className="text-xs font-bold text-slate-700">Administração</span>
              </div>
            </a>
            {/* ... outros links de WhatsApp mantidos conforme seu código original */}
            <a href="tel:0800000000" className="flex items-center gap-3 bg-slate-900 p-3 rounded-2xl shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all group">
              <div className="bg-slate-800 p-2 rounded-xl text-blue-400 group-hover:scale-110 transition-transform">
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
          {/* 3. Mural de Avisos Dinâmico */}
          <section className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Megaphone size={20} className="text-blue-600" /> Mural de Avisos
              </h3>
              {user?.role === 'ADMIN' && (
                <Link to="/admin/comunicados" className="text-[10px] font-black text-blue-600 hover:underline uppercase">Gerenciar</Link>
              )}
            </div>
            <div className="space-y-4">
              {comunicados.length > 0 ? comunicados.map((aviso: any) => (
                <div key={aviso.id} className={`p-4 rounded-2xl border-l-4 transition-all hover:translate-x-1 ${
                  aviso.tipo === 'urgente' ? 'border-red-500 bg-red-50' : 
                  aviso.tipo === 'manutencao' ? 'border-amber-500 bg-amber-50' : 'border-blue-500 bg-blue-50'
                }`}>
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-bold text-slate-800 text-sm">{aviso.titulo}</h4>
                    <span className="text-[9px] text-slate-400 font-bold uppercase">{new Date(aviso.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{aviso.conteudo}</p>
                </div>
              )) : (
                <div className="text-center py-10 italic text-slate-400 text-sm">Nenhum comunicado ativo.</div>
              )}
            </div>
          </section>

          {/* 4. Atalhos e Serviços */}
          <section className="flex flex-col gap-6">
             <div className="bg-blue-600 rounded-[2.5rem] p-8 text-white shadow-xl shadow-blue-100 relative overflow-hidden group">
                <div className="relative z-1">
                  <h2 className="text-2xl font-black mb-2">Central de Ocorrências</h2>
                  <p className="text-blue-100 text-sm mb-6 leading-relaxed">Reporte incidentes ou solicite manutenção agora.</p>
                  <Link to="/ocorrencias" className="inline-flex items-center gap-2 bg-white text-blue-600 px-6 py-3 rounded-xl font-bold text-sm hover:bg-blue-50 transition-all">
                    Acessar Central <ArrowRight size={16} />
                  </Link>
                </div>
                <AlertCircle size={150} className="absolute -bottom-10 -right-10 text-white/10 rotate-12 group-hover:rotate-0 transition-transform duration-500" />
             </div>

          {/* Gerenciar Anúncios (Apenas ADMIN) */}
          {user?.role === 'ADMIN' && (
            <div onClick={() => navigate('/admin/anuncios')} className="bg-blue-600 p-4 rounded-2xl border border-blue-500 shadow-lg shadow-blue-100 hover:bg-blue-700 cursor-pointer transition-all group flex items-center gap-6">
              <div className="p-2.5 bg-white/10 rounded-xl text-white">
                <ImageIcon size={20} />
              </div>
              <div className="flex flex-col">
                <p className="text-blue-100 text-[9px] font-black uppercase tracking-wider">Publicidade</p>
                <h2 className="text-xl font-black text-white leading-none">Gerenciar</h2>
              </div>
              <ArrowRight size={14} className="ml-auto text-white/50 group-hover:text-white" />
            </div>
          )}

            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Settings size={14} /> Serviços do Condomínio
              </h3>
              <div className="flex gap-6">
                {/* MURAL DE ANÚNCIOS - Novo botão coerente com o projeto */}
                <Link to="/anuncios" className="flex flex-col items-center gap-2 group">
                  <div className="w-12 h-12 bg-orange-50 border border-orange-100 rounded-2xl flex items-center justify-center text-orange-600 shadow-sm group-hover:bg-orange-600 group-hover:text-white transition-all">
                    <ImageIcon size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Classificados</span>
                </Link>

                <Link to="/zeladoria" className="flex flex-col items-center gap-2 group">
                  <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <Wrench size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Zeladoria</span>
                </Link>

                <Link to="/morador/avisos" className="flex flex-col items-center gap-2 group">
                  <div className="w-12 h-12 bg-teal-50 border border-teal-100 rounded-2xl flex items-center justify-center text-teal-600 shadow-sm group-hover:bg-teal-600 group-hover:text-white transition-all">
                    <BellRing size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Avisos Morador</span>
                </Link>

                <a href="https://cliente.llzgarantidora.com.br/" target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2 group">
                  <div className="w-12 h-12 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm group-hover:border-blue-500 group-hover:shadow-md transition-all">
                    <FileText size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">2ª Via Boleto</span>
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
