import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Building2, Globe, LogOut, PlusCircle, RefreshCcw, Save, ShieldCheck, UsersRound } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeCpf,
  sanitizeDomain,
  sanitizeEmail,
  sanitizeName,
  sanitizeSlug,
  sanitizeText,
} from '../utils/formRules';

type CondominioRecord = {
  id: string;
  nome: string;
  slug: string;
  dominio?: string | null;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
};

type FormState = {
  id: string;
  nome: string;
  slug: string;
  dominio: string;
  ativo: boolean;
};

type ProfissionalRecord = {
  id: string;
  nome: string;
  email: string;
  cpf: string;
  tenantIds: string[];
  condominios: Array<{ id: string; nome: string }>;
};

type ProfissionalFormState = {
  nome: string;
  email: string;
  cpf: string;
  password: string;
  cargo: string;
  tenantIds: string[];
};

const emptyForm: FormState = {
  id: '',
  nome: '',
  slug: '',
  dominio: '',
  ativo: true,
};

const emptyProfissionalForm: ProfissionalFormState = {
  nome: '',
  email: '',
  cpf: '',
  password: '',
  cargo: 'Administrativo',
  tenantIds: [],
};

export const PlatformCondominios = () => {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [condominios, setCondominios] = useState<CondominioRecord[]>([]);
  const [formData, setFormData] = useState<FormState>(emptyForm);
  const [condominioFieldErrors, setCondominioFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [profissionais, setProfissionais] = useState<ProfissionalRecord[]>([]);
  const [savingProfissional, setSavingProfissional] = useState(false);
  const [editingProfissionalId, setEditingProfissionalId] = useState<string | null>(null);
  const [togglingCondominioId, setTogglingCondominioId] = useState<string | null>(null);
  const [profissionalForm, setProfissionalForm] = useState<ProfissionalFormState>(emptyProfissionalForm);
  const [profissionalFieldErrors, setProfissionalFieldErrors] = useState<
    Partial<Record<Exclude<keyof ProfissionalFormState, 'tenantIds'>, string>>
  >({});

  const title = useMemo(
    () => (editingId ? 'Atualizar condomínio da plataforma' : 'Cadastrar novo condomínio'),
    [editingId],
  );

  const loadCondominios = async () => {
    try {
      setLoading(true);
      const response = await api.get('/condominios/admin');
      setCondominios(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Erro ao carregar condomínios da plataforma:', error);
      alert('Não foi possível carregar os condomínios da plataforma.');
    } finally {
      setLoading(false);
    }
  };

  const loadProfissionais = async () => {
    try {
      const response = await api.get('/users/platform/profissionais');
      setProfissionais(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Erro ao carregar síndicas profissionais:', error);
      alert('Não foi possível carregar a carteira do administrativo.');
    }
  };

  useEffect(() => {
    void loadCondominios();
    void loadProfissionais();
  }, []);

  const updateCondominioField = (
    field: keyof FormState,
    rawValue: string,
    sanitizer: (value: string) => string,
    maxLength: number,
    allowedMessage: string,
  ) => {
    const nextValue = normalizeForInput(rawValue, sanitizer, maxLength);
    setFormData((current) => ({ ...current, [field]: nextValue }));
    setCondominioFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, allowedMessage, maxLength),
    }));
  };

  const updateProfissionalField = (
    field: Exclude<keyof ProfissionalFormState, 'tenantIds'>,
    rawValue: string,
    sanitizer: (value: string) => string,
    maxLength: number,
    allowedMessage: string,
  ) => {
    const nextValue = normalizeForInput(rawValue, sanitizer, maxLength);
    setProfissionalForm((current) => ({ ...current, [field]: nextValue }));
    setProfissionalFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, allowedMessage, maxLength),
    }));
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setCondominioFieldErrors({});
  };

  const startEdit = (item: CondominioRecord) => {
    setEditingId(item.id);
    setFormData({
      id: item.id,
      nome: item.nome,
      slug: item.slug,
      dominio: item.dominio || '',
      ativo: item.ativo,
    });
    setCondominioFieldErrors({});
  };

  const resetProfissionalForm = () => {
    setEditingProfissionalId(null);
    setProfissionalForm(emptyProfissionalForm);
    setProfissionalFieldErrors({});
  };

  const startEditProfissional = (item: ProfissionalRecord) => {
    setEditingProfissionalId(item.id);
      setProfissionalForm({
        nome: item.nome,
        email: item.email,
        cpf: item.cpf,
        password: '',
        cargo: 'Administrativo',
        tenantIds: item.tenantIds,
      });
    setProfissionalFieldErrors({});
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (Object.values(condominioFieldErrors).some(Boolean)) {
      alert('Revise os campos do condomínio antes de continuar.');
      return;
    }

    const payload = {
      id: formData.id.trim(),
      nome: formData.nome.trim(),
      slug: formData.slug.trim().toLowerCase(),
      dominio: formData.dominio.trim().toLowerCase(),
      ativo: formData.ativo,
    };

    try {
      setSaving(true);
      if (editingId) {
        await api.patch(`/condominios/admin/${editingId}`, {
          nome: payload.nome,
          slug: payload.slug,
          dominio: payload.dominio,
          ativo: payload.ativo,
        });
      } else {
        await api.post('/condominios/admin', payload);
      }

      await loadCondominios();
      resetForm();
      alert(editingId ? 'Condomínio atualizado com sucesso.' : 'Condomínio criado com sucesso.');
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível salvar o condomínio.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitProfissional = async (event: FormEvent) => {
    event.preventDefault();
    if (Object.values(profissionalFieldErrors).some(Boolean)) {
      alert('Revise os campos do administrativo antes de continuar.');
      return;
    }

    const payload = {
      nome: profissionalForm.nome.trim(),
      email: profissionalForm.email.trim().toLowerCase(),
      cpf: profissionalForm.cpf.trim(),
      password: profissionalForm.password,
      cargo: profissionalForm.cargo.trim(),
      tenantIds: profissionalForm.tenantIds,
    };

    try {
      setSavingProfissional(true);
      if (editingProfissionalId) {
        await api.patch(`/users/platform/profissionais/${editingProfissionalId}`, {
          nome: payload.nome,
          email: payload.email,
          cpf: payload.cpf,
          password: payload.password || undefined,
          cargo: payload.cargo,
          tenantIds: payload.tenantIds,
        });
      } else {
        await api.post('/users/platform/profissionais', payload);
      }

      await loadProfissionais();
      resetProfissionalForm();
      alert(editingProfissionalId ? 'Administrativo atualizado com sucesso.' : 'Administrativo criado com sucesso.');
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível salvar o administrativo.');
    } finally {
      setSavingProfissional(false);
    }
  };

  const toggleCondominioStatus = async (item: CondominioRecord) => {
    const nextStatus = !item.ativo;
    const actionLabel = nextStatus ? 'reativar' : 'inativar';

    if (!window.confirm(`Deseja ${actionLabel} o condomínio ${item.nome}?`)) {
      return;
    }

    try {
      setTogglingCondominioId(item.id);
      await api.patch(`/condominios/admin/${item.id}/status`, {
        ativo: nextStatus,
      });
      await loadCondominios();
      alert(nextStatus ? 'Condomínio reativado com sucesso.' : 'Condomínio inativado com sucesso.');
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível atualizar o status do condomínio.');
    } finally {
      setTogglingCondominioId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="sticky top-0 z-20 border-b bg-white px-6 py-4 shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-900 p-2 text-white">
              <ShieldCheck size={18} />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Plataforma</p>
              <h1 className="text-lg font-black tracking-tight text-slate-800">Gestão Central de Condomínios</h1>
            </div>
          </div>

          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-bold text-red-600 transition-all hover:bg-red-50"
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </nav>

      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-[1fr_1.1fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight text-slate-800">{title}</h2>
              <p className="mt-1 text-sm text-slate-500">
                Cadastre, ajuste e mantenha cada condomínio isolado na plataforma.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition-all hover:bg-slate-50"
            >
              <RefreshCcw size={14} />
              Limpar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">Tenant ID</label>
              <input
                required
                disabled={!!editingId}
                maxLength={FIELD_LIMITS.slug}
                value={formData.id}
                onChange={(event) =>
                  updateCondominioField('id', event.target.value, sanitizeSlug, FIELD_LIMITS.slug, ALLOWED_MESSAGES.slug)
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                placeholder="condominio-terra-do-sol"
              />
              {condominioFieldErrors.id && <p className="mt-1 text-xs text-red-600">{condominioFieldErrors.id}</p>}
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">Nome do condomínio</label>
              <div className="relative">
                <Building2 className="absolute left-4 top-3.5 text-slate-300" size={18} />
                <input
                  required
                  maxLength={FIELD_LIMITS.condominioNome}
                  value={formData.nome}
                  onChange={(event) =>
                    updateCondominioField(
                      'nome',
                      event.target.value,
                      sanitizeName,
                      FIELD_LIMITS.condominioNome,
                      ALLOWED_MESSAGES.nome,
                    )
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Condomínio Terra do Sol"
                />
              </div>
              {condominioFieldErrors.nome && <p className="mt-1 text-xs text-red-600">{condominioFieldErrors.nome}</p>}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Slug</label>
                <input
                  required
                  maxLength={FIELD_LIMITS.slug}
                  value={formData.slug}
                  onChange={(event) =>
                    updateCondominioField('slug', event.target.value, sanitizeSlug, FIELD_LIMITS.slug, ALLOWED_MESSAGES.slug)
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="terra-do-sol"
                />
                {condominioFieldErrors.slug && <p className="mt-1 text-xs text-red-600">{condominioFieldErrors.slug}</p>}
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Domínio</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-3.5 text-slate-300" size={18} />
                  <input
                    type="text"
                    inputMode="url"
                    maxLength={FIELD_LIMITS.dominio}
                    value={formData.dominio}
                    onChange={(event) =>
                      updateCondominioField(
                        'dominio',
                        event.target.value,
                        sanitizeDomain,
                        FIELD_LIMITS.dominio,
                        ALLOWED_MESSAGES.dominio,
                      )
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder="terra-do-sol.techuser.com.br"
                  />
                </div>
                {condominioFieldErrors.dominio && <p className="mt-1 text-xs text-red-600">{condominioFieldErrors.dominio}</p>}
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">
              <input
                type="checkbox"
                checked={formData.ativo}
                onChange={(event) => setFormData((current) => ({ ...current, ativo: event.target.checked }))}
                className="h-4 w-4 rounded border-slate-300"
              />
              Condomínio ativo para login e onboarding
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-blue-700 disabled:opacity-70"
            >
              {editingId ? <Save size={16} /> : <PlusCircle size={16} />}
              {saving ? 'Salvando...' : editingId ? 'Atualizar condomínio' : 'Criar condomínio'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight text-slate-800">Condomínios cadastrados</h2>
              <p className="mt-1 text-sm text-slate-500">
                {user?.nome} está operando com visão global e controle de status dos condomínios.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black uppercase tracking-wide text-slate-500">
              {condominios.length} itens
            </span>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Carregando condomínios...</div>
          ) : (
            <div className="space-y-3">
              {condominios.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all hover:border-blue-300"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-black text-slate-800">{item.nome}</h3>
                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-wide ${
                            item.ativo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {item.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                      <p className="mt-1 break-all text-xs font-bold text-slate-500">Tenant: {item.id}</p>
                      <p className="mt-1 text-xs text-slate-500">Slug: {item.slug}</p>
                      <p className="mt-1 text-xs text-slate-500">Domínio: {item.dominio || 'Não configurado'}</p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-end">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100"
                      >
                        <Save size={14} />
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={togglingCondominioId === item.id}
                        onClick={() => toggleCondominioStatus(item)}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all disabled:opacity-70 ${
                          item.ativo
                            ? 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {togglingCondominioId === item.id
                          ? 'Atualizando...'
                          : item.ativo
                            ? 'Inativar condomínio'
                            : 'Reativar condomínio'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight text-slate-800">
                {editingProfissionalId ? 'Editar administrativo' : 'Novo administrativo'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Vincule uma conta a vários condomínios sem conceder acesso global de plataforma.
              </p>
            </div>
            <button
              type="button"
              onClick={resetProfissionalForm}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition-all hover:bg-slate-50"
            >
              <RefreshCcw size={14} />
              Limpar
            </button>
          </div>

          <form onSubmit={handleSubmitProfissional} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Nome</label>
                <input
                  required
                  maxLength={FIELD_LIMITS.nome}
                  value={profissionalForm.nome}
                  onChange={(event) =>
                    updateProfissionalField('nome', event.target.value, sanitizeName, FIELD_LIMITS.nome, ALLOWED_MESSAGES.nome)
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
                {profissionalFieldErrors.nome && <p className="mt-1 text-xs text-red-600">{profissionalFieldErrors.nome}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Cargo</label>
                <input
                  maxLength={FIELD_LIMITS.empresa}
                  value={profissionalForm.cargo}
                  onChange={(event) =>
                    updateProfissionalField(
                      'cargo',
                      event.target.value,
                      sanitizeText,
                      FIELD_LIMITS.empresa,
                      ALLOWED_MESSAGES.texto,
                    )
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
                {profissionalFieldErrors.cargo && <p className="mt-1 text-xs text-red-600">{profissionalFieldErrors.cargo}</p>}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">E-mail</label>
                <input
                  required
                  type="email"
                  maxLength={FIELD_LIMITS.email}
                  value={profissionalForm.email}
                  onChange={(event) =>
                    updateProfissionalField(
                      'email',
                      event.target.value,
                      sanitizeEmail,
                      FIELD_LIMITS.email,
                      ALLOWED_MESSAGES.email,
                    )
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
                {profissionalFieldErrors.email && <p className="mt-1 text-xs text-red-600">{profissionalFieldErrors.email}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">CPF</label>
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={FIELD_LIMITS.cpfMasked}
                  value={profissionalForm.cpf}
                  onChange={(event) =>
                    updateProfissionalField('cpf', event.target.value, sanitizeCpf, FIELD_LIMITS.cpfMasked, ALLOWED_MESSAGES.cpf)
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
                {profissionalFieldErrors.cpf && <p className="mt-1 text-xs text-red-600">{profissionalFieldErrors.cpf}</p>}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                {editingProfissionalId ? 'Nova senha (opcional)' : 'Senha'}
              </label>
              <input
                type="password"
                required={!editingProfissionalId}
                maxLength={FIELD_LIMITS.senha}
                value={profissionalForm.password}
                onChange={(event) =>
                  updateProfissionalField(
                    'password',
                    event.target.value,
                    (value) => value.replace(/\s/g, ''),
                    FIELD_LIMITS.senha,
                    'A senha não pode conter espaços.',
                  )
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
              />
              {profissionalFieldErrors.password && <p className="mt-1 text-xs text-red-600">{profissionalFieldErrors.password}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">Carteira de condomínios</label>
              <div className="grid gap-2 md:grid-cols-2">
                {condominios.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={profissionalForm.tenantIds.includes(item.id)}
                      onChange={(event) =>
                        setProfissionalForm((current) => ({
                          ...current,
                          tenantIds: event.target.checked
                            ? [...current.tenantIds, item.id]
                            : current.tenantIds.filter((tenantId) => tenantId !== item.id),
                        }))
                      }
                    />
                    <span>{item.nome}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfissional}
              className="inline-flex items-center gap-2 rounded-2xl bg-fuchsia-600 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-fuchsia-700 disabled:opacity-70"
            >
              <UsersRound size={16} />
              {savingProfissional ? 'Salvando...' : editingProfissionalId ? 'Atualizar administrativo' : 'Criar administrativo'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight text-slate-800">Carteira profissional cadastrada</h2>
              <p className="mt-1 text-sm text-slate-500">Contas que operam múltiplos condomínios sem acesso global irrestrito.</p>
            </div>
            <span className="rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-black uppercase tracking-wide text-fuchsia-700">
              {profissionais.length} perfis
            </span>
          </div>

          <div className="space-y-3">
            {profissionais.map((item) => (
              <article key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h3 className="text-sm font-black text-slate-800">{item.nome}</h3>
                    <p className="mt-1 text-xs text-slate-500">{item.email}</p>
                    <p className="mt-1 text-xs text-slate-500">CPF: {item.cpf}</p>
                    <p className="mt-2 text-[11px] font-black uppercase tracking-wide text-slate-400">Condomínios vinculados</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.condominios.map((condominio) => (
                        <span key={condominio.id} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700">
                          {condominio.nome}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEditProfissional(item)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100"
                  >
                    <Save size={14} />
                    Editar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
