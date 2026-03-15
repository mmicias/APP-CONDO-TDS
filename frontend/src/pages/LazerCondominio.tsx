import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Clock3, Droplets, PartyPopper, Sparkles } from 'lucide-react';
import {
  AreaComumLazerRecord,
  LazerService,
  PiscinaStatusRecord,
  ReservaEspacoLazerRecord,
  StatusPiscina,
} from '../services/lazer';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';

const POOL_OPTIONS: Array<{ value: StatusPiscina; label: string; activeClass: string }> = [
  { value: 'LIVRE', label: 'Livre', activeClass: 'bg-green-600 text-white border-green-600' },
  { value: 'LIMPEZA', label: 'Limpeza', activeClass: 'bg-red-600 text-white border-red-600' },
  { value: 'MANUTENCAO', label: 'Manutenção', activeClass: 'bg-red-600 text-white border-red-600' },
];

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

export const LazerCondominio = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role));
  const isAdminScope = isAdminLikeRole(user?.role);
  const isZelador = user?.role === 'ZELADOR';
  const isOperationalScope = isAdminScope || isZelador;
  const [areasComuns, setAreasComuns] = useState<AreaComumLazerRecord[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState('');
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
  const selectedArea = useMemo(
    () => areasComuns.find((item) => item.id === selectedAreaId) || null,
    [areasComuns, selectedAreaId],
  );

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

      let nextSelectedAreaId = selectedAreaId;
      if (!nextAreas.some((item) => item.id === nextSelectedAreaId)) {
        nextSelectedAreaId = nextAreas[0]?.id || '';
      }
      if (nextSelectedAreaId !== selectedAreaId) {
        setSelectedAreaId(nextSelectedAreaId);
      }

      if (!nextSelectedAreaId) {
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
  }, [selectedAreaId, selectedMonth]);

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

    if (!selectedAreaId) {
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
              <PartyPopper size={22} className="text-emerald-600" />
              Lazer do Condomínio
            </h1>
            <p className="text-sm text-slate-500">
              {isZelador
                ? 'Visualização operacional do status da piscina e dos agendamentos das áreas comuns do condomínio.'
                : 'Status da piscina e calendário de reservas para as áreas comuns habilitadas no seu condomínio.'}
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

        <section className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                <CalendarDays size={14} /> Agenda de áreas comuns
              </p>
              <h2 className="text-xl font-black text-slate-800 mt-2">Reservas por espaço</h2>
              <p className="text-sm text-slate-500 mt-1">Dias em verde estão livres. Dias com reservas aparecem em cor de indisponibilidade.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="flex flex-col text-sm font-semibold text-slate-700">
                Área comum
                <select
                  className="mt-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  value={selectedAreaId}
                  onChange={(e) => setSelectedAreaId(e.target.value)}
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
            <div className="text-center py-12 text-slate-400">Carregando agenda do espaço...</div>
          ) : areasComuns.length === 0 ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 px-4 py-5 text-sm text-amber-800">
              Nenhuma área comum de reserva está ativa para este condomínio no momento.
              {isAdminScope ? ' Use Configurações do Condomínio para cadastrar ou reativar novas áreas.' : ''}
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] gap-5">
              <div className="rounded-3xl border border-slate-100 bg-slate-50 p-3 sm:p-4 overflow-hidden">
                <div className="overflow-x-auto pb-2">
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
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">{selectedArea?.nome || 'Área comum'}</p>
                  <h3 className="text-lg font-black text-slate-800 mt-2">
                    {selectedDate ? `Agenda do dia ${new Date(`${selectedDate}T12:00:00`).toLocaleDateString('pt-BR')}` : 'Selecione um dia no calendário'}
                  </h3>
                  {selectedArea?.descricao && <p className="mt-2 text-sm text-slate-500">{selectedArea.descricao}</p>}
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

                {user?.role === 'MORADOR' && areasComuns.length > 0 && (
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
