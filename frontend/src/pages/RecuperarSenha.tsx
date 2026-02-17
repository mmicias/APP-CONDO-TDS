import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Send, CheckCircle } from 'lucide-react';

export const RecuperarSenha = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [enviado, setEnviado] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Aqui entrará sua chamada de API no futuro
        console.log("Recuperar senha para:", email);
        setEnviado(true);
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-[2.5rem] p-10 shadow-xl shadow-slate-200/50 border border-slate-100">

                <button
                    onClick={() => navigate('/login')}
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
                                Insira seu e-mail cadastrado para receber as instruções de redefinição de senha.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="relative">
                                <label className="text-[10px] font-black text-slate-400 ml-4 uppercase tracking-widest">E-mail de Cadastro</label>
                                <div className="relative flex items-center">
                                    <Mail className="absolute left-4 text-slate-300" size={20} />
                                    <input
                                        required
                                        type="email"
                                        placeholder="exemplo@email.com"
                                        className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none ring-1 ring-slate-100 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                            >
                                <Send size={18} /> Enviar Instruções
                            </button>
                        </form>
                    </>
                ) : (
                    <div className="text-center py-4">
                        <div className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                            <CheckCircle size={40} />
                        </div>
                        <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter mb-2">E-mail Enviado!</h2>
                        <p className="text-slate-500 text-sm mb-8">
                            Se o e-mail <strong>{email}</strong> estiver em nossa base, você receberá um link em instantes.
                        </p>
                        <button
                            onClick={() => navigate('/login')}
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