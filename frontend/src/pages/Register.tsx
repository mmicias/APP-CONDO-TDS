import React from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { User, Mail, Lock, Building, CreditCard, ArrowLeft, Smartphone } from 'lucide-react';

export const RegisterPage = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  const navigate = useNavigate();

  const onSubmit = async (data: any) => {
    try {
      await api.post('/auth/register', { ...data });
      alert('Cadastro realizado com sucesso! Você já pode entrar.');
      navigate('/');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Erro ao realizar cadastro.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-100">
        <Link to="/" className="flex items-center text-slate-400 hover:text-blue-600 mb-6 text-sm transition-colors">
          <ArrowLeft size={16} className="mr-2" /> Voltar para o Login
        </Link>

        <h2 className="text-2xl font-bold text-slate-800 mb-2">Criar sua Conta</h2>
        <p className="text-slate-500 mb-8 text-sm">Preencha os dados do morador para acessar o portal.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="relative">
            <User className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              {...register('nome')}
              placeholder="Nome Completo"
              className="w-full pl-10 pr-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="relative">
            <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              {...register('email')}
              type="email"
              placeholder="E-mail"
              className="w-full pl-10 pr-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="relative">
            <Smartphone className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              {...register('phone')}
              type="tel"
              placeholder="Telefone (ex: +55 11 99999-9999)"
              className="w-full pl-10 pr-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="relative">
            <CreditCard className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              {...register('cpf')}
              placeholder="CPF (apenas números)"
              className="w-full pl-10 pr-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <Building className="absolute left-3 top-3 text-slate-400" size={18} />
              <input
                {...register('apto')}
                placeholder="Apartamento"
                className="w-full pl-10 pr-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <input
              {...register('bloco')}
              placeholder="Bloco"
              className="w-full px-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              {...register('password')}
              type="password"
              placeholder="Sua senha"
              className="w-full pl-10 pr-4 py-2 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-100 mt-4"
          >
            Cadastrar Morador
          </button>

          {Object.keys(errors).length > 0 && (
            <p className="text-xs text-red-500">Revise os campos do formulário e tente novamente.</p>
          )}
        </form>
      </div>
    </div>
  );
};
