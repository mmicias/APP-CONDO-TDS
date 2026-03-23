import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Clock3, Droplets, PartyPopper, Sparkles } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  AREA_COMUM_TYPE_LABELS,
  AreaComumLazerRecord,
  LazerService,
  PiscinaStatusRecord,
  ReservaEspacoLazerRecord,
  StatusPiscina,
  areaAllowsReservation,
  isPoolArea,
} from '../services/lazer';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';

const POOL_OPTIONS: Array<{ value: StatusPiscina; label: string; activeClass: string }> = [
  { value: 'LIVRE', label: 'Livre', activeClass: 'bg-green-600 text-white border-green-600' },
  { value: 'LIMPEZA', label: 'Limpeza', activeClass: 'bg-red-600 text-white border-red-600' },
  { value: 'MANUTENCAO', label: 'Manutenção', activeClass: 'bg-red-600 text-white border-red-600' },
];

const POOL_USAGE_RECOMMENDATIONS = {
  adulto: [
    'Respeite a capacidade do espaco e siga a orientacao do status atual antes de entrar.',
    'Evite recipientes de vidro, alimentos na borda e brincadeiras que coloquem outros moradores em risco.',
    'Em manutencao ou limpeza, nao utilize a piscina ate a liberacao oficial do condominio.',
  ],
  infantil: [
    'A piscina infantil deve ser usada sempre com acompanhamento de um adulto responsavel.',
    'Boias e brinquedos devem ser usados sem bloquear a circulacao de outras criancas.',
    'Ao notar agua turva, sujeira ou qualquer risco, informe a administracao antes de liberar o uso.',
  ],
};

function formatMonthValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthDays(value: string) {
  const [yearRaw, monthRaw] = value.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const first = new Date(year, month - 1, 1);
  const last = new Date(year, month, 0);
  const days: Array<{ date: Date; key: string }> = [];

  for (let day = 1; day <= last.getDate(); day += 1) {
    const current = new Date(year, month - 1, day);
    days.push({ date: current, key: current.toISOString().slice(0, 10) });
  }

  return { year, month, firstDayIndex: first.getDay(), days };
}

function overlapsDay(reserva: ReservaEspacoLazerRecord, dayKey: string) {
  const start = new Date(`${dayKey}T00:00:00`);
  const end = new Date(`${dayKey}T23:59:59.999`);
  const reservaStart = new Date(reserva.inicioAt);
  const reservaEnd = new Date(reserva.fimAt);
  return reserva.status === 'AGENDADA' && reservaStart <= end && reservaEnd >= start;
}

function formatDateTimeLocal(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function formatWeekdayLabel(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(date).replace('.', '');
}

export const LazerCondominio = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: isAdminLikeRole(user?.role) });
  const isAdminScope = isAdminLikeRole(user?.role);
  const isZelador = user?.role === 'ZELADOR';
  const isOperationalScope = isAdminScope || isZelador;
  const [areasComuns, setAreasComuns] = useState<AreaComumLazerRecord[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState(() => searchParams.get('area') || '');
  const [selectedMonth, setSelectedMonth] = useState(() => formatMonthValue(new Date()));
  const [selectedDate, setSelectedDate] = useState('');
  const [poolStatus, setPoolStatus] = useState<PiscinaStatusRecord | null>(null);
  const [reservas, setReservas] = useState<ReservaEspacoLazerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPool, setSavingPool] = useState(false);
  const [savingReservation, setSavingReservation] = useState(false);
  const [cancelingReservationId, setCancelingReservationId] = useState<string | null>(null);
  const [poolNote, setPoolNote] = useState('');
  const [form, setForm] = useState({
    titulo: '',
    observacao: '',
    startTime: '12:00',
    endTime: '18:00',
  });

  const monthData = useMemo(() => getMonthDays(selectedMonth), [selectedMonth]);
  const reservableAreas = useMemo(
    () => areasComuns.filter((area) => areaAllowsReservation(area)),
    [areasComuns],
  );
  const poolAreas = useMemo(
    () => areasComuns.filter((area) => isPoolArea(area)),
    [areasComuns],
  );
  const primaryPoolArea = poolAreas[0] || null;
  const selectedArea = useMemo(
    () => areasComuns.find((item) => item.id === selectedAreaId) || null,
    [areasComuns, selectedAreaId],
  );
  const selectedAreaIsReservable = selectedArea ? areaAllowsReservation(selectedArea) : false;

  const updateSelectedAreaId = (nextAreaId: string) => {
    setSelectedAreaId(nextAreaId);

    const nextParams = new URLSearchParams(searchParams);
    if (nextAreaId) {
      nextParams.set('area', nextAreaId);
    } else {
      nextParams.delete('area');
    }

    setSearchParams(nextParams, { replace: true });
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [statusRes, areasRes] = await Promise.all([
        LazerService.obterStatusPiscina(),
        LazerService.listarAreasComuns(),
      ]);
      const nextAreas = areasRes.data;
      setAreasComuns(nextAreas);
      setPoolStatus(statusRes.data);
      setPoolNote(statusRes.data.observacao || '');

      const nextReservableAreas = nextAreas.filter((area) => areaAllowsReservation(area));
      const requestedAreaId = searchParams.get('area') || '';
      let nextSelectedAreaId = requestedAreaId || selectedAreaId;
      if (!nextAreas.some((item) => item.id === nextSelectedAreaId)) {
        nextSelectedAreaId = nextReservableAreas[0]?.id || nextAreas[0]?.id || '';
      }
      if (nextSelectedAreaId !== selectedAreaId) {
        updateSelectedAreaId(nextSelectedAreaId);
      }

      const nextSelectedArea = nextAreas.find((item) => item.id === nextSelectedAreaId) || null;
      if (!nextSelectedAreaId || !nextSelectedArea || !areaAllowsReservation(nextSelectedArea)) {
        setReservas([]);
        return;
      }

      const reservasRes = await LazerService.listarReservas({
        areaComumId: nextSelectedAreaId,
        year: monthData.year,
        month: monthData.month,
      });
      setReservas(reservasRes.data);
    } catch (error) {
      console.error(error);
      alert('Erro ao carregar o módulo de lazer.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [selectedAreaId, selectedMonth, searchParams]);

  useEffect(() => {
    const requestedAreaId = searchParams.get('area') || '';
    if (!requestedAreaId || requestedAreaId === selectedAreaId) return;
    setSelectedAreaId(requestedAreaId);
  }, [searchParams, selectedAreaId]);

  const reservationsByDay = useMemo(() => {
    const map = new Map<string, ReservaEspacoLazerRecord[]>();
    reservas.forEach((reserva) => {
      monthData.days.forEach((day) => {
        if (overlapsDay(reserva, day.key)) {
          const items = map.get(day.key) || [];
          items.push(reserva);
          map.set(day.key, items);
        }
      });
    });
    return map;
  }, [reservas, monthData.days]);

  const reservationsForSelectedDay = selectedDate ? reservationsByDay.get(selectedDate) || [] : [];

  const handlePoolStatusChange = async (status: StatusPiscina) => {
    try {
      setSavingPool(true);
      const response = await LazerService.atualizarStatusPiscina(status, poolNote.trim() || undefined);
      setPoolStatus(response.data);
      setPoolNote(response.data.observacao || '');
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Não foi possível atualizar o status da piscina.');
    } finally {
      setSavingPool(false);
    }
  };

  const handleCreateReservation = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!selectedAreaId || !selectedArea || !selectedAreaIsReservable) {
      alert('Selecione uma área comum disponível.');
      return;
    }

    if (!selectedDate) {
      alert('Selecione um dia no calendário.');
      return;
    }

    const inicioAt = new Date(`${selectedDate}T${form.startTime}:00`);
    const fimAt = new Date(`${selectedDate}T${form.endTime}:00`);

    try {
      setSavingReservation(true);
      await LazerService.criarReserva({
        areaComumId: selectedAreaId,
        titulo: form.titulo.trim() || undefined,
        observacao: form.observacao.trim() || undefined,
        inicioAt: inicioAt.toISOString(),
        fimAt: fimAt.toISOString(),
      });
      setForm({ titulo: '', observacao: '', startTime: '12:00', endTime: '18:00' });
      await loadData();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Não foi possível concluir o agendamento.');
    } finally {
      setSavingReservation(false);
    }
  };

  const handleCancelReservation = async (id: string) => {
    try {
      setCancelingReservationId(id);
      await LazerService.cancelarReserva(id);
      await loadData();
    } catch (error: any) {
      console.error(error);
      alert(error?.response?.data?.message || 'Não foi possível cancelar o agendamento.');
    } finally {
      setCancelingReservationId(null);
    }
  };

  const poolStatusClass = poolStatus?.status === 'LIVRE'
    ? 'border-green-200 bg-green-50 text-green-800'
    : 'border-red-200 bg-red-50 text-red-800';

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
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
              <PartyPopper size={22} className="text-emerald-600" />
              Áreas do Condomínio
            </h1>
            <p className="text-sm text-slate-500">
              {isZelador
                ? 'Visualização operacional das áreas comuns, incluindo piscina, áreas informativas e reservas do condomínio.'
                : 'Consulte a piscina, abra qualquer área cadastrada pelo síndico e reserve apenas os espaços habilitados para agenda.'}
            </p>
          </div>
        </header>

        <section className={`rounded-3xl border p-5 shadow-sm ${poolStatusClass}`}>
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] opacity-80 flex items-center gap-2">
                <Droplets size={14} /> Piscina
              </p>
              <h2 className="text-2xl font-black mt-2">{poolStatus?.statusLabel || 'Livre'}</h2>
              <p className="text-sm mt-2 leading-relaxed">
                {poolStatus?.observacao || 'A piscina está disponível para uso no momento.'}
              </p>
              {primaryPoolArea && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {primaryPoolArea.capacidadeMaxima ? (
                    <span className="rounded-full bg-white/80 px-3 py-1 text-[10px] font-black uppercase text-slate-700">
                      Capacidade: {primaryPoolArea.capacidadeMaxima} pessoas
                    </span>
                  ) : null}
                  {primaryPoolArea.localizacao && (
                    <span className="rounded-full bg-white/80 px-3 py-1 text-[10px] font-black uppercase text-slate-700">
                      {primaryPoolArea.localizacao}
                    </span>
                  )}
                  {primaryPoolArea.horarioFuncionamento && (
                    <span className="rounded-full bg-white/80 px-3 py-1 text-[10px] font-black uppercase text-slate-700">
                      {primaryPoolArea.horarioFuncionamento}
                    </span>
                  )}
                </div>
              )}
              {poolStatus?.updatedAt && (
                <p className="text-xs mt-3 opacity-80">
                  Atualizado em {formatDateTimeLocal(new Date(poolStatus.updatedAt))}
                </p>
              )}
            </div>

            {isAdminScope && (
              <div className="w-full md:max-w-sm bg-white/70 rounded-2xl border border-white/60 p-4 text-slate-800">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-3">Atualizar status</p>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Observação</label>
                <textarea
                  value={poolNote}
                  onChange={(e) => setPoolNote(e.target.value)}
                  maxLength={300}
                  className="w-full min-h-24 rounded-xl border border-slate-200 bg-white p-3 text-sm"
                  placeholder="Ex.: Manutenção programada até as 16h"
                />
                <div className="flex flex-wrap gap-2 mt-3">
                  {POOL_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      disabled={savingPool}
                      onClick={() => void handlePoolStatusChange(option.value)}
                      className={`rounded-xl border px-4 py-2 text-sm font-bold transition ${poolStatus?.status === option.value ? option.activeClass : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <article className="rounded-3xl border border-cyan-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <Droplets size={18} className="text-cyan-700" />
              Piscina adulto
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {POOL_USAGE_RECOMMENDATIONS.adulto.map((recommendation) => (
                <li key={recommendation} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  {recommendation}
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-3xl border border-cyan-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <Droplets size={18} className="text-cyan-700" />
              Piscina infantil
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {POOL_USAGE_RECOMMENDATIONS.infantil.map((recommendation) => (
                <li key={recommendation} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  {recommendation}
                </li>
              ))}
            </ul>
          </article>
        </section>

        {primaryPoolArea && (primaryPoolArea.orientacoesUso || primaryPoolArea.capacidadeMaxima || primaryPoolArea.localizacao || primaryPoolArea.horarioFuncionamento) && (
          <section className="rounded-3xl border border-cyan-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-cyan-700">Cadastro da Piscina</p>
                <h2 className="mt-2 text-xl font-black text-slate-800">{primaryPoolArea.nome}</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Informações definidas pelo síndico para uso e controle da área da piscina.
                </p>
                {primaryPoolArea.orientacoesUso && (
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {primaryPoolArea.orientacoesUso}
                  </p>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {primaryPoolArea.capacidadeMaxima ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Capacidade</p>
                    <p className="mt-2 font-black text-slate-800">{primaryPoolArea.capacidadeMaxima} pessoas</p>
                  </div>
                ) : null}
                {primaryPoolArea.localizacao ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Localização</p>
                    <p className="mt-2 font-black text-slate-800">{primaryPoolArea.localizacao}</p>
                  </div>
                ) : null}
                {primaryPoolArea.horarioFuncionamento ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Horário</p>
                    <p className="mt-2 font-black text-slate-800">{primaryPoolArea.horarioFuncionamento}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        )}

        <section className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                <CalendarDays size={14} /> Áreas cadastradas
              </p>
              <h2 className="text-xl font-black text-slate-800 mt-2">Informações e agenda da área selecionada</h2>
              <p className="text-sm text-slate-500 mt-1">
                Áreas informativas mostram regras e orientações. Apenas as áreas habilitadas para reserva exibem calendário e formulário de agendamento.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="flex flex-col text-sm font-semibold text-slate-700">
                Área comum
                <select
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  value={selectedAreaId}
                  onChange={(e) => updateSelectedAreaId(e.target.value)}
                  disabled={areasComuns.length === 0}
                >
                  {areasComuns.length === 0 && <option value="">Nenhuma área ativa</option>}
                  {areasComuns.map((area) => (
                    <option key={area.id} value={area.id}>{area.nome}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col text-sm font-semibold text-slate-700">
                Mês
                <input
                  type="month"
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                />
              </label>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400">Carregando dados da área...</div>
          ) : areasComuns.length === 0 ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 px-4 py-5 text-sm text-amber-800">
              Nenhuma área comum está ativa para este condomínio no momento.
              {isAdminScope ? ' Use Configurações do Condomínio para cadastrar ou reativar novas áreas.' : ''}
            </div>
          ) : !selectedArea ? (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-5 text-sm text-slate-600">
              Selecione uma área para visualizar os detalhes.
            </div>
          ) : !selectedAreaIsReservable ? (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
              <article className="rounded-3xl border border-slate-100 bg-slate-50 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-cyan-100 px-3 py-1 text-[10px] font-black uppercase text-cyan-700">
                    {AREA_COMUM_TYPE_LABELS[selectedArea.tipo]}
                  </span>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-black uppercase text-amber-700">
                    Sem reserva
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-black text-slate-800">{selectedArea.nome}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {selectedArea.descricao || 'Área cadastrada pelo condomínio para consulta e informações de uso.'}
                </p>
                {selectedArea.tipo === 'PISCINA' && (
                  <div className="mt-4 rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-800">
                    Esta área utiliza o bloco de status da piscina exibido acima, com recomendações de uso infantil e adulto.
                  </div>
                )}
              </article>

              <div className="space-y-4">
                <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Informações da área</h4>
                  <div className="mt-4 grid gap-3 text-sm text-slate-600">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Tipo</span>
                      <p className="mt-2 font-bold text-slate-800">{AREA_COMUM_TYPE_LABELS[selectedArea.tipo]}</p>
                    </div>
                    {selectedArea.localizacao && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Localização</span>
                        <p className="mt-2 font-bold text-slate-800">{selectedArea.localizacao}</p>
                      </div>
                    )}
                    {selectedArea.horarioFuncionamento && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Horário</span>
                        <p className="mt-2 font-bold text-slate-800">{selectedArea.horarioFuncionamento}</p>
                      </div>
                    )}
                    {selectedArea.capacidadeMaxima && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Capacidade máxima</span>
                        <p className="mt-2 font-bold text-slate-800">{selectedArea.capacidadeMaxima} pessoas</p>
                      </div>
                    )}
                  </div>
                </article>

                {selectedArea.orientacoesUso && (
                  <article className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Orientações de uso</h4>
                    <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {selectedArea.orientacoesUso}
                    </p>
                  </article>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] gap-5">
              <div className="rounded-3xl border border-slate-100 bg-slate-50 p-3 sm:p-4 overflow-hidden">
                <div className="grid grid-cols-3 gap-2 sm:hidden">
                  {monthData.days.map((day) => {
                    const reservations = reservationsByDay.get(day.key) || [];
                    const hasReservations = reservations.length > 0;
                    const isSelected = selectedDate === day.key;
                    const isPast = new Date(`${day.key}T23:59:59`).getTime() < Date.now();

                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => setSelectedDate(day.key)}
                        className={`min-h-[84px] rounded-2xl border px-2.5 py-2.5 text-left transition ${
                          isSelected ? 'border-slate-900 ring-2 ring-slate-900/10' : 'border-slate-200'
                        } ${
                          isPast
                            ? 'bg-slate-100 text-slate-400'
                            : hasReservations
                              ? 'bg-red-50 text-red-800 hover:bg-red-100'
                              : 'bg-green-50 text-green-800 hover:bg-green-100'
                        }`}
                      >
                        <div className="text-[9px] font-black uppercase tracking-[0.14em] opacity-70">
                          {formatWeekdayLabel(day.date)}
                        </div>
                        <div className="mt-2 text-xl font-black leading-none">{day.date.getDate()}</div>
                        <div className="mt-2 text-[9px] font-bold uppercase tracking-[0.1em] leading-tight">
                          {isPast ? 'Encerrado' : hasReservations ? 'Agendado' : 'Livre'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="hidden overflow-x-auto pb-2 sm:block">
                  <div className="min-w-[560px]">
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 mb-3">
                      {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((label) => (
                        <div key={label} className="text-center">{label}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                      {Array.from({ length: monthData.firstDayIndex }).map((_, index) => (
                        <div key={`empty-${index}`} className="h-[74px] sm:h-20 rounded-2xl bg-transparent" />
                      ))}
                      {monthData.days.map((day) => {
                        const reservations = reservationsByDay.get(day.key) || [];
                        const hasReservations = reservations.length > 0;
                        const isSelected = selectedDate === day.key;
                        const isPast = new Date(`${day.key}T23:59:59`).getTime() < Date.now();

                        return (
                          <button
                            key={day.key}
                            type="button"
                            onClick={() => setSelectedDate(day.key)}
                            className={`h-[74px] sm:h-20 rounded-2xl border px-2 py-2 text-left transition flex flex-col justify-between ${isSelected ? 'border-slate-900 ring-2 ring-slate-900/10' : 'border-slate-200'} ${isPast ? 'bg-slate-100 text-slate-400' : hasReservations ? 'bg-red-50 text-red-800 hover:bg-red-100' : 'bg-green-50 text-green-800 hover:bg-green-100'}`}
                          >
                            <div className="text-sm sm:text-base font-black leading-none">{day.date.getDate()}</div>
                            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] leading-tight">
                              {isPast ? 'Encerrado' : hasReservations ? 'Agendado' : 'Livre'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 min-w-0">
                <div className="rounded-3xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">{selectedArea.nome || 'Área comum'}</p>
                  <h3 className="text-lg font-black text-slate-800 mt-2">
                    {selectedDate ? `Agenda do dia ${new Date(`${selectedDate}T12:00:00`).toLocaleDateString('pt-BR')}` : 'Selecione um dia no calendário'}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-cyan-100 px-3 py-1 text-[10px] font-black uppercase text-cyan-700">
                      {AREA_COMUM_TYPE_LABELS[selectedArea.tipo]}
                    </span>
                    {selectedArea.localizacao && (
                      <span className="rounded-full bg-slate-200 px-3 py-1 text-[10px] font-black uppercase text-slate-600">
                        {selectedArea.localizacao}
                      </span>
                    )}
                  </div>
                  {selectedArea.descricao && <p className="mt-2 text-sm text-slate-500">{selectedArea.descricao}</p>}
                  <div className="mt-3 space-y-2">
                    {selectedDate && reservationsForSelectedDay.length === 0 && (
                      <div className="rounded-2xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                        Este dia está livre para agendamento.
                      </div>
                    )}
                    {reservationsForSelectedDay.map((reserva) => (
                      <div key={reserva.id} className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                        <div className="font-bold">
                          {formatDateTimeLocal(new Date(reserva.inicioAt))} - {formatDateTimeLocal(new Date(reserva.fimAt))}
                        </div>
                        <div className="mt-1">{reserva.titulo || 'Reserva confirmada'}</div>
                        {reserva.morador && (
                          <div className="mt-1 text-xs text-red-700">
                            {reserva.morador.nome}
                            {isOperationalScope
                              ? ` • Apto ${reserva.morador.apto} - Bloco ${reserva.morador.bloco}`
                              : reserva.meuAgendamento
                                ? ' • Seu agendamento'
                                : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {user?.role === 'MORADOR' && reservableAreas.length > 0 && (
                  <form onSubmit={handleCreateReservation} className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm space-y-4">
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                      <Sparkles size={14} /> Novo agendamento
                    </p>

                    <label className="block text-sm font-semibold text-slate-700">
                      Dia selecionado
                      <input
                        type="date"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
                        value={selectedDate}
                        min={new Date().toISOString().slice(0, 10)}
                        onChange={(e) => setSelectedDate(e.target.value)}
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block text-sm font-semibold text-slate-700">
                        Horário inicial
                        <input
                          type="time"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
                          value={form.startTime}
                          onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
                        />
                      </label>
                      <label className="block text-sm font-semibold text-slate-700">
                        Horário final
                        <input
                          type="time"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
                          value={form.endTime}
                          onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
                        />
                      </label>
                    </div>

                    <label className="block text-sm font-semibold text-slate-700">
                      Título da reserva
                      <input
                        type="text"
                        maxLength={120}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
                        placeholder="Ex.: aniversário em família"
                        value={form.titulo}
                        onChange={(e) => setForm((prev) => ({ ...prev, titulo: e.target.value }))}
                      />
                    </label>

                    <label className="block text-sm font-semibold text-slate-700">
                      Observação
                      <textarea
                        maxLength={500}
                        className="mt-1 min-h-24 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3"
                        placeholder="Informe detalhes importantes do uso do espaço"
                        value={form.observacao}
                        onChange={(e) => setForm((prev) => ({ ...prev, observacao: e.target.value }))}
                      />
                    </label>

                    <button
                      disabled={savingReservation}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      <Clock3 size={16} /> {savingReservation ? 'Salvando...' : 'Confirmar agendamento'}
                    </button>
                    <p className="text-xs text-slate-500">
                      O sistema envia lembretes automáticos 72 horas e 24 horas antes da sua reserva.
                    </p>
                    {selectedArea.orientacoesUso && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
                        {selectedArea.orientacoesUso}
                      </div>
                    )}
                  </form>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
          <h2 className="text-sm font-black uppercase tracking-[0.2em] text-slate-400 mb-4">
            {isOperationalScope ? 'Agendamentos e histórico do condomínio' : 'Minhas reservas e histórico'}
          </h2>
          <div className="space-y-3">
            {reservas.filter((item) => item.meuAgendamento || isOperationalScope).slice(0, 12).map((reserva) => (
              <article key={reserva.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                  <div>
                    <h3 className="font-black text-slate-800">{reserva.areaComumNome}</h3>
                    <p className="text-sm text-slate-600 mt-1">{reserva.titulo || 'Reserva confirmada'}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatDateTimeLocal(new Date(reserva.inicioAt))} até {formatDateTimeLocal(new Date(reserva.fimAt))}
                    </p>
                    {reserva.observacao && <p className="text-xs text-slate-500 mt-1">{reserva.observacao}</p>}
                    {reserva.morador && isOperationalScope && (
                      <p className="text-xs text-slate-500 mt-1">Morador: {reserva.morador.nome} • Apto {reserva.morador.apto} - Bloco {reserva.morador.bloco}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${reserva.status === 'AGENDADA' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>
                      {reserva.status}
                    </span>
                    {(reserva.meuAgendamento || isAdminScope) && reserva.status === 'AGENDADA' && (
                      <button
                        type="button"
                        disabled={cancelingReservationId === reserva.id}
                        onClick={() => void handleCancelReservation(reserva.id)}
                        className="rounded-full border border-red-200 bg-white px-3 py-1 text-[10px] font-black uppercase text-red-600 hover:bg-red-50 disabled:opacity-60"
                      >
                        {cancelingReservationId === reserva.id ? 'Cancelando...' : 'Cancelar'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
            {reservas.filter((item) => item.meuAgendamento || isOperationalScope).length === 0 && (
              <div className="py-10 text-center text-sm italic text-slate-400">Nenhuma reserva cadastrada no período selecionado.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
