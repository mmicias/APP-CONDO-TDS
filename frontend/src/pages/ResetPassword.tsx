import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle, ArrowRight } from 'lucide-react';
import api from '../services/api';

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      alert("Link inválido ou ausente.");
      return;
    }
    if (form.password.length < 8) {
      alert("A senha deve ter no mínimo 8 caracteres.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      alert("As senhas não coincidem!");
      return;
    }

    setStatus('loading');
    try {
      await api.post('/auth/reset-password', { token, novaSenha: form.password });
      setStatus('success');
      setTimeout(() => navigate('/'), 3000);
    } catch (err) {
      setStatus('error');
      alert("Erro ao redefinir. O link pode ter expirado.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] p-10 shadow-2xl shadow-slate-200/50 border border-slate-100">
        
        {status === 'success' ? (
          <div className="text-center animate-in fade-in zoom-in duration-300">
            <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-2">Senha Alterada!</h2>
            <p className="text-slate-500 text-sm mb-8 font-medium">Sua conta está segura. Redirecionando para o login...</p>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tighter leading-none mb-2">
                Nova <span className="text-blue-600">Senha</span>
              </h1>
              <p className="text-slate-500 text-sm font-medium italic">Defina uma senha forte para seu acesso.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 ml-4 uppercase tracking-widest">Nova Senha</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-4 text-slate-300" size={18} />
                  <input 
                    required 
                    type={showPassword ? "text" : "password"} 
                    className="w-full pl-12 pr-12 py-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    value={form.password}
                    onChange={e => setForm({...form, password: e.target.value})}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 text-slate-300 hover:text-blue-500">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 ml-4 uppercase tracking-widest">Confirmar Senha</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-4 text-slate-300" size={18} />
                  <input 
                    required 
                    type={showPassword ? "text" : "password"} 
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    value={form.confirmPassword}
                    onChange={e => setForm({...form, confirmPassword: e.target.value})}
                  />
                </div>
              </div>

              <button 
                disabled={status === 'loading' || !token}
                type="submit" 
                className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl hover:bg-blue-600 transition-all flex items-center justify-center gap-2 group"
              >
                {status === 'loading' ? 'Atualizando...' : (
                  <>Atualizar Senha <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" /></>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
