import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, StatusPiscina, TipoAreaComumLazer } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { sanitizePlainText, sanitizeSlug } from '../../common/sanitize.util';
import { UpdatePiscinaStatusDto } from './dto/update-piscina-status.dto';
import { ListReservasLazerDto } from './dto/list-reservas-lazer.dto';
import { CreateReservaLazerDto } from './dto/create-reserva-lazer.dto';
import { ListAreasComunsLazerDto } from './dto/list-areas-comuns-lazer.dto';
import { CreateAreaComumLazerDto } from './dto/create-area-comum-lazer.dto';
import { UpdateAreaComumLazerDto } from './dto/update-area-comum-lazer.dto';
import { LOCAIS_CONDOMINIO, mergeCondominioLocations } from '../zeladoria/constants/locais-condominio';

const STATUS_PISCINA_LABEL: Record<StatusPiscina, string> = {
  LIVRE: 'Livre',
  LIMPEZA: 'Limpeza',
  MANUTENCAO: 'Manutenção',
};

const DEFAULT_AREAS_COMUNS = [
  { slug: 'churrasqueira', nome: 'Churrasqueira', ordemExibicao: 10, tipo: 'RESERVAVEL' as const, permiteReserva: true },
  { slug: 'salao-festas', nome: 'Salão de festas', ordemExibicao: 20, tipo: 'RESERVAVEL' as const, permiteReserva: true },
] as const;

function isPiscinaAreaCandidate(input?: string | null) {
  const normalized = sanitizeSlug(String(input || ''));
  return normalized.includes('piscina');
}

const AREA_TYPE_LABEL: Record<TipoAreaComumLazer, string> = {
  RESERVAVEL: 'Reservável',
  PISCINA: 'Piscina',
  SERVICO: 'Serviço',
  OUTRA: 'Outra',
};

type AuthUser = {
  sub: string;
  role: string;
  tenantId: string;
};

@Injectable()
export class LazerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LazerService.name);
  private reminderInterval: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    if (!this.isReminderWorkerEnabled()) {
      this.logger.log('Worker de lembretes do módulo de lazer desabilitado para este ambiente.');
      return;
    }

    this.startReminderWorker();
    void this.processReminderWindows();
  }

  onModuleDestroy() {
    if (this.reminderInterval) {
      clearInterval(this.reminderInterval);
      this.reminderInterval = null;
    }
  }

  async getPiscinaStatus(user: AuthUser, tenantIdInput?: string) {
    const tenantId = this.resolveAccessibleTenantId(user, tenantIdInput);
    const status = await this.prisma.lazerStatusPiscina.upsert({
      where: { tenantId },
      update: {},
      create: {
        tenantId,
        status: 'LIVRE',
      },
      include: {
        updatedBy: {
          select: { id: true, nome: true, role: true },
        },
      },
    });

    return this.toPiscinaClientModel(status);
  }

  async updatePiscinaStatus(user: AuthUser, dto: UpdatePiscinaStatusDto, tenantIdInput?: string) {
    const tenantId = this.resolveManagedTenantId(user, tenantIdInput);

    const status = await this.prisma.lazerStatusPiscina.upsert({
      where: { tenantId },
      update: {
        status: dto.status,
        observacao: dto.observacao?.trim() || null,
        updatedById: user.sub,
      },
      create: {
        tenantId,
        status: dto.status,
        observacao: dto.observacao?.trim() || null,
        updatedById: user.sub,
      },
      include: {
        updatedBy: {
          select: { id: true, nome: true, role: true },
        },
      },
    });

    return this.toPiscinaClientModel(status);
  }

  async listAreasComuns(user: AuthUser, query: ListAreasComunsLazerDto) {
    const tenantId = this.resolveAccessibleTenantId(user, query.tenantId);
    await this.ensureDefaultAreas(tenantId);

    const canManage = this.canManageAreas(user.role);
    const includeInactive = Boolean(query.includeInactive && canManage);

    const items = await this.prisma.areaComumLazer.findMany({
      where: {
        tenantId,
        ...(includeInactive ? {} : { ativo: true }),
      },
      orderBy: [{ ordemExibicao: 'asc' }, { nome: 'asc' }],
    });

    return items.map((item) => this.toAreaComumClientModel(item));
  }

  async listOperationalLocations(user: AuthUser, tenantIdInput?: string) {
    const tenantId = this.resolveAccessibleTenantId(user, tenantIdInput);
    const dynamicAreaNames = await this.listDynamicAreaNames(tenantId, false);

    return mergeCondominioLocations(LOCAIS_CONDOMINIO, dynamicAreaNames).map((nome) => ({
      value: nome,
      label: nome,
    }));
  }

  async createAreaComum(user: AuthUser, dto: CreateAreaComumLazerDto, tenantIdInput?: string) {
    const tenantId = this.resolveManagedTenantId(user, tenantIdInput);
    await this.ensureDefaultAreas(tenantId);

    const nome = sanitizePlainText(dto.nome);
    const payload = this.normalizeAreaPayload(dto, nome);

    if (!nome) {
      throw new BadRequestException('Informe o nome da área comum.');
    }

    await this.assertAreaNameAvailable(tenantId, nome);
    const slug = await this.resolveUniqueAreaSlug(tenantId, nome);
    const highestOrder = await this.prisma.areaComumLazer.findFirst({
      where: { tenantId },
      orderBy: [{ ordemExibicao: 'desc' }, { createdAt: 'desc' }],
      select: { ordemExibicao: true },
    });

    const area = await this.prisma.areaComumLazer.create({
      data: {
        tenantId,
        slug,
        nome,
        tipo: payload.tipo,
        descricao: payload.descricao,
        localizacao: payload.localizacao,
        horarioFuncionamento: payload.horarioFuncionamento,
        orientacoesUso: payload.orientacoesUso,
        capacidadeMaxima: payload.capacidadeMaxima,
        permiteReserva: payload.permiteReserva,
        ordemExibicao: (highestOrder?.ordemExibicao || 0) + 10,
      },
    });

    return this.toAreaComumClientModel(area);
  }

  async updateAreaComum(user: AuthUser, areaId: string, dto: UpdateAreaComumLazerDto, tenantIdInput?: string) {
    const tenantId = this.resolveManagedTenantId(user, tenantIdInput);
    const area = await this.prisma.areaComumLazer.findFirst({
      where: {
        id: areaId,
        tenantId,
      },
    });

    if (!area) {
      throw new NotFoundException('Área comum não encontrada.');
    }

    const data: Prisma.AreaComumLazerUpdateInput = {};

    if (dto.nome !== undefined) {
      const nome = sanitizePlainText(dto.nome);
      if (!nome) {
        throw new BadRequestException('Informe o nome da área comum.');
      }
      await this.assertAreaNameAvailable(tenantId, nome, area.id);
      data.nome = nome;
      data.slug = await this.resolveUniqueAreaSlug(tenantId, nome, area.id);
    }

    if (dto.descricao !== undefined) {
      data.descricao = dto.descricao?.trim() ? sanitizePlainText(dto.descricao) : null;
    }

    if (dto.localizacao !== undefined) {
      data.localizacao = dto.localizacao?.trim() ? sanitizePlainText(dto.localizacao) : null;
    }

    if (dto.horarioFuncionamento !== undefined) {
      data.horarioFuncionamento = dto.horarioFuncionamento?.trim()
        ? sanitizePlainText(dto.horarioFuncionamento)
        : null;
    }

    if (dto.orientacoesUso !== undefined) {
      data.orientacoesUso = dto.orientacoesUso?.trim() ? sanitizePlainText(dto.orientacoesUso) : null;
    }

    if (dto.capacidadeMaxima !== undefined) {
      data.capacidadeMaxima = dto.capacidadeMaxima ?? null;
    }

    const nextTipo = dto.tipo !== undefined
      ? dto.tipo
      : (data.tipo as TipoAreaComumLazer | undefined) || area.tipo;
    const nextPermiteReserva = dto.permiteReserva !== undefined
      ? dto.permiteReserva
      : (data.permiteReserva as boolean | undefined) ?? area.permiteReserva;

    if (dto.tipo !== undefined) {
      data.tipo = dto.tipo;
    }

    if (dto.permiteReserva !== undefined || dto.tipo !== undefined) {
      data.permiteReserva = this.resolvePermiteReserva(nextTipo, nextPermiteReserva);
    }

    if (dto.ativo !== undefined) {
      data.ativo = dto.ativo;
    }

    const updated = await this.prisma.areaComumLazer.update({
      where: { id: area.id },
      data,
    });

    return this.toAreaComumClientModel(updated);
  }

  async listReservas(user: AuthUser, filters: ListReservasLazerDto) {
    const tenantId = this.resolveAccessibleTenantId(user, filters.tenantId);
    const role = this.normalizeRole(user.role);
    await this.ensureDefaultAreas(tenantId);

    const where: Prisma.ReservaEspacoLazerWhereInput = {
      tenantId,
      status: 'AGENDADA',
    };

    if (filters.areaComumId) {
      where.areaComumId = filters.areaComumId;
    }

    if (role === 'MORADOR' && filters.ownOnly) {
      where.moradorId = user.sub;
    }

    const range = this.resolveMonthRange(filters.year, filters.month);
    if (range) {
      where.OR = [
        {
          inicioAt: {
            gte: range.start,
            lt: range.end,
          },
        },
        {
          fimAt: {
            gt: range.start,
            lte: range.end,
          },
        },
        {
          inicioAt: { lt: range.start },
          fimAt: { gt: range.end },
        },
      ];
    }

    const items = await this.prisma.reservaEspacoLazer.findMany({
      where,
      orderBy: [{ inicioAt: 'asc' }, { createdAt: 'asc' }],
      include: {
        areaComum: true,
        morador: {
          select: { id: true, nome: true, apto: true, bloco: true },
        },
      },
    });

    return items.map((item) => this.toReservaClientModel(item, user));
  }

  async createReserva(user: AuthUser, dto: CreateReservaLazerDto) {
    if (this.normalizeRole(user.role) !== 'MORADOR') {
      throw new ForbiddenException('Apenas moradores podem agendar os espaços de lazer.');
    }

    await this.ensureDefaultAreas(user.tenantId);

    const areaComum = await this.prisma.areaComumLazer.findFirst({
      where: {
        id: dto.areaComumId,
        tenantId: user.tenantId,
        ativo: true,
      },
    });

    if (!areaComum) {
      throw new NotFoundException('Área comum não encontrada ou indisponível para reserva.');
    }

    if (!areaComum.permiteReserva || areaComum.tipo === 'PISCINA') {
      throw new BadRequestException(
        'Esta área não está disponível para reserva. Consulte apenas as informações e orientações de uso.',
      );
    }

    const inicioAt = this.parseDateOrFail(dto.inicioAt, 'Data/hora inicial inválida.');
    const fimAt = this.parseDateOrFail(dto.fimAt, 'Data/hora final inválida.');
    this.validateReservaWindow(inicioAt, fimAt);

    await this.assertNoReservationConflict(user.tenantId, areaComum.id, inicioAt, fimAt);

    const reserva = await this.prisma.reservaEspacoLazer.create({
      data: {
        tenantId: user.tenantId,
        moradorId: user.sub,
        areaComumId: areaComum.id,
        titulo: dto.titulo?.trim() || null,
        observacao: dto.observacao?.trim() || null,
        inicioAt,
        fimAt,
      },
      include: {
        areaComum: true,
        morador: {
          select: { id: true, nome: true, apto: true, bloco: true },
        },
      },
    });

    await this.notificarNovoAgendamento({
      tenantId: user.tenantId,
      reservaId: reserva.id,
      areaComumId: areaComum.id,
      areaComumSlug: areaComum.slug,
      areaComumNome: areaComum.nome,
      titulo: reserva.titulo,
      inicioAt: reserva.inicioAt,
      fimAt: reserva.fimAt,
      moradorNome: reserva.morador.nome,
    });

    return this.toReservaClientModel(reserva, user);
  }

  async cancelarReserva(user: AuthUser, reservaId: string) {
    const role = this.normalizeRole(user.role);
    const reserva = await this.prisma.reservaEspacoLazer.findFirst({
      where: {
        id: reservaId,
        tenantId: role === 'SUPER_ADMIN' ? undefined : user.tenantId,
      },
      include: {
        areaComum: true,
        morador: {
          select: { id: true, nome: true, apto: true, bloco: true },
        },
      },
    });

    if (!reserva) {
      throw new NotFoundException('Reserva não encontrada.');
    }

    if (role === 'MORADOR' && reserva.moradorId !== user.sub) {
      throw new ForbiddenException('Você só pode cancelar suas próprias reservas.');
    }

    if (role !== 'MORADOR' && role !== 'ADMIN' && role !== 'SINDICO_PROFISSIONAL' && role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Perfil sem permissão para cancelar reservas.');
    }

    if (reserva.status === 'CANCELADA') {
      return this.toReservaClientModel(reserva, user);
    }

    const updated = await this.prisma.reservaEspacoLazer.update({
      where: { id: reserva.id },
      data: {
        status: 'CANCELADA',
        canceladoAt: new Date(),
      },
      include: {
        areaComum: true,
        morador: {
          select: { id: true, nome: true, apto: true, bloco: true },
        },
      },
    });

    return this.toReservaClientModel(updated, user);
  }

  private async ensureDefaultAreas(tenantId: string) {
    const count = await this.prisma.areaComumLazer.count({ where: { tenantId } });
    if (count > 0) {
      return;
    }

    await this.prisma.areaComumLazer.createMany({
      data: DEFAULT_AREAS_COMUNS.map((item) => ({
        tenantId,
        slug: item.slug,
        nome: item.nome,
        tipo: item.tipo,
        permiteReserva: item.permiteReserva,
        ordemExibicao: item.ordemExibicao,
      })),
      skipDuplicates: true,
    });
  }

  private async listDynamicAreaNames(tenantId: string, includeInactive: boolean) {
    await this.ensureDefaultAreas(tenantId);

    const items = await this.prisma.areaComumLazer.findMany({
      where: {
        tenantId,
        ...(includeInactive ? {} : { ativo: true }),
      },
      orderBy: [{ ordemExibicao: 'asc' }, { nome: 'asc' }],
      select: { nome: true },
    });

    return items.map((item) => item.nome);
  }

  private async assertAreaNameAvailable(tenantId: string, nome: string, excludeId?: string) {
    const existing = await this.prisma.areaComumLazer.findFirst({
      where: {
        tenantId,
        nome: {
          equals: nome,
          mode: 'insensitive',
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Já existe uma área comum com este nome neste condomínio.');
    }
  }

  private async resolveUniqueAreaSlug(tenantId: string, nome: string, excludeId?: string) {
    const base = sanitizeSlug(nome)
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'area-comum';

    let candidate = base;
    let suffix = 2;

    while (true) {
      const existing = await this.prisma.areaComumLazer.findFirst({
        where: {
          tenantId,
          slug: candidate,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      });

      if (!existing) {
        return candidate;
      }

      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
  }

  private normalizeAreaPayload(dto: CreateAreaComumLazerDto, nome: string) {
    const fallbackTipo = isPiscinaAreaCandidate(nome) ? 'PISCINA' : 'OUTRA';
    const tipo = (dto.tipo || fallbackTipo) as TipoAreaComumLazer;

    return {
      tipo,
      descricao: dto.descricao?.trim() ? sanitizePlainText(dto.descricao) : null,
      localizacao: dto.localizacao?.trim() ? sanitizePlainText(dto.localizacao) : null,
      horarioFuncionamento: dto.horarioFuncionamento?.trim() ? sanitizePlainText(dto.horarioFuncionamento) : null,
      orientacoesUso: dto.orientacoesUso?.trim() ? sanitizePlainText(dto.orientacoesUso) : null,
      capacidadeMaxima: dto.capacidadeMaxima ?? null,
      permiteReserva: this.resolvePermiteReserva(tipo, dto.permiteReserva),
    };
  }

  private resolvePermiteReserva(tipo: TipoAreaComumLazer, requested?: boolean) {
    if (tipo === 'PISCINA') {
      return false;
    }

    if (typeof requested === 'boolean') {
      return requested;
    }

    return tipo === 'RESERVAVEL';
  }

  private async assertNoReservationConflict(
    tenantId: string,
    areaComumId: string,
    inicioAt: Date,
    fimAt: Date,
  ) {
    const conflict = await this.prisma.reservaEspacoLazer.findFirst({
      where: {
        tenantId,
        areaComumId,
        status: 'AGENDADA',
        inicioAt: { lt: fimAt },
        fimAt: { gt: inicioAt },
      },
      select: { id: true },
    });

    if (conflict) {
      throw new ConflictException('Esta área comum já está reservada para o período selecionado.');
    }
  }

  private validateReservaWindow(inicioAt: Date, fimAt: Date) {
    if (Number.isNaN(inicioAt.getTime()) || Number.isNaN(fimAt.getTime())) {
      throw new BadRequestException('Período de reserva inválido.');
    }

    if (fimAt <= inicioAt) {
      throw new BadRequestException('A data/hora final deve ser posterior ao início.');
    }

    if (inicioAt.getTime() < Date.now() - 60_000) {
      throw new BadRequestException('Não é permitido agendar espaço para uma data/hora no passado.');
    }

    const durationMs = fimAt.getTime() - inicioAt.getTime();
    if (durationMs > 24 * 60 * 60 * 1000) {
      throw new BadRequestException('A reserva deve ter duração máxima de 24 horas.');
    }
  }

  private parseDateOrFail(value: string, message: string) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(message);
    }
    return parsed;
  }

  private resolveMonthRange(year?: number, month?: number) {
    if (!year || !month) {
      return null;
    }

    const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const end = new Date(year, month, 1, 0, 0, 0, 0);
    return { start, end };
  }

  private resolveManagedTenantId(user: AuthUser, tenantIdInput?: string) {
    const role = this.normalizeRole(user.role);

    if (role === 'SUPER_ADMIN') {
      const tenantId = String(tenantIdInput || '').trim();
      if (!tenantId) {
        throw new BadRequestException('tenantId é obrigatório para este perfil.');
      }
      return tenantId;
    }

    if (role !== 'ADMIN' && role !== 'SINDICO_PROFISSIONAL') {
      throw new ForbiddenException('Perfil sem permissão para gerenciar dados de lazer.');
    }

    return user.tenantId;
  }

  private resolveAccessibleTenantId(user: AuthUser, tenantIdInput?: string) {
    const role = this.normalizeRole(user.role);

    if (role === 'SUPER_ADMIN') {
      const tenantId = String(tenantIdInput || '').trim();
      if (!tenantId) {
        throw new BadRequestException('tenantId é obrigatório para este perfil.');
      }
      return tenantId;
    }

    return user.tenantId;
  }

  private canManageAreas(role: string) {
    const normalized = this.normalizeRole(role);
    return normalized === 'ADMIN' || normalized === 'SINDICO_PROFISSIONAL' || normalized === 'SUPER_ADMIN';
  }

  private normalizeRole(role: string) {
    return String(role || '').trim().toUpperCase();
  }

  private toPiscinaClientModel(status: any) {
    return {
      id: status.id,
      tenantId: status.tenantId,
      status: status.status,
      statusLabel: STATUS_PISCINA_LABEL[status.status as StatusPiscina],
      observacao: status.observacao,
      updatedAt: status.updatedAt,
      updatedBy: status.updatedBy
        ? {
            id: status.updatedBy.id,
            nome: status.updatedBy.nome,
            role: status.updatedBy.role,
          }
        : null,
    };
  }

  private toAreaComumClientModel(area: any) {
    return {
      id: area.id,
      tenantId: area.tenantId,
      slug: area.slug,
      nome: area.nome,
      tipo: area.tipo,
      tipoLabel: AREA_TYPE_LABEL[area.tipo as TipoAreaComumLazer],
      descricao: area.descricao,
      localizacao: area.localizacao,
      horarioFuncionamento: area.horarioFuncionamento,
      orientacoesUso: area.orientacoesUso,
      capacidadeMaxima: area.capacidadeMaxima,
      permiteReserva: area.permiteReserva,
      ativo: area.ativo,
      ordemExibicao: area.ordemExibicao,
      createdAt: area.createdAt,
      updatedAt: area.updatedAt,
    };
  }

  private toReservaClientModel(reserva: any, user: AuthUser) {
    const role = this.normalizeRole(user.role);
    const isMine = reserva.moradorId === user.sub;
    const canSeeResident = role !== 'MORADOR';

    return {
      id: reserva.id,
      tenantId: reserva.tenantId,
      areaComumId: reserva.areaComumId,
      areaComumSlug: reserva.areaComum.slug,
      areaComumNome: reserva.areaComum.nome,
      titulo: reserva.titulo,
      observacao: reserva.observacao,
      inicioAt: reserva.inicioAt,
      fimAt: reserva.fimAt,
      status: reserva.status,
      meuAgendamento: isMine,
      createdAt: reserva.createdAt,
      updatedAt: reserva.updatedAt,
      morador: canSeeResident || isMine
        ? {
            id: reserva.morador.id,
            nome: reserva.morador.nome,
            apto: reserva.morador.apto,
            bloco: reserva.morador.bloco,
          }
        : null,
    };
  }

  private async notificarNovoAgendamento(input: {
    tenantId: string;
    reservaId: string;
    areaComumId: string;
    areaComumSlug: string;
    areaComumNome: string;
    titulo?: string | null;
    inicioAt: Date;
    fimAt: Date;
    moradorNome: string;
  }) {
    const recipients = await this.prisma.user.findMany({
      where: {
        tenantId: input.tenantId,
        role: 'ZELADOR',
      },
      select: { id: true },
    });

    if (!recipients.length) {
      return;
    }

    await this.prisma.notificacaoPush.createMany({
      data: recipients.map((user) => ({
        tenantId: input.tenantId,
        userId: user.id,
        modulo: 'LAZER',
        evento: 'RESERVA_CRIADA',
        titulo: 'Novo agendamento de área comum',
        mensagem: this.resolveMensagemAgendamento(input),
        payload: {
          reservaId: input.reservaId,
          areaComumId: input.areaComumId,
          areaComumSlug: input.areaComumSlug,
          areaComumNome: input.areaComumNome,
          titulo: input.titulo || null,
          inicioAt: input.inicioAt,
          fimAt: input.fimAt,
          moradorNome: input.moradorNome,
          timestamp: new Date().toISOString(),
        },
      })),
    });

    this.logger.log(
      `Push de novo agendamento emitido para zeladores na reserva ${input.reservaId} (tenant ${input.tenantId})`,
    );
  }

  private resolveMensagemAgendamento(input: {
    areaComumNome: string;
    titulo?: string | null;
    inicioAt: Date;
    fimAt: Date;
    moradorNome: string;
  }) {
    const titulo = input.titulo?.trim() ? ` (${input.titulo.trim()})` : '';
    return `${input.moradorNome} confirmou agendamento de ${input.areaComumNome}${titulo} para ${new Date(input.inicioAt).toLocaleString(
      'pt-BR',
    )} até ${new Date(input.fimAt).toLocaleString('pt-BR')}.`;
  }

  private isReminderWorkerEnabled() {
    if (process.env.NODE_ENV === 'test') {
      return false;
    }

    return process.env.ENABLE_LAZER_REMINDERS !== 'false';
  }

  private startReminderWorker() {
    const intervalMs = this.resolveReminderIntervalMs();
    this.reminderInterval = setInterval(() => {
      void this.processReminderWindows();
    }, intervalMs);
    this.reminderInterval.unref?.();
    this.logger.log(`Worker de lembretes do módulo de lazer iniciado (${intervalMs}ms).`);
  }

  private resolveReminderIntervalMs() {
    const raw = Number(process.env.LAZER_REMINDER_INTERVAL_MS || 15 * 60 * 1000);
    if (Number.isFinite(raw) && raw >= 60_000) {
      return raw;
    }
    return 15 * 60 * 1000;
  }

  private async processReminderWindows() {
    try {
      await this.processReminderWindow(72);
      await this.processReminderWindow(24);
    } catch (error) {
      this.logger.error('Falha ao processar lembretes do módulo de lazer.', error as any);
    }
  }

  private async processReminderWindow(hours: 72 | 24) {
    const now = new Date();
    const upperBound = new Date(now.getTime() + hours * 60 * 60 * 1000);
    const lowerBound = hours === 72 ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : now;
    const reminderField = hours === 72 ? 'lembrete72hEnviadoAt' : 'lembrete24hEnviadoAt';

    const reservas = await this.prisma.reservaEspacoLazer.findMany({
      where: {
        status: 'AGENDADA',
        inicioAt: {
          gt: lowerBound,
          lte: upperBound,
        },
        [reminderField]: null,
      } as any,
      include: {
        areaComum: true,
        morador: {
          select: { id: true, nome: true },
        },
      },
      take: 100,
    });

    if (!reservas.length) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      for (const reserva of reservas) {
        await tx.notificacaoPush.create({
          data: {
            tenantId: reserva.tenantId,
            userId: reserva.moradorId,
            modulo: 'LAZER',
            evento: hours === 72 ? 'RESERVA_LEMBRETE_72H' : 'RESERVA_LEMBRETE_24H',
            titulo: hours === 72 ? 'Lembrete da sua reserva' : 'Sua reserva é amanhã',
            mensagem: `${reserva.areaComum.nome} reservada para ${new Date(reserva.inicioAt).toLocaleString('pt-BR')}.`,
            payload: {
              reservaId: reserva.id,
              areaComumId: reserva.areaComumId,
              areaComumSlug: reserva.areaComum.slug,
              areaComumNome: reserva.areaComum.nome,
              inicioAt: reserva.inicioAt,
              fimAt: reserva.fimAt,
              reminderHours: hours,
            },
          },
        });

        await tx.reservaEspacoLazer.update({
          where: { id: reserva.id },
          data: {
            [reminderField]: now,
          } as any,
        });
      }
    });

    this.logger.log(`Lembretes de ${hours}h processados: ${reservas.length}`);
  }
}
