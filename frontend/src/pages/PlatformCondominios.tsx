import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Building2, Globe, LogOut, PlusCircle, RefreshCcw, Save, ShieldCheck, UsersRound } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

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
  cargo: 'Síndica Profissional',
  tenantIds: [],
};

export const PlatformCondominios = () => {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [condominios, setCondominios] = useState<CondominioRecord[]>([]);
  const [formData, setFormData] = useState<FormState>(emptyForm);
  const [profissionais, setProfissionais] = useState<ProfissionalRecord[]>([]);
  const [savingProfissional, setSavingProfissional] = useState(false);
  const [editingProfissionalId, setEditingProfissionalId] = useState<string | null>(null);
  const [profissionalForm, setProfissionalForm] = useState<ProfissionalFormState>(emptyProfissionalForm);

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
      alert('Não foi possível carregar a carteira de síndicas profissionais.');
    }
  };

  useEffect(() => {
    void loadCondominios();
    void loadProfissionais();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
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
  };

  const resetProfissionalForm = () => {
    setEditingProfissionalId(null);
    setProfissionalForm(emptyProfissionalForm);
  };

  const startEditProfissional = (item: ProfissionalRecord) => {
    setEditingProfissionalId(item.id);
    setProfissionalForm({
      nome: item.nome,
      email: item.email,
      cpf: item.cpf,
      password: '',
      cargo: 'Síndica Profissional',
      tenantIds: item.tenantIds,
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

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
      alert(editingProfissionalId ? 'Síndica profissional atualizada com sucesso.' : 'Síndica profissional criada com sucesso.');
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível salvar a síndica profissional.');
    } finally {
      setSavingProfissional(false);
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
                Cadastre e mantenha tenants isolados da plataforma sem misturar dados entre condomínios.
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
                value={formData.id}
                onChange={(event) => setFormData((current) => ({ ...current, id: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                placeholder="condominio-terra-do-sol"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">Nome do condomínio</label>
              <div className="relative">
                <Building2 className="absolute left-4 top-3.5 text-slate-300" size={18} />
                <input
                  required
                  value={formData.nome}
                  onChange={(event) => setFormData((current) => ({ ...current, nome: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Condomínio Terra do Sol"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Slug</label>
                <input
                  required
                  value={formData.slug}
                  onChange={(event) => setFormData((current) => ({ ...current, slug: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="terra-do-sol"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Domínio</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-3.5 text-slate-300" size={18} />
                  <input
                    value={formData.dominio}
                    onChange={(event) => setFormData((current) => ({ ...current, dominio: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder="terra-do-sol.techuser.com.br"
                  />
                </div>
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
                {user?.nome} está operando com escopo global da plataforma.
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
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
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

                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100"
                    >
                      <Save size={14} />
                      Editar
                    </button>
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
                {editingProfissionalId ? 'Editar síndica profissional' : 'Nova síndica profissional'}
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
                  value={profissionalForm.nome}
                  onChange={(event) => setProfissionalForm((current) => ({ ...current, nome: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Cargo</label>
                <input
                  value={profissionalForm.cargo}
                  onChange={(event) => setProfissionalForm((current) => ({ ...current, cargo: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">E-mail</label>
                <input
                  required
                  type="email"
                  value={profissionalForm.email}
                  onChange={(event) => setProfissionalForm((current) => ({ ...current, email: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">CPF</label>
                <input
                  required
                  value={profissionalForm.cpf}
                  onChange={(event) => setProfissionalForm((current) => ({ ...current, cpf: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">
                {editingProfissionalId ? 'Nova senha (opcional)' : 'Senha'}
              </label>
              <input
                type="password"
                required={!editingProfissionalId}
                value={profissionalForm.password}
                onChange={(event) => setProfissionalForm((current) => ({ ...current, password: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-100"
              />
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
              {savingProfissional ? 'Salvando...' : editingProfissionalId ? 'Atualizar síndica profissional' : 'Criar síndica profissional'}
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
