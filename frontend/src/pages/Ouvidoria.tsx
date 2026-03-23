import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeText,
} from '../utils/formRules';
import { 
  ArrowLeft, MessageSquare, Send, 
  Clock, LifeBuoy, User, Reply 
} from 'lucide-react';

interface Ouvidoria {
  id: string;
  assunto: string;
  mensagem: string;
  tipo: 'SUGESTAO' | 'RECLAMACAO' | 'SOLICITACAO_ZELADOR' | string;
  status: 'PENDENTE' | 'RESPONDIDO';
  respostaAdmin?: string;
  createdAt: string;
  morador?: {
    id: string;
    nome: string;
    apto: string;
    bloco: string;
    role: 'ADMIN' | 'MORADOR' | 'ZELADOR';
  };
}

const API_URL = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');

export const Ouvidoria = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: isAdminLikeRole(user?.role) });
  const isAdminScope = isAdminLikeRole(user?.role);
  const [mensagens, setMensagens] = useState<Ouvidoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ assunto: '', mensagem: '', tipo: 'SUGESTAO' });
  const [fieldErrors, setFieldErrors] = useState<{ assunto?: string; mensagem?: string }>({});
  const [respostaTxt, setRespostaTxt] = useState<{ [key: string]: string }>({});
  const loadDataRef = useRef<() => Promise<void>>(async () => undefined);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ouvidoria/moradores');
      setMensagens(res.data);
    } catch (err) {
      console.error("Erro ao carregar ouvidoria:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDataRef.current = loadData;
  }, [user?.role]);

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let cancelled = false;

    const connect = async () => {
      try {
        const { data } = await api.post<{ sse_token: string }>('/auth/sse-token');
        if (cancelled) return;

        const streamUrl = `${API_URL}/ouvidoria/stream?token=${encodeURIComponent(data.sse_token)}`;
        eventSource = new EventSource(streamUrl);

        eventSource.onmessage = () => {
          void loadDataRef.current();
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

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (fieldErrors.assunto || fieldErrors.mensagem) {
    alert('Revise os campos destacados antes de continuar.');
    return;
  }

  try {
    const payload = {
      assunto: form.assunto.trim(),
      mensagem: form.mensagem.trim(),
      tipo: form.tipo,
    };

    await api.post('/ouvidoria/moradores', payload);
    
    setForm({ assunto: '', mensagem: '', tipo: 'SUGESTAO' });
    loadData();
    alert("Enviado com sucesso! A gestão será notificada.");
  } catch (err: any) { 
    console.error("Erro detalhado do servidor:", err.response?.data);
    alert("Erro 500: O servidor não conseguiu processar sua solicitação."); 
  }
};

  const updateField = (field: 'assunto' | 'mensagem', rawValue: string, maxLength: number) => {
    const nextValue = normalizeForInput(rawValue, sanitizeText, maxLength);
    setForm((current) => ({ ...current, [field]: nextValue }));
    setFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(
        rawValue,
        nextValue,
        field === 'assunto' ? ALLOWED_MESSAGES.assunto : ALLOWED_MESSAGES.texto,
        maxLength,
      ),
    }));
  };

  const handleResponder = async (id: string) => {
    if (!respostaTxt[id]) return;
    try {
      await api.patch(`/ouvidoria/moradores/${id}/responder`, { 
        respostaAdmin: respostaTxt[id] 
      });
      setRespostaTxt({ ...respostaTxt, [id]: '' });
      loadData();
    } catch (err) { alert("Erro ao responder."); }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center gap-4 mb-10">
          <button onClick={goBack} className="p-3 bg-white rounded-full shadow-sm hover:bg-slate-50 border border-slate-100 transition-all">
            <ArrowLeft size={20} className="text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Ouvidoria & Sugestões</h1>
            <p className="text-slate-500 text-sm font-medium">Canal direto com a administração</p>
          </div>
        </header>

        {/* Formulário de Envio (Só Morador) */}
        {user?.role === 'MORADOR' && (
          <form onSubmit={handleSubmit} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-600 p-2 rounded-xl text-white shadow-lg shadow-blue-100">
                <LifeBuoy size={20} />
              </div>
              <h2 className="font-bold text-slate-800 text-lg">Nova Mensagem</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Assunto</label>
                <input
                  required
                  type="text"
                  maxLength={FIELD_LIMITS.assunto}
                  placeholder="Assunto (ex: Sugestão para a piscina)"
                  className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={form.assunto}
                  onChange={e => updateField('assunto', e.target.value, FIELD_LIMITS.assunto)}
                />
                {fieldErrors.assunto && <p className="mt-1 text-xs text-red-600">{fieldErrors.assunto}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Tipo</label>
                <select className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 appearance-none font-bold text-slate-600" value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value as any})}>
                <option value="SUGESTAO">💡 Sugestão</option>
                <option value="RECLAMACAO">⚠️ Reclamação</option>
              </select>
              </div>
            </div>
            
            <label className="mb-1 block text-sm font-bold text-slate-700">Mensagem</label>
            <textarea
              required
              maxLength={FIELD_LIMITS.descricaoMedia}
              placeholder="Escreva sua mensagem detalhadamente..."
              className="w-full p-4 bg-slate-50 rounded-2xl h-32 mb-4 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              value={form.mensagem}
              onChange={e => updateField('mensagem', e.target.value, FIELD_LIMITS.descricaoMedia)}
            />
            {fieldErrors.mensagem && <p className="-mt-2 mb-4 text-xs text-red-600">{fieldErrors.mensagem}</p>}
            
            <button type="submit" className="w-full md:w-auto bg-blue-600 text-white px-10 py-4 rounded-2xl font-black hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all flex items-center justify-center gap-2">
              <Send size={18} /> ENVIAR MENSAGEM
            </button>
          </form>
        )}

        {/* Listagem de Mensagens */}
        <div className="space-y-6">
          {mensagens.map((item) => (
            <div key={item.id} className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 md:p-8">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className={`text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider mb-2 inline-block ${
                      item.tipo === 'SUGESTAO' ? 'bg-purple-100 text-purple-600' : 'bg-red-100 text-red-600'
                    }`}>
                      {item.tipo}
                    </span>
                    <h3 className="text-xl font-bold text-slate-800">{item.assunto}</h3>
                    {isAdminScope && (
                      <p className="text-[11px] font-bold text-blue-600 mt-1 uppercase flex items-center gap-1">
                        <User size={12} />
                        {item.morador?.nome} | {item.morador?.role === 'ZELADOR' ? 'Zelador' : 'Apto'} {item.morador?.apto}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase ${
                      item.status === 'RESPONDIDO' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'
                    }`}>
                      {item.status}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold">{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <p className="text-slate-600 text-sm leading-relaxed mb-6 bg-slate-50 p-4 rounded-2xl border-l-2 border-slate-200">
                  {item.mensagem}
                </p>

                {/* Resposta do Administrador */}
                {item.respostaAdmin ? (
                  <div className="bg-blue-50/50 p-6 rounded-2xl border-l-4 border-blue-500 relative">
                    <div className="flex items-center gap-2 mb-2">
                      <Reply size={14} className="text-blue-600 -scale-x-100" />
                      <span className="text-xs font-black text-blue-600 uppercase tracking-tighter">Resposta da Administração</span>
                    </div>
                    <p className="text-slate-700 text-sm italic">{item.respostaAdmin}</p>
                  </div>
                ) : isAdminScope ? (
                  <div className="mt-4 pt-4 border-t border-slate-50">
                    <div className="flex gap-2">
                      <input 
                        className="flex-1 bg-slate-100 p-4 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" 
                        placeholder="Escreva uma resposta oficial..."
                        value={respostaTxt[item.id] || ''}
                        onChange={e => setRespostaTxt({ ...respostaTxt, [item.id]: e.target.value })}
                      />
                      <button 
                        onClick={() => handleResponder(item.id)}
                        className="bg-slate-900 text-white px-6 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center gap-2"
                      >
                        <Send size={16} /> Responder
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-slate-400 text-[11px] font-bold italic">
                    <Clock size={14} /> Aguardando posicionamento da gestão...
                  </div>
                )}
              </div>
            </div>
          ))}

          {mensagens.length === 0 && (
            <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-slate-200">
              <MessageSquare className="mx-auto text-slate-200 mb-4" size={48} />
              <p className="text-slate-400 font-medium italic">Nenhuma interação encontrada.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
