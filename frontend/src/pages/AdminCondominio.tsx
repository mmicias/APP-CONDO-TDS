import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Building2, Globe, Pencil, Plus, Save, Shapes, X } from 'lucide-react';
import api from '../services/api';
import {
  AREA_COMUM_TYPE_LABELS,
  AreaComumLazerRecord,
  LazerService,
  TipoAreaComumLazer,
} from '../services/lazer';
import { useBackOrFallback } from '../utils/navigation';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeDomain,
  sanitizeLocation,
  sanitizeName,
  sanitizeSlug,
  sanitizeText,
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

type AreaFormState = {
  nome: string;
  tipo: TipoAreaComumLazer;
  descricao: string;
  localizacao: string;
  horarioFuncionamento: string;
  capacidadeMaxima: string;
  orientacoesUso: string;
  permiteReserva: boolean;
};

const emptyAreaForm: AreaFormState = {
  nome: '',
  tipo: 'OUTRA',
  descricao: '',
  localizacao: '',
  horarioFuncionamento: '',
  capacidadeMaxima: '',
  orientacoesUso: '',
  permiteReserva: false,
};

const AREA_TYPE_OPTIONS: Array<{ value: TipoAreaComumLazer; label: string }> = [
  { value: 'RESERVAVEL', label: AREA_COMUM_TYPE_LABELS.RESERVAVEL },
  { value: 'PISCINA', label: AREA_COMUM_TYPE_LABELS.PISCINA },
  { value: 'SERVICO', label: AREA_COMUM_TYPE_LABELS.SERVICO },
  { value: 'OUTRA', label: AREA_COMUM_TYPE_LABELS.OUTRA },
];

const AREA_PRESETS_TERRA_DO_SOL: Array<{
  label: string;
  description: string;
  data: AreaFormState;
}> = [
  {
    label: 'Salão de festas',
    description: 'Modelo reservável para eventos e confraternizações.',
    data: {
      nome: 'Salão de festas',
      tipo: 'RESERVAVEL',
      descricao: 'Espaço para eventos familiares e confraternizações dos moradores.',
      localizacao: 'Área social do condomínio',
      horarioFuncionamento: '09h às 22h',
      capacidadeMaxima: '40',
      orientacoesUso:
        'Uso mediante reserva confirmada. Limite de uma unidade por data, responsabilidade pela organização do evento e entrega do espaço conforme o regimento interno.',
      permiteReserva: true,
    },
  },
  {
    label: 'Churrasqueira',
    description: 'Modelo reservável para encontros de pequeno e médio porte.',
    data: {
      nome: 'Churrasqueira',
      tipo: 'RESERVAVEL',
      descricao: 'Espaço gourmet para encontros entre moradores e convidados.',
      localizacao: 'Área de lazer do condomínio',
      horarioFuncionamento: '10h às 22h',
      capacidadeMaxima: '20',
      orientacoesUso:
        'Uso mediante reserva confirmada, respeito ao horário de encerramento e responsabilidade pela limpeza da área após o uso.',
      permiteReserva: true,
    },
  },
  {
    label: 'Piscina',
    description: 'Modelo informativo com capacidade e orientações de uso.',
    data: {
      nome: 'Piscina',
      tipo: 'PISCINA',
      descricao: 'Área de lazer aquática com controle de status e capacidade.',
      localizacao: 'Área de lazer central',
      horarioFuncionamento: '08h às 18h',
      capacidadeMaxima: '25',
      orientacoesUso:
        'Uso sujeito ao status atualizado no sistema. Crianças devem estar acompanhadas por um responsável. Em limpeza ou manutenção, a piscina permanece interditada até nova liberação.',
      permiteReserva: false,
    },
  },
];

export const AdminCondominio = () => {
  const goBack = useBackOrFallback('/admin/dashboard', { preferFallback: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingArea, setSavingArea] = useState(false);
  const [togglingAreaId, setTogglingAreaId] = useState<string | null>(null);
  const [condominio, setCondominio] = useState<CondominioAtual | null>(null);
  const [areasComuns, setAreasComuns] = useState<AreaComumLazerRecord[]>([]);
  const [editingAreaId, setEditingAreaId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormState>({ nome: '', slug: '', dominio: '' });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [areaFormData, setAreaFormData] = useState<AreaFormState>(emptyAreaForm);
  const [areaFieldErrors, setAreaFieldErrors] = useState<Partial<Record<keyof AreaFormState, string>>>({});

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

  const updateAreaField = (
    field: keyof AreaFormState,
    rawValue: string,
    sanitizer: (value: string) => string,
    maxLength: number,
    allowedMessage: string,
  ) => {
    const nextValue = normalizeForInput(rawValue, sanitizer, maxLength);
    setAreaFormData((current) => ({ ...current, [field]: nextValue }));
    setAreaFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, allowedMessage, maxLength),
    }));
  };

  const updateAreaCapacity = (rawValue: string) => {
    const nextValue = rawValue.replace(/\D/g, '').slice(0, 4);
    setAreaFormData((current) => ({ ...current, capacidadeMaxima: nextValue }));
    setAreaFieldErrors((current) => ({
      ...current,
      capacidadeMaxima: rawValue !== nextValue ? 'Use apenas números para a capacidade máxima.' : '',
    }));
  };

  const updateAreaType = (nextType: TipoAreaComumLazer) => {
    setAreaFormData((current) => ({
      ...current,
      tipo: nextType,
      permiteReserva: nextType === 'PISCINA' ? false : current.permiteReserva,
    }));
  };

  const applyAreaPreset = (preset: AreaFormState) => {
    setEditingAreaId(null);
    setAreaFormData({
      ...preset,
      permiteReserva: preset.tipo === 'PISCINA' ? false : preset.permiteReserva,
    });
    setAreaFieldErrors({});
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [condominioResponse, areasResponse] = await Promise.all([
        api.get('/condominios/current'),
        LazerService.listarAreasComuns({ includeInactive: true }),
      ]);
      const current = condominioResponse.data as CondominioAtual;
      setCondominio(current);
      setAreasComuns(areasResponse.data);
      setFormData({
        nome: current.nome || '',
        slug: current.slug || '',
        dominio: current.dominio || '',
      });
      setFieldErrors({});
    } catch (error) {
      console.error('Erro ao carregar configurações do condomínio:', error);
      alert('Não foi possível carregar as configurações do condomínio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const resetAreaForm = () => {
    setEditingAreaId(null);
    setAreaFormData(emptyAreaForm);
    setAreaFieldErrors({});
  };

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

  const handleAreaSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (Object.values(areaFieldErrors).some(Boolean)) {
      alert('Revise os campos da área comum antes de continuar.');
      return;
    }

    if (!areaFormData.nome.trim()) {
      alert('Informe o nome da área comum.');
      return;
    }

    try {
      setSavingArea(true);
      const payload = {
        nome: areaFormData.nome.trim(),
        tipo: areaFormData.tipo,
        descricao: areaFormData.descricao.trim() || undefined,
        localizacao: areaFormData.localizacao.trim() || undefined,
        horarioFuncionamento: areaFormData.horarioFuncionamento.trim() || undefined,
        orientacoesUso: areaFormData.orientacoesUso.trim() || undefined,
        capacidadeMaxima: areaFormData.capacidadeMaxima ? Number(areaFormData.capacidadeMaxima) : undefined,
        permiteReserva: areaFormData.tipo === 'PISCINA' ? false : areaFormData.permiteReserva,
      };

      if (editingAreaId) {
        await LazerService.atualizarAreaComum(editingAreaId, payload);
        alert('Área comum atualizada com sucesso.');
      } else {
        await LazerService.criarAreaComum(payload);
        alert('Área comum criada com sucesso.');
      }

      resetAreaForm();
      const areasResponse = await LazerService.listarAreasComuns({ includeInactive: true });
      setAreasComuns(areasResponse.data);
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível salvar a área comum.');
    } finally {
      setSavingArea(false);
    }
  };

  const handleEditArea = (area: AreaComumLazerRecord) => {
    setEditingAreaId(area.id);
    setAreaFormData({
      nome: area.nome || '',
      tipo: area.tipo,
      descricao: area.descricao || '',
      localizacao: area.localizacao || '',
      horarioFuncionamento: area.horarioFuncionamento || '',
      capacidadeMaxima: area.capacidadeMaxima ? String(area.capacidadeMaxima) : '',
      orientacoesUso: area.orientacoesUso || '',
      permiteReserva: area.permiteReserva,
    });
    setAreaFieldErrors({});
  };

  const handleToggleAreaStatus = async (area: AreaComumLazerRecord) => {
    try {
      setTogglingAreaId(area.id);
      await LazerService.atualizarAreaComum(area.id, { ativo: !area.ativo });
      const areasResponse = await LazerService.listarAreasComuns({ includeInactive: true });
      setAreasComuns(areasResponse.data);
      alert(area.ativo ? 'Área comum desativada.' : 'Área comum reativada.');
      if (editingAreaId === area.id && area.ativo) {
        resetAreaForm();
      }
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Não foi possível alterar o status da área comum.');
    } finally {
      setTogglingAreaId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-5xl space-y-6">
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
              Edite os dados básicos do condomínio e gerencie as áreas comuns, seus tipos e as informações exibidas para os moradores.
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

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-slate-400">
                <Shapes size={14} /> Áreas comuns do condomínio
              </p>
              <h2 className="mt-2 text-xl font-black text-slate-800">Cadastro do módulo morador</h2>
              <p className="mt-1 text-sm text-slate-500">
                Cadastre áreas com tipo, localização, horário, capacidade e regras de uso. `Salão de festas`, `Churrasqueira` e `Piscina` já têm modelos sugeridos para o Terra do Sol, mas tudo pode ser ajustado pelo síndico.
              </p>
            </div>
            <button
              type="button"
              onClick={resetAreaForm}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
            >
              <Plus size={16} /> Nova área comum
            </button>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Carregando áreas comuns...</div>
          ) : (
            <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
              <div className="space-y-3">
                {areasComuns.map((area) => (
                  <article key={area.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black text-slate-800">{area.nome}</h3>
                          <span className="rounded-full bg-cyan-100 px-3 py-1 text-[10px] font-black uppercase text-cyan-700">
                            {area.tipoLabel}
                          </span>
                          <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${area.ativo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                            {area.ativo ? 'Ativa' : 'Inativa'}
                          </span>
                          <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${area.permiteReserva ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {area.permiteReserva ? 'Com reserva' : 'Informativa'}
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-bold uppercase tracking-wide text-slate-400">Slug interno: {area.slug}</p>
                        <p className="mt-2 text-sm text-slate-600">{area.descricao || 'Sem descrição complementar.'}</p>
                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                          {area.localizacao && <span>Localização: {area.localizacao}</span>}
                          {area.horarioFuncionamento && <span>Horário: {area.horarioFuncionamento}</span>}
                          {area.capacidadeMaxima ? <span>Capacidade: {area.capacidadeMaxima} pessoas</span> : null}
                        </div>
                        {area.orientacoesUso && (
                          <p className="mt-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-600">
                            {area.orientacoesUso}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-slate-400">
                          Atualizada em {new Date(area.updatedAt).toLocaleString('pt-BR')}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditArea(area)}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil size={14} /> Editar
                        </button>
                        <button
                          type="button"
                          disabled={togglingAreaId === area.id}
                          onClick={() => void handleToggleAreaStatus(area)}
                          className={`rounded-xl px-3 py-2 text-xs font-bold text-white ${area.ativo ? 'bg-slate-700 hover:bg-slate-800' : 'bg-emerald-600 hover:bg-emerald-700'} disabled:opacity-60`}
                        >
                          {togglingAreaId === area.id ? 'Salvando...' : area.ativo ? 'Desativar' : 'Reativar'}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
                {areasComuns.length === 0 && (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">
                    Nenhuma área comum cadastrada ainda.
                  </div>
                )}
              </div>

              <form onSubmit={handleAreaSubmit} className="h-fit space-y-4 rounded-3xl border border-slate-100 bg-slate-50 p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                      {editingAreaId ? 'Editar área comum' : 'Nova área comum'}
                    </p>
                    <h3 className="mt-2 text-lg font-black text-slate-800">
                      {editingAreaId ? 'Atualize os dados da área' : 'Adicione uma nova opção ao módulo morador'}
                    </h3>
                  </div>
                  {editingAreaId && (
                    <button
                      type="button"
                      onClick={resetAreaForm}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-cyan-100 bg-white p-4">
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-700">
                    Modelos sugeridos para o Terra do Sol
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    Use um modelo pronto para acelerar a homologação e depois ajuste os detalhes conforme a operação do condomínio.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {AREA_PRESETS_TERRA_DO_SOL.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyAreaPreset(preset.data)}
                        className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-black text-cyan-800 transition hover:bg-cyan-100"
                        title={preset.description}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block text-sm font-semibold text-slate-700">
                  Nome da área comum
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.nome}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                    placeholder="Ex.: Academia"
                    value={areaFormData.nome}
                    onChange={(event) =>
                      updateAreaField('nome', event.target.value, sanitizeName, FIELD_LIMITS.nome, ALLOWED_MESSAGES.nome)
                    }
                  />
                  {areaFieldErrors.nome && <p className="mt-1 text-xs text-red-600">{areaFieldErrors.nome}</p>}
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Tipo da área
                  <select
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                    value={areaFormData.tipo}
                    onChange={(event) => updateAreaType(event.target.value as TipoAreaComumLazer)}
                  >
                    {AREA_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Descrição opcional
                  <textarea
                    maxLength={FIELD_LIMITS.descricaoCurta}
                    className="mt-1 min-h-28 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                    placeholder="Ex.: Espaço gourmet com acesso mediante reserva e limpeza após uso."
                    value={areaFormData.descricao}
                    onChange={(event) =>
                      updateAreaField(
                        'descricao',
                        event.target.value,
                        sanitizeText,
                        FIELD_LIMITS.descricaoCurta,
                        ALLOWED_MESSAGES.texto,
                      )
                    }
                  />
                  {areaFieldErrors.descricao && <p className="mt-1 text-xs text-red-600">{areaFieldErrors.descricao}</p>}
                </label>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    Localização
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.local}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                      placeholder="Ex.: Bloco social, térreo"
                      value={areaFormData.localizacao}
                      onChange={(event) =>
                        updateAreaField(
                          'localizacao',
                          event.target.value,
                          sanitizeLocation,
                          FIELD_LIMITS.local,
                          ALLOWED_MESSAGES.texto,
                        )
                      }
                    />
                    {areaFieldErrors.localizacao && <p className="mt-1 text-xs text-red-600">{areaFieldErrors.localizacao}</p>}
                  </label>

                  <label className="block text-sm font-semibold text-slate-700">
                    Horário de funcionamento
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.local}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                      placeholder="Ex.: 08h às 22h"
                      value={areaFormData.horarioFuncionamento}
                      onChange={(event) =>
                        updateAreaField(
                          'horarioFuncionamento',
                          event.target.value,
                          sanitizeText,
                          FIELD_LIMITS.local,
                          ALLOWED_MESSAGES.texto,
                        )
                      }
                    />
                    {areaFieldErrors.horarioFuncionamento && (
                      <p className="mt-1 text-xs text-red-600">{areaFieldErrors.horarioFuncionamento}</p>
                    )}
                  </label>
                </div>

                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                  <label className="block text-sm font-semibold text-slate-700">
                    Orientações de uso
                    <textarea
                      maxLength={FIELD_LIMITS.descricaoMedia}
                      className="mt-1 min-h-28 w-full rounded-xl border border-slate-200 bg-white px-3 py-3"
                      placeholder="Ex.: Uso sujeito ao regimento, limite por unidade e responsabilidade pela conservação."
                      value={areaFormData.orientacoesUso}
                      onChange={(event) =>
                        updateAreaField(
                          'orientacoesUso',
                          event.target.value,
                          sanitizeText,
                          FIELD_LIMITS.descricaoMedia,
                          ALLOWED_MESSAGES.texto,
                        )
                      }
                    />
                    {areaFieldErrors.orientacoesUso && <p className="mt-1 text-xs text-red-600">{areaFieldErrors.orientacoesUso}</p>}
                  </label>

                  <label className="block text-sm font-semibold text-slate-700">
                    Capacidade máxima
                    <input
                      type="text"
                      inputMode="numeric"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 md:min-w-[140px]"
                      placeholder="Ex.: 40"
                      value={areaFormData.capacidadeMaxima}
                      onChange={(event) => updateAreaCapacity(event.target.value)}
                    />
                    {areaFieldErrors.capacidadeMaxima && <p className="mt-1 text-xs text-red-600">{areaFieldErrors.capacidadeMaxima}</p>}
                  </label>
                </div>

                <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-slate-300"
                    checked={areaFormData.tipo === 'PISCINA' ? false : areaFormData.permiteReserva}
                    disabled={areaFormData.tipo === 'PISCINA'}
                    onChange={(event) =>
                      setAreaFormData((current) => ({ ...current, permiteReserva: event.target.checked }))
                    }
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-800">Permitir reserva pelo morador</p>
                    <p className="text-xs text-slate-500">
                      {areaFormData.tipo === 'PISCINA'
                        ? 'Áreas do tipo piscina ficam apenas com status e orientações de uso.'
                        : 'Ative apenas quando essa área realmente puder entrar na agenda do morador. Fora isso, ela fica como área informativa.'}
                    </p>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={savingArea}
                  className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-70"
                >
                  <Save size={16} />
                  {savingArea ? 'Salvando...' : editingAreaId ? 'Salvar área comum' : 'Criar área comum'}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
