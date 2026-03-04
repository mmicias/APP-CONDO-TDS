import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../utils/access';
import { 
  AlertCircle, Send, CheckCircle, Clock, 
  Camera, MapPin, ArrowLeft,
  Film, X, Mic, Paperclip
} from 'lucide-react';

export const Ocorrencias = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [lista, setLista] = useState([]);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [form, setForm] = useState({ titulo: '', descricao: '', local: '' });
  const [loading, setLoading] = useState(true);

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setArquivo(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          <button onClick={() => navigate(getHomeRouteForRole(user?.role))} className="p-2 bg-white rounded-xl shadow-sm hover:text-blue-600 transition-all">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Ocorrências</h1>
        </header>

        {user?.role === 'MORADOR' && (
          <section className="bg-white rounded-[2rem] p-6 shadow-sm mb-10 border border-slate-100">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <input required placeholder="Título" className="w-full p-4 bg-slate-50 rounded-xl outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500" value={form.titulo} onChange={e => setForm({...form, titulo: e.target.value})} />
                <input required placeholder="Local" className="w-full p-4 bg-slate-50 rounded-xl outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500" value={form.local} onChange={e => setForm({...form, local: e.target.value})} />
                <textarea required placeholder="Descrição..." className="w-full p-4 bg-slate-50 rounded-xl outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 h-28" value={form.descricao} onChange={e => setForm({...form, descricao: e.target.value})} />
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
                    <div className="grid grid-cols-2 gap-2 p-4 w-full">
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-slate-100 hover:bg-blue-50 transition-all">
                        <Camera size={24} className="text-slate-400" />
                        <span className="text-[9px] font-bold mt-2 uppercase">Foto/Câmera</span>
                      </button>
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center p-3 rounded-xl bg-white border border-slate-100 hover:bg-blue-50 transition-all">
                        <Film size={24} className="text-slate-400" />
                        <span className="text-[9px] font-bold mt-2 uppercase">Vídeo</span>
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
          {lista.map((item: any) => (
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
                      item.status === 'RESOLVIDO' ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'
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
                </div>

                {user?.role === 'ADMIN' && (
                  <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center">
                    <div className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">
                      👤 {item.morador?.nome} | Apto {item.morador?.apto}
                    </div>
                    {item.status !== 'RESOLVIDO' && (
                      <button onClick={() => api.patch(`/ocorrencias/${item.id}/status`, {status: 'RESOLVIDO'}).then(loadData)} className="bg-green-600 text-white px-5 py-2 rounded-xl text-[10px] font-black hover:bg-green-700">
                        RESOLVER
                      </button>
                    )}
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
