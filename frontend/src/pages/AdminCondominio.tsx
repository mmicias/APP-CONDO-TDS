import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Building2, Globe, Save } from 'lucide-react';
import api from '../services/api';
import { useBackOrFallback } from '../utils/navigation';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeDomain,
  sanitizeName,
  sanitizeSlug,
} from '../utils/formRules';

type CondominioAtual = {
  id: string;
  nome: string;
  slug: string;
  dominio?: string | null;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
};

type FormState = {
  nome: string;
  slug: string;
  dominio: string;
};

export const AdminCondominio = () => {
  const goBack = useBackOrFallback('/admin/dashboard');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [condominio, setCondominio] = useState<CondominioAtual | null>(null);
  const [formData, setFormData] = useState<FormState>({ nome: '', slug: '', dominio: '' });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const updateField = (
    field: keyof FormState,
    rawValue: string,
    sanitizer: (value: string) => string,
    maxLength: number,
    allowedMessage: string,
  ) => {
    const nextValue = normalizeForInput(rawValue, sanitizer, maxLength);
    setFormData((current) => ({ ...current, [field]: nextValue }));
    setFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, allowedMessage, maxLength),
    }));
  };

  useEffect(() => {
    const loadCondominio = async () => {
      try {
        setLoading(true);
        const response = await api.get('/condominios/current');
        const current = response.data as CondominioAtual;
        setCondominio(current);
        setFormData({
          nome: current.nome || '',
          slug: current.slug || '',
          dominio: current.dominio || '',
        });
        setFieldErrors({});
      } catch (error) {
        console.error('Erro ao carregar condomínio atual:', error);
        alert('Não foi possível carregar as configurações do condomínio.');
      } finally {
        setLoading(false);
      }
    };

    void loadCondominio();
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (Object.values(fieldErrors).some(Boolean)) {
      alert('Revise os campos destacados antes de continuar.');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        nome: formData.nome.trim(),
        slug: formData.slug.trim().toLowerCase(),
        dominio: formData.dominio.trim().toLowerCase(),
      };
      const response = await api.patch('/condominios/current', payload);
      const updated = response.data as CondominioAtual;
      setCondominio(updated);
      setFormData({
        nome: updated.nome || '',
        slug: updated.slug || '',
        dominio: updated.dominio || '',
      });
      alert('Condomínio atualizado com sucesso.');
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível atualizar o condomínio.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-800">Configurações do Condomínio</h1>
            <p className="text-sm text-slate-500">
              Edite o nome, slug e domínio do condomínio atual sem afetar outros tenants.
            </p>
          </div>
        </header>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Carregando dados do condomínio...</div>
          ) : (
            <>
              <div className="mb-6 grid gap-4 md:grid-cols-3">
                <article className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">Tenant ID</p>
                  <p className="mt-2 break-all text-sm font-bold text-slate-700">{condominio?.id}</p>
                </article>
                <article className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">Status</p>
                  <p className="mt-2 text-sm font-bold text-emerald-700">{condominio?.ativo ? 'Ativo' : 'Inativo'}</p>
                </article>
                <article className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">Atualizado em</p>
                  <p className="mt-2 text-sm font-bold text-slate-700">
                    {condominio?.updatedAt ? new Date(condominio.updatedAt).toLocaleString('pt-BR') : '-'}
                  </p>
                </article>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">Nome do condomínio</label>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-3.5 text-slate-300" size={18} />
                    <input
                      required
                      maxLength={FIELD_LIMITS.condominioNome}
                      value={formData.nome}
                      onChange={(event) =>
                        updateField(
                          'nome',
                          event.target.value,
                          sanitizeName,
                          FIELD_LIMITS.condominioNome,
                          ALLOWED_MESSAGES.nome,
                        )
                      }
                      className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="Ex: Condomínio Terra do Sol"
                    />
                  </div>
                  {fieldErrors.nome && <p className="mt-1 text-xs text-red-600">{fieldErrors.nome}</p>}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-bold text-slate-700">Slug</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.slug}
                      value={formData.slug}
                      onChange={(event) =>
                        updateField('slug', event.target.value, sanitizeSlug, FIELD_LIMITS.slug, ALLOWED_MESSAGES.slug)
                      }
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      placeholder="terra-do-sol"
                    />
                    {fieldErrors.slug && <p className="mt-1 text-xs text-red-600">{fieldErrors.slug}</p>}
                    <p className="mt-1 text-[11px] text-slate-500">
                      Usado para resolução automática em subdomínios como `slug.techuser.com.br`.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-bold text-slate-700">Domínio customizado</label>
                    <div className="relative">
                      <Globe className="absolute left-4 top-3.5 text-slate-300" size={18} />
                      <input
                        type="text"
                        inputMode="url"
                        maxLength={FIELD_LIMITS.dominio}
                        value={formData.dominio}
                        onChange={(event) =>
                          updateField(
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
                    {fieldErrors.dominio && <p className="mt-1 text-xs text-red-600">{fieldErrors.dominio}</p>}
                    <p className="mt-1 text-[11px] text-slate-500">
                      Opcional. Se preenchido, o app prioriza esse domínio para identificar o condomínio.
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-70"
                >
                  <Save size={16} />
                  {saving ? 'Salvando...' : 'Salvar configurações'}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
