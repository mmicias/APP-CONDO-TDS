import React, { useEffect, useState } from 'react';
import { ArrowLeft, CalendarClock, CheckCircle2, Wrench } from 'lucide-react';
import { TIPO_SERVICO_AGENDADO_OPTIONS } from '../constants/condominio';
import { useAuth } from '../context/AuthContext';
import { useCondominioLocais } from '../hooks/useCondominioLocais';
import {
  ServicoAgendado,
  ServicosAgendadosService,
  StatusServicoAgendado,
} from '../services/servicosAgendados';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';

const createInitialForm = () => ({
  tipo: 'MANUTENCAO' as const,
  agendadoPara: '',
  fornecedorNome: '',
  descricao: '',
  areas: [] as string[],
});

export const ServicosAgendados = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: isAdminLikeRole(user?.role) });
  const { loadingLocations, locationOptions } = useCondominioLocais();
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusServicoAgendado | ''>('');
  const [servicos, setServicos] = useState<ServicoAgendado[]>([]);
  const [closingNotes, setClosingNotes] = useState<Record<string, string>>({});

  const loadServicos = async (nextStatus = statusFilter) => {
    try {
      setLoading(true);
      const res = await ServicosAgendadosService.listar({
        page: 1,
        limit: 50,
        sortBy: 'agendadoPara',
        sortOrder: 'asc',
        status: nextStatus || undefined,
      });
      setServicos(res.data.items);
    } catch (error) {
      console.error(error);
      alert('Erro ao carregar serviços agendados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadServicos();
  }, []);

  const toggleArea = (area: string) => {
    setForm((prev) => ({
      ...prev,
      areas: prev.areas.includes(area)
        ? prev.areas.filter((item) => item !== area)
        : [...prev.areas, area],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.agendadoPara) {
      alert('Informe a data e hora agendada.');
      return;
    }
    if (!form.areas.length) {
      alert('Selecione ao menos uma área do condomínio.');
      return;
    }

    try {
      setSaving(true);
      await ServicosAgendadosService.criar({
        tipo: form.tipo,
        agendadoPara: form.agendadoPara,
        areas: form.areas,
        fornecedorNome: form.fornecedorNome.trim() || undefined,
        descricao: form.descricao.trim() || undefined,
      });
      setForm(createInitialForm());
      await loadServicos();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Não foi possível criar o serviço agendado.');
    } finally {
      setSaving(false);
    }
  };

  const handleFechar = async (servicoId: string) => {
    try {
      setActionLoadingId(servicoId);
      await ServicosAgendadosService.fechar(servicoId, {
        observacaoFechamento: closingNotes[servicoId]?.trim() || undefined,
      });
      await loadServicos();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Não foi possível fechar o serviço.');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
              <CalendarClock size={22} className="text-blue-600" />
              Serviços Agendados
            </h1>
            <p className="text-sm text-slate-500">Planejamento e controle de manutenção, limpeza e abastecimento</p>
          </div>
        </header>

        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4"
        >
          <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Novo registro</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={form.tipo}
              onChange={(e) => setForm((prev) => ({ ...prev, tipo: e.target.value as any }))}
            >
              {TIPO_SERVICO_AGENDADO_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <input
              required
              type="datetime-local"
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={form.agendadoPara}
              onChange={(e) => setForm((prev) => ({ ...prev, agendadoPara: e.target.value }))}
            />
            <input
              placeholder="Fornecedor/empresa (opcional)"
              className="p-3 rounded-xl border border-slate-200 bg-slate-50"
              value={form.fornecedorNome}
              onChange={(e) => setForm((prev) => ({ ...prev, fornecedorNome: e.target.value }))}
            />
          </div>

          <textarea
            placeholder="Descrição do serviço (opcional)"
            className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 min-h-24"
            value={form.descricao}
            onChange={(e) => setForm((prev) => ({ ...prev, descricao: e.target.value }))}
          />

          <div>
            <p className="text-xs font-black uppercase text-slate-500 mb-2">Áreas do condomínio</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {locationOptions.map((area) => {
                const selected = form.areas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleArea(area)}
                    className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                      selected
                        ? 'bg-blue-50 border-blue-300 text-blue-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
            {!loadingLocations && locationOptions.length === 0 && (
              <p className="mt-2 text-xs text-slate-400">Nenhum local operacional foi encontrado para este condomínio.</p>
            )}
          </div>

          <button
            disabled={saving}
            className="bg-blue-600 text-white px-5 py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'Registrar serviço agendado'}
          </button>
        </form>

        <section className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center gap-3 md:justify-between mb-4">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Registros</h2>
            <select
              className="p-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              value={statusFilter}
              onChange={async (e) => {
                const next = (e.target.value || '') as StatusServicoAgendado | '';
                setStatusFilter(next);
                await loadServicos(next);
              }}
            >
              <option value="">Todos os status</option>
              <option value="AGENDADO">Agendado</option>
              <option value="FECHADO">Fechado</option>
            </select>
          </div>

          {loading ? (
            <div className="text-center py-10 text-slate-400">Carregando registros...</div>
          ) : servicos.length === 0 ? (
            <div className="text-center py-10 text-slate-400">Nenhum serviço agendado encontrado.</div>
          ) : (
            <div className="space-y-3">
              {servicos.map((servico) => (
                <article key={servico.id} className="border border-slate-100 rounded-2xl p-4 bg-slate-50">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                    <div>
                      <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                        <Wrench size={16} className="text-blue-600" />
                        {servico.tipoLabel}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Agendado para: {new Date(servico.agendadoPara).toLocaleString('pt-BR')}
                      </p>
                      {servico.fornecedorNome && (
                        <p className="text-xs text-slate-500">Fornecedor: {servico.fornecedorNome}</p>
                      )}
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                        servico.status === 'AGENDADO' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {servico.status}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 mt-3">{servico.descricao || 'Sem descrição adicional.'}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    Áreas: <span className="font-semibold text-slate-700">{servico.areas.join(', ')}</span>
                  </p>

                  {servico.comunicado && (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[11px] font-black uppercase text-slate-400">Aviso no Mural</p>
                      <p className="text-xs text-slate-700 mt-1">
                        Status: <strong>{servico.comunicado.status}</strong>
                      </p>
                      {servico.comunicado.removeAfterAt && (
                        <p className="text-xs text-slate-500">
                          Remoção automática prevista: {new Date(servico.comunicado.removeAfterAt).toLocaleString('pt-BR')}
                        </p>
                      )}
                    </div>
                  )}

                  {servico.status === 'AGENDADO' && (
                    <div className="mt-3 flex flex-col md:flex-row gap-2">
                      <input
                        placeholder="Observação de fechamento (opcional)"
                        className="flex-1 p-2 rounded-lg border border-slate-200 bg-white text-sm"
                        value={closingNotes[servico.id] || ''}
                        onChange={(e) =>
                          setClosingNotes((prev) => ({
                            ...prev,
                            [servico.id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        onClick={() => handleFechar(servico.id)}
                        disabled={actionLoadingId === servico.id}
                        className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-lg bg-green-600 text-white text-xs font-black uppercase hover:bg-green-700 disabled:opacity-60"
                      >
                        <CheckCircle2 size={14} />
                        {actionLoadingId === servico.id ? 'Fechando...' : 'Fechar serviço'}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
