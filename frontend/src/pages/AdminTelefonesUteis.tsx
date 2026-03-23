import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Edit2, ExternalLink, Link as LinkIcon, Phone, Plus, Save, Trash2, X } from 'lucide-react';
import {
  CreateTelefoneUtilInput,
  TelefoneUtil,
  TelefonesUteisService,
  UpdateTelefoneUtilInput,
} from '../services/telefonesUteis';
import { useBackOrFallback } from '../utils/navigation';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeText,
} from '../utils/formRules';

type FormState = {
  categoria: string;
  nome: string;
  profissao: string;
  contato: string;
};

type CategoryConfig = {
  value: FormState['categoria'];
  label: string;
  description: string;
  contactLabel: string;
  placeholder: string;
};

const CATEGORY_OPTIONS: CategoryConfig[] = [
  {
    value: 'CONTATO_WHATSAPP',
    label: 'Canal WhatsApp',
    description: 'Exibe atalhos de contato para moradores no dashboard.',
    contactLabel: 'Número ou link do WhatsApp',
    placeholder: '5511999999999 ou https://chat.whatsapp.com/...',
  },
  {
    value: 'DISQUE_DENUNCIA',
    label: 'Disque denúncia',
    description: 'Lista telefones úteis para denúncias e utilidade pública.',
    contactLabel: 'Telefone',
    placeholder: '181',
  },
  {
    value: 'EMERGENCIA',
    label: 'Emergência',
    description: 'Exibe contatos críticos como PM, Bombeiros e SAMU.',
    contactLabel: 'Telefone',
    placeholder: '190',
  },
  {
    value: 'LINK_UTIL',
    label: 'Link útil',
    description: 'Publica links externos úteis para moradores.',
    contactLabel: 'URL',
    placeholder: 'https://servico.exemplo.com.br/',
  },
  {
    value: 'BOLETO',
    label: '2ª via boleto',
    description: 'Define o link principal de cobrança exibido no portal do morador.',
    contactLabel: 'URL',
    placeholder: 'https://cliente.exemplo.com.br/',
  },
];

const CATEGORY_ALIASES: Record<string, FormState['categoria']> = {
  WHATSAPP: 'CONTATO_WHATSAPP',
  CANAL_WHATSAPP: 'CONTATO_WHATSAPP',
  CONTATO_WHATSAPP: 'CONTATO_WHATSAPP',
  DISQUE_DENUNCIA: 'DISQUE_DENUNCIA',
  DISK_DENUNCIA: 'DISQUE_DENUNCIA',
  DENUNCIA: 'DISQUE_DENUNCIA',
  UTILIDADE_PUBLICA: 'DISQUE_DENUNCIA',
  EMERGENCIA: 'EMERGENCIA',
  EMERGENCIAS: 'EMERGENCIA',
  LINK_UTIL: 'LINK_UTIL',
  LINKS_UTEIS: 'LINK_UTIL',
  LINK_UTIL_PUBLICO: 'LINK_UTIL',
  LINK: 'LINK_UTIL',
  BOLETO: 'BOLETO',
  SEGUNDA_VIA_BOLETO: 'BOLETO',
  '2_VIA_BOLETO': 'BOLETO',
};

const buildEmptyForm = (): FormState => ({
  categoria: CATEGORY_OPTIONS[0].value,
  nome: '',
  profissao: '',
  contato: '',
});

const isUrlCategory = (categoria: string) => categoria === 'LINK_UTIL' || categoria === 'BOLETO';

const isHttpUrl = (value: string) => /^https?:\/\//i.test(value.trim());

const normalizeCategory = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_');

const getCanonicalCategory = (value: string): FormState['categoria'] =>
  CATEGORY_ALIASES[normalizeCategory(value)] || CATEGORY_OPTIONS[0].value;

const getCategoryConfig = (categoria: string) =>
  CATEGORY_OPTIONS.find((item) => item.value === getCanonicalCategory(categoria)) || CATEGORY_OPTIONS[0];

export const AdminTelefonesUteis = () => {
  const goBack = useBackOrFallback('/admin/dashboard', { preferFallback: true });
  const [items, setItems] = useState<TelefoneUtil[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormState>(buildEmptyForm);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const selectedCategory = getCategoryConfig(formData.categoria);

  const loadItems = async () => {
    try {
      setLoading(true);
      const response = await TelefonesUteisService.listar();
      const nextItems = Array.isArray(response.data) ? (response.data as TelefoneUtil[]) : [];
      setItems(nextItems);
    } catch (error) {
      console.error('Erro ao carregar contatos e links do condomínio:', error);
      alert('Não foi possível carregar os contatos e links do condomínio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFormData(buildEmptyForm());
    setFieldErrors({});
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (item: TelefoneUtil) => {
    setEditingId(item.id);
    setFormData({
      categoria: getCanonicalCategory(item.categoria),
      nome: item.nome,
      profissao: item.profissao,
      contato: item.contato,
    });
    setFieldErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  const updateTextField = (field: 'nome' | 'profissao' | 'contato', rawValue: string, maxLength: number) => {
    const nextValue = normalizeForInput(rawValue, sanitizeText, maxLength);
    setFormData((current) => ({ ...current, [field]: nextValue }));
    setFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, ALLOWED_MESSAGES.texto, maxLength),
    }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (Object.values(fieldErrors).some(Boolean)) {
      alert('Revise os campos destacados antes de continuar.');
      return;
    }

    const payload: CreateTelefoneUtilInput | UpdateTelefoneUtilInput = {
      categoria: formData.categoria,
      nome: formData.nome.trim(),
      profissao: formData.profissao.trim(),
      contato: formData.contato.trim(),
    };

    if (!payload.nome || !payload.profissao || !payload.contato) {
      alert('Preencha nome, contexto e contato antes de salvar.');
      return;
    }

    if (isUrlCategory(payload.categoria) && !isHttpUrl(payload.contato)) {
      alert('Para links úteis e boleto, informe uma URL completa começando com http:// ou https://.');
      return;
    }

    try {
      setSaving(true);
      if (editingId) {
        await TelefonesUteisService.atualizar(editingId, payload);
      } else {
        await TelefonesUteisService.criar(payload as CreateTelefoneUtilInput);
      }
      await loadItems();
      closeModal();
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível salvar o item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Deseja remover este contato/link do condomínio?');
    if (!confirmed) return;

    try {
      await TelefonesUteisService.remover(id);
      await loadItems();
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível remover o item.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-800">Contatos e Links do Portal</h1>
              <p className="text-sm text-slate-500">
                Gerencie os dados públicos exibidos para moradores sem editar código ou variáveis de ambiente.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700"
          >
            <Plus size={18} />
            Novo item
          </button>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {CATEGORY_OPTIONS.map((category) => {
            const total = items.filter((item) => getCanonicalCategory(item.categoria) === category.value).length;
            return (
              <article key={category.value} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">{category.label}</p>
                <p className="mt-2 text-3xl font-black text-slate-800">{total}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">{category.description}</p>
              </article>
            );
          })}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-800">Itens configurados</h2>
              <p className="text-sm text-slate-500">
                Esses registros abastecem o dashboard do morador e prevalecem sobre o fallback do ambiente.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">
              {items.length} itens
            </span>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Carregando contatos e links...</div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
              <p className="text-sm font-bold text-slate-700">Nenhum item cadastrado neste condomínio.</p>
              <p className="mt-2 text-sm text-slate-500">
                Cadastre canais de WhatsApp, emergências, links úteis e cobrança para profissionalizar o portal.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const canonicalCategory = getCanonicalCategory(item.categoria);
                const category = getCategoryConfig(canonicalCategory);
                const isLink = isUrlCategory(canonicalCategory);

                return (
                  <article
                    key={item.id}
                    className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                          isLink ? 'bg-cyan-100 text-cyan-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {isLink ? <LinkIcon size={18} /> : <Phone size={18} />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-black text-slate-800">{item.nome}</h3>
                          <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                            {category.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-500">{item.profissao}</p>
                        <p className="mt-2 break-all text-sm text-slate-700">{item.contato}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end lg:self-auto">
                      {isLink && (
                        <a
                          href={item.contato}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:border-cyan-300 hover:text-cyan-700"
                        >
                          <ExternalLink size={16} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-red-200 bg-white text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[2rem] border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-800">{editingId ? 'Editar item' : 'Novo item do portal'}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedCategory.description}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 text-slate-500 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">Categoria</label>
                  <select
                    value={formData.categoria}
                    onChange={(event) => setFormData((current) => ({ ...current, categoria: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {CATEGORY_OPTIONS.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">Nome exibido</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.nome}
                    value={formData.nome}
                    onChange={(event) => updateTextField('nome', event.target.value, FIELD_LIMITS.nome)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder="Ex: Administração"
                  />
                  {fieldErrors.nome && <p className="mt-1 text-xs text-red-600">{fieldErrors.nome}</p>}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">Contexto / subtítulo</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.assunto}
                    value={formData.profissao}
                    onChange={(event) => updateTextField('profissao', event.target.value, FIELD_LIMITS.assunto)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder="Ex: Atendimento 24h"
                  />
                  {fieldErrors.profissao && <p className="mt-1 text-xs text-red-600">{fieldErrors.profissao}</p>}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">{selectedCategory.contactLabel}</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.descricaoCurta}
                    value={formData.contato}
                    onChange={(event) => updateTextField('contato', event.target.value, FIELD_LIMITS.descricaoCurta)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder={selectedCategory.placeholder}
                  />
                  {fieldErrors.contato && <p className="mt-1 text-xs text-red-600">{fieldErrors.contato}</p>}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
                O campo "Contexto / subtítulo" aparece abaixo do nome no portal do morador. Para categorias de link,
                informe sempre uma URL completa com `http://` ou `https://`.
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-70"
                >
                  <Save size={16} />
                  {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Cadastrar item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
