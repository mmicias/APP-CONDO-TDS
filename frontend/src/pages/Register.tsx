import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building, CreditCard, Lock, Mail, Smartphone, User, Users, Wrench } from 'lucide-react';
import api from '../services/api';
import {
  CondominioPublico,
  getSelectedTenantId,
  listarCondominiosPublicos,
  setSelectedTenantId,
} from '../services/condominios';

type RegisterFormData = {
  tenantId: string;
  nome: string;
  email: string;
  phone?: string;
  cpf: string;
  apto: string;
  bloco: string;
  password: string;
};

function normalizeCpf(value: string): string {
  return (value || '').replace(/\D/g, '');
}

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [condominios, setCondominios] = useState<CondominioPublico[]>([]);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>();
  const tenantIdRegister = register('tenantId', {
    required: 'Selecione o condomínio',
  });

  useEffect(() => {
    const loadCondominios = async () => {
      const items = await listarCondominiosPublicos();
      setCondominios(items);
      const storedTenantId = getSelectedTenantId();
      const nextTenantId = items.find((item) => item.id === storedTenantId)?.id || items[0]?.id || '';
      if (nextTenantId) {
        setValue('tenantId', nextTenantId);
        setSelectedTenantId(nextTenantId);
      }
    };

    void loadCondominios();
  }, [setValue]);

  const onSubmit = async (rawData: RegisterFormData) => {
    const payload = {
      ...rawData,
      nome: rawData.nome.trim(),
      email: rawData.email.trim().toLowerCase(),
      phone: rawData.phone?.trim() || undefined,
      cpf: normalizeCpf(rawData.cpf),
      apto: rawData.apto.trim(),
      bloco: rawData.bloco.trim(),
      tenantId: rawData.tenantId.trim(),
    };

    try {
      await api.post('/auth/register', payload);
      alert('Cadastro realizado com sucesso! Você já pode entrar.');
      navigate('/');
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Erro ao realizar cadastro.');
    }
  };

  return (
    <div className="min-h-dvh bg-gradient-to-br from-slate-100 via-white to-cyan-100 px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-4xl rounded-3xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="grid lg:grid-cols-[0.95fr_1.25fr]">
          <aside className="bg-slate-900 px-6 py-7 sm:px-8 sm:py-9 text-white">
            <Link
              to="/"
              className="inline-flex items-center text-slate-200 hover:text-white mb-7 text-sm transition-colors"
            >
              <ArrowLeft size={16} className="mr-2" /> Voltar para o Login
            </Link>

            <h1 className="text-2xl font-black leading-tight">Novo Cadastro</h1>
            <p className="mt-3 text-sm text-slate-200 leading-relaxed">
              O cadastro público é exclusivo para moradores. Perfis Zelador e Síndico são criados pela administração.
            </p>

            <div className="mt-6 space-y-3 text-sm">
              <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-3">
                <p className="font-bold flex items-center gap-2">
                  <Users size={15} /> Morador
                </p>
                <p className="mt-1 text-slate-200">Cadastro disponível nesta tela.</p>
              </div>
              <div className="rounded-xl border border-amber-300/30 bg-amber-500/10 p-3">
                <p className="font-bold flex items-center gap-2">
                  <Wrench size={15} /> Zelador
                </p>
                <p className="mt-1 text-slate-200">Cadastro pelo módulo administrativo.</p>
              </div>
              <div className="rounded-xl border border-sky-300/30 bg-sky-500/10 p-3">
                <p className="font-bold flex items-center gap-2">
                  <Building size={15} /> Síndico
                </p>
                <p className="mt-1 text-slate-200">Cadastro pelo módulo administrativo.</p>
              </div>
            </div>
          </aside>

          <section className="p-5 sm:p-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-1">Cadastro de Morador</h2>
            <p className="text-slate-500 text-sm mb-6">Preencha os dados abaixo para ativar seu acesso.</p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="relative">
                <Building className="absolute left-3 top-3 text-slate-400" size={18} />
                <select
                  {...tenantIdRegister}
                  className={`w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 appearance-none ${
                    errors.tenantId ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                  }`}
                  onChange={(event) => {
                    tenantIdRegister.onChange(event);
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
                {errors.tenantId && <p className="mt-1 text-xs text-red-600">{errors.tenantId.message}</p>}
              </div>

              <div className="relative">
                <User className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  {...register('nome', {
                    required: 'Informe o nome completo',
                    minLength: { value: 3, message: 'Nome muito curto' },
                    maxLength: { value: 120, message: 'Nome muito longo' },
                  })}
                  placeholder="Nome completo"
                  className={`w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 ${
                    errors.nome ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                  }`}
                />
                {errors.nome && <p className="mt-1 text-xs text-red-600">{errors.nome.message}</p>}
              </div>

              <div className="relative">
                <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  {...register('email', {
                    required: 'Informe o e-mail',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'E-mail inválido',
                    },
                  })}
                  type="email"
                  inputMode="email"
                  autoCapitalize="none"
                  placeholder="E-mail"
                  className={`w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 ${
                    errors.email ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                  }`}
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>

              <div className="relative">
                <Smartphone className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  {...register('phone', {
                    pattern: {
                      value: /^[+\d()\s.-]{10,20}$/,
                      message: 'Telefone inválido',
                    },
                  })}
                  type="tel"
                  inputMode="tel"
                  placeholder="Telefone (opcional) - ex: +55 11 99999-9999"
                  className={`w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 ${
                    errors.phone ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                  }`}
                />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <CreditCard className="absolute left-3 top-3 text-slate-400" size={18} />
                  <input
                    {...register('cpf', {
                      required: 'Informe o CPF',
                      pattern: {
                        value: /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/,
                        message: 'CPF inválido',
                      },
                    })}
                    placeholder="CPF"
                    className={`w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 ${
                      errors.cpf ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                    }`}
                  />
                  {errors.cpf && <p className="mt-1 text-xs text-red-600">{errors.cpf.message}</p>}
                </div>

                <div className="relative">
                  <Building className="absolute left-3 top-3 text-slate-400" size={18} />
                  <input
                    {...register('apto', {
                      required: 'Informe o apartamento',
                      maxLength: { value: 20, message: 'Máximo de 20 caracteres' },
                    })}
                    placeholder="Apartamento"
                    className={`w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 ${
                      errors.apto ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                    }`}
                  />
                  {errors.apto && <p className="mt-1 text-xs text-red-600">{errors.apto.message}</p>}
                </div>
              </div>

              <input
                {...register('bloco', {
                  required: 'Informe o bloco',
                  maxLength: { value: 20, message: 'Máximo de 20 caracteres' },
                })}
                placeholder="Bloco"
                className={`w-full px-4 py-2.5 border rounded-xl outline-none focus:ring-2 ${
                  errors.bloco ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                }`}
              />
              {errors.bloco && <p className="-mt-2 text-xs text-red-600">{errors.bloco.message}</p>}

              <div className="relative">
                <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  {...register('password', {
                    required: 'Informe uma senha',
                    minLength: { value: 8, message: 'A senha deve ter no mínimo 8 caracteres' },
                    maxLength: { value: 128, message: 'Senha muito longa' },
                  })}
                  type="password"
                  placeholder="Sua senha"
                  className={`w-full pl-10 pr-4 py-2.5 border rounded-xl outline-none focus:ring-2 ${
                    errors.password ? 'border-red-500 focus:ring-red-100' : 'border-slate-200 focus:ring-blue-100'
                  }`}
                />
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-75 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-100 mt-3"
              >
                {isSubmitting ? 'Cadastrando...' : 'Cadastrar Morador'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};
