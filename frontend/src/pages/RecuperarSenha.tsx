import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Mail, Send, Smartphone } from 'lucide-react';
import api from '../services/api';
import {
  CondominioPublico,
  getSelectedTenantId,
  listarCondominiosPublicos,
  setSelectedTenantId,
} from '../services/condominios';

type RecoveryChannel = 'EMAIL' | 'WHATSAPP';

export const RecuperarSenha = () => {
  const navigate = useNavigate();
  const [channel, setChannel] = useState<RecoveryChannel>('EMAIL');
  const [condominios, setCondominios] = useState<CondominioPublico[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [devToken, setDevToken] = useState('');

  React.useEffect(() => {
    const loadCondominios = async () => {
      const items = await listarCondominiosPublicos();
      setCondominios(items);
      const storedTenantId = getSelectedTenantId();
      const nextTenantId = items.find((item) => item.id === storedTenantId)?.id || items[0]?.id || '';
      setTenantId(nextTenantId);
      if (nextTenantId) {
        setSelectedTenantId(nextTenantId);
      }
    };

    void loadCondominios();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) {
      alert('Selecione o condomínio para continuar.');
      return;
    }
    setLoading(true);

    try {
      const payload =
        channel === 'WHATSAPP'
          ? {
              channel: 'WHATSAPP',
              phone: phone.trim(),
              tenantId,
            }
          : {
              channel: 'EMAIL',
              email: email.trim().toLowerCase(),
              tenantId,
            };

      const response = await api.post('/auth/forgot-password', payload);
      setDevToken(String(response.data?.devResetToken || ''));
      setEnviado(true);
    } catch (error: any) {
      const message = error?.response?.data?.message;
      alert(Array.isArray(message) ? message[0] : message || 'Não foi possível iniciar a recuperação de senha.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] p-10 shadow-xl shadow-slate-200/50 border border-slate-100">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-400 hover:text-blue-600 transition-all mb-8 font-bold text-xs uppercase tracking-tighter"
        >
          <ArrowLeft size={20} /> Voltar para o login
        </button>

        {!enviado ? (
          <>
            <div className="mb-8">
              <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter leading-none mb-2">
                Recuperar <br /> <span className="text-blue-600">Acesso</span>
              </h1>
              <p className="text-slate-500 text-sm font-medium">
                Escolha o canal para receber as instruções de redefinição.
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setChannel('EMAIL')}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  channel === 'EMAIL'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                }`}
              >
                E-mail
              </button>
              <button
                type="button"
                onClick={() => setChannel('WHATSAPP')}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  channel === 'WHATSAPP'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                }`}
              >
                WhatsApp
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="relative">
                <label className="text-[10px] font-black text-slate-400 ml-4 uppercase tracking-widest">
                  Condomínio
                </label>
                <div className="relative flex items-center">
                  <select
                    required
                    className="w-full px-4 py-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    value={tenantId}
                    onChange={(event) => {
                      setTenantId(event.target.value);
                      setSelectedTenantId(event.target.value);
                    }}
                  >
                    <option value="">Selecione o condomínio</option>
                    {condominios.map((condominio) => (
                      <option key={condominio.id} value={condominio.id}>
                        {condominio.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {channel === 'EMAIL' ? (
                <div className="relative">
                  <label className="text-[10px] font-black text-slate-400 ml-4 uppercase tracking-widest">
                    E-mail de Cadastro
                  </label>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-4 text-slate-300" size={20} />
                    <input
                      required
                      type="email"
                      placeholder="exemplo@email.com"
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <label className="text-[10px] font-black text-slate-400 ml-4 uppercase tracking-widest">
                    Telefone com DDD
                  </label>
                  <div className="relative flex items-center">
                    <Smartphone className="absolute left-4 text-slate-300" size={20} />
                    <input
                      required
                      type="tel"
                      placeholder="(11) 99999-9999"
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-5 rounded-2xl font-black uppercase tracking-widest text-sm shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 ${
                  channel === 'WHATSAPP'
                    ? 'bg-emerald-600 text-white shadow-emerald-100 hover:bg-emerald-700'
                    : 'bg-blue-600 text-white shadow-blue-100 hover:bg-blue-700'
                }`}
              >
                <Send size={18} /> {loading ? 'Enviando...' : `Enviar por ${channel === 'WHATSAPP' ? 'WhatsApp' : 'E-mail'}`}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-2">Solicitação Enviada</h2>
            <p className="text-slate-500 text-sm mb-5">
              Se os dados informados estiverem em nossa base, você receberá instruções para redefinir sua senha.
            </p>
            {devToken && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-left mb-5">
                <p className="text-[11px] font-black uppercase tracking-wide text-amber-800">Token de teste</p>
                <p className="mt-1 break-all text-xs font-mono text-amber-900">{devToken}</p>
              </div>
            )}
            <button
              onClick={() => navigate('/')}
              className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-slate-800 transition-all"
            >
              Entendido
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
