import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as fs from 'fs';
import { join } from 'path';
import {
  CreateTarefaDto,
  PrioridadeTarefa,
  StatusTarefaInput,
  TipoTarefa,
} from './dto/create-tarefa.dto';
import { CreateRotinaDto } from './dto/create-rotina.dto';
import { FinalizarTarefaDto } from './dto/finalizar-tarefa.dto';
import { ListTarefasDto } from './dto/list-tarefas.dto';
import { UpdateRotinaDto } from './dto/update-rotina.dto';
import { UpdateTarefaDto } from './dto/update-tarefa.dto';
import { AvaliarTarefaDto } from './dto/avaliar-tarefa.dto';
import { ZeladoriaGateway, ZeladoriaStatus } from './gateways/zeladoria.gateway';
import { NotificacaoService } from './services/notificacao.service';
import { PrismaService } from '../../database/prisma.service';
import { CHECKLIST_SEMANAL_TEMPLATE } from './constants/checklist-semanal';

type UploadGroups = {
  anexosAntes?: Express.Multer.File[];
  anexosDepois?: Express.Multer.File[];
  anexosConclusao?: Express.Multer.File[];
};
type ZeladoriaEvento =
  | 'TAREFA_CRIADA'
  | 'TAREFA_RECEBIDA'
  | 'TAREFA_TRABALHANDO'
  | 'TAREFA_FINALIZADA'
  | 'TAREFA_AVALIADA';

type ZeladoriaChecklistItemOutput = {
  id: string;
  rotinaId: string | null;
  weekStartAt: string;
  diaSemana: number;
  categoria: string;
  titulo: string;
  descricao: string | null;
  concluida: boolean;
  concluidaAt: string | null;
  concluidaPorId: string | null;
  concluidaPorNome: string | null;
  anexosConclusao: string[];
  updatedAt: string;
};

type ZeladoriaRotinaOutput = {
  id: string;
  diaSemana: number;
  categoria: string;
  titulo: string;
  descricao: string | null;
  ativa: boolean;
  createdAt: string;
  updatedAt: string;
};

@Injectable()
export class ZeladoriaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ZeladoriaService.name);
  private retentionInterval: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: ZeladoriaGateway,
    private readonly notificacaoService: NotificacaoService,
  ) {}

  onModuleInit() {
    if (!this.isRetentionEnabled()) {
      this.logger.log('Worker de retenção da zeladoria desabilitado para este ambiente.');
      return;
    }

    this.startRetentionWorker();
    void this.cleanupExpiredData();
  }

  onModuleDestroy() {
    if (this.retentionInterval) {
      clearInterval(this.retentionInterval);
      this.retentionInterval = null;
    }
  }

  async create(dto: CreateTarefaDto, tenantId: string) {
    if (!dto.local?.trim()) {
      throw new BadRequestException('Local da tarefa é obrigatório.');
    }

    const tipo = (dto.tipo || 'GERAL') as TipoTarefa;
    const isPrestador = tipo === 'ACOMPANHAMENTO_PRESTADOR';
    const missingFields: string[] = [];
    const servicoAgendadoAtRaw = dto.servicoAgendadoAt || dto.previstoInicioAt;

    if (isPrestador) {
      if (!dto.empresaNome?.trim()) missingFields.push('Nome da empresa');
      if (!dto.responsavelNome?.trim()) missingFields.push('Nome do responsável');
      if (!dto.servicoNome?.trim()) missingFields.push('Serviço');
      if (!servicoAgendadoAtRaw) missingFields.push('Serviço Agendado');
    }

    if (missingFields.length > 0) {
      throw new BadRequestException(
        `Campos obrigatórios para acompanhamento de prestador: ${missingFields.join(', ')}.`,
      );
    }

    const servicoAgendadoAt = this.parseOptionalDate(servicoAgendadoAtRaw, 'Serviço Agendado inválido.');
    const prioridade = this.normalizePrioridade(dto.prioridade);
    const statusInfo = this.resolveStatusLifecycle(dto.status);

    const tarefa = await this.prisma.$transaction(async (tx) => {
      const createdTask = await tx.zeladoriaTarefa.create({
        data: {
          tenantId,
          titulo: dto.titulo,
          descricao: dto.descricao,
          local: dto.local?.trim(),
          tipo,
          prioridade,
          empresaNome: isPrestador ? dto.empresaNome?.trim() : null,
          responsavelNome: isPrestador ? dto.responsavelNome?.trim() : null,
          servicoNome: isPrestador ? dto.servicoNome?.trim() : null,
          previstoInicioAt: isPrestador ? servicoAgendadoAt : null,
          previstoFimAt: null,
          anexosAntes: [],
          anexosDepois: [],
          status: statusInfo.status,
          startedAt: statusInfo.startedAt,
          finishedAt: statusInfo.finishedAt,
        },
      });

      if (isPrestador) {
        await tx.comunicado.create({
          data: {
            ...this.buildPrestadorComunicado(createdTask),
            tenantId,
          },
        });
      }

      return createdTask;
    });

    if (dto.enviarPush !== false) {
      await this.publicarAtualizacao(tarefa, 'TAREFA_CRIADA', ['ZELADOR']);
    }
    return tarefa;
  }

  async findAll(filters: ListTarefasDto, tenantId: string) {
    const where: Prisma.ZeladoriaTarefaWhereInput = { tenantId };
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'createdAt';
    const sortOrder = filters.sortOrder ?? 'desc';

    if (filters.status) {
      where.status = this.buildStatusFilter(filters.status);
    }

    if (filters.funcionarioId) {
      where.funcionarioId = filters.funcionarioId;
    }

    if (filters.q) {
      where.OR = [
        { titulo: { contains: filters.q, mode: 'insensitive' } },
        { descricao: { contains: filters.q, mode: 'insensitive' } },
        { local: { contains: filters.q, mode: 'insensitive' } },
        { empresaNome: { contains: filters.q, mode: 'insensitive' } },
        { responsavelNome: { contains: filters.q, mode: 'insensitive' } },
        { servicoNome: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.zeladoriaTarefa.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
      }),
      this.prisma.zeladoriaTarefa.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        sortBy,
        sortOrder,
      },
    };
  }

  async getProfessionalDashboard(userId: string) {
    const accesses = await this.prisma.userCondominioAcesso.findMany({
      where: { userId },
      select: { tenantId: true },
    });

    const tenantIds = Array.from(new Set(accesses.map((item) => item.tenantId).filter(Boolean)));
    if (!tenantIds.length) {
      return {
        summary: {
          totalCondominios: 0,
          totalZeladores: 0,
          totalConcluidas: 0,
          totalPendentes: 0,
        },
        condominios: [],
      };
    }

    const finalizedStatuses = ['FINALIZADA', 'AVALIADA'];
    const pendingStatuses = ['CRIADA', 'RECEBIDA', 'TRABALHANDO'];

    const [
      condominios,
      zeladores,
      concluidasPorTenant,
      pendentesPorTenant,
      concluidasPorTenantEZelador,
      totalConcluidas,
      latestFinishedTasks,
    ] =
      await Promise.all([
        this.prisma.condominio.findMany({
          where: { id: { in: tenantIds } },
          select: { id: true, nome: true, slug: true, dominio: true, ativo: true },
          orderBy: [{ nome: 'asc' }],
        }),
        this.prisma.user.findMany({
          where: {
            tenantId: { in: tenantIds },
            role: 'ZELADOR',
          },
          select: { id: true, tenantId: true, nome: true },
          orderBy: [{ nome: 'asc' }],
        }),
        this.prisma.zeladoriaTarefa.groupBy({
          by: ['tenantId'],
          where: {
            tenantId: { in: tenantIds },
            status: { in: finalizedStatuses },
          },
          _count: { _all: true },
        }),
        this.prisma.zeladoriaTarefa.groupBy({
          by: ['tenantId'],
          where: {
            tenantId: { in: tenantIds },
            status: { in: pendingStatuses },
          },
          _count: { _all: true },
        }),
        this.prisma.zeladoriaTarefa.groupBy({
          by: ['tenantId', 'funcionarioId'],
          where: {
            tenantId: { in: tenantIds },
            status: { in: finalizedStatuses },
            funcionarioId: { not: null },
          },
          _count: { _all: true },
        }),
        this.prisma.zeladoriaTarefa.count({
          where: {
            tenantId: { in: tenantIds },
            status: { in: finalizedStatuses },
          },
        }),
        this.prisma.zeladoriaTarefa.findMany({
          where: {
            tenantId: { in: tenantIds },
            status: { in: finalizedStatuses },
            funcionarioId: { not: null },
          },
          select: {
            id: true,
            tenantId: true,
            titulo: true,
            local: true,
            prioridade: true,
            status: true,
            funcionarioId: true,
            finishedAt: true,
            updatedAt: true,
          },
          orderBy: [{ finishedAt: 'desc' }, { updatedAt: 'desc' }],
          take: 300,
        }),
      ]);

    const concludedByTenantMap = new Map(concluidasPorTenant.map((item) => [item.tenantId, item._count._all]));
    const pendingByTenantMap = new Map(pendentesPorTenant.map((item) => [item.tenantId, item._count._all]));
    const zeladorMap = new Map(zeladores.map((item) => [`${item.tenantId}:${item.id}`, item.nome]));
    const concludedByTenantAndZeladorMap = new Map(
      concluidasPorTenantEZelador
        .filter((item) => typeof item.funcionarioId === 'string' && item.funcionarioId.length > 0)
        .map((item) => [`${item.tenantId}:${item.funcionarioId}`, item._count._all]),
    );

    const tasksByTenantAndZelador = latestFinishedTasks.reduce(
      (acc, task) => {
        if (!task.funcionarioId) return acc;
        const key = `${task.tenantId}:${task.funcionarioId}`;
        const current = acc.get(key) || [];
        current.push(task);
        acc.set(key, current);
        return acc;
      },
      new Map<
        string,
        Array<{
          id: string;
          tenantId: string;
          titulo: string;
          local: string | null;
          prioridade: string;
          status: string;
          funcionarioId: string | null;
          finishedAt: Date | null;
          updatedAt: Date;
        }>
      >(),
    );

    const condominiosOutput = condominios.map((condominio) => {
      const zeladoresDoCondominio = zeladores
        .filter((zelador) => zelador.tenantId === condominio.id)
        .map((zelador) => {
          const key = `${condominio.id}:${zelador.id}`;
          const tasks = (tasksByTenantAndZelador.get(key) || []).slice(0, 5);
          const lastFinishedAt = tasks[0]?.finishedAt || tasks[0]?.updatedAt || null;

          return {
            id: zelador.id,
            nome: zeladorMap.get(key) || zelador.nome,
            totalConcluidas: concludedByTenantAndZeladorMap.get(key) || 0,
            ultimaConclusaoAt: lastFinishedAt ? lastFinishedAt.toISOString() : null,
            tarefasConcluidas: tasks.map((task) => ({
              id: task.id,
              titulo: task.titulo,
              local: task.local,
              prioridade: task.prioridade,
              status: task.status,
              finishedAt: task.finishedAt ? task.finishedAt.toISOString() : task.updatedAt.toISOString(),
            })),
          };
        })
        .sort((left, right) => right.totalConcluidas - left.totalConcluidas || left.nome.localeCompare(right.nome));

      return {
        id: condominio.id,
        nome: condominio.nome,
        slug: condominio.slug,
        dominio: condominio.dominio,
        ativo: condominio.ativo,
        totalConcluidas: concludedByTenantMap.get(condominio.id) || 0,
        totalPendentes: pendingByTenantMap.get(condominio.id) || 0,
        totalZeladores: zeladoresDoCondominio.length,
        zeladores: zeladoresDoCondominio,
      };
    });

    return {
      summary: {
        totalCondominios: condominios.length,
        totalZeladores: zeladores.length,
        totalConcluidas,
        totalPendentes: Array.from(pendingByTenantMap.values()).reduce((sum, value) => sum + value, 0),
      },
      condominios: condominiosOutput,
    };
  }

  async listarChecklistSemanal(tenantId: string, weekStartInput?: string) {
    const weekStartAt = this.resolveWeekStart(weekStartInput);
    await this.ensureChecklistSemanal(tenantId, weekStartAt);

    const items = await this.prisma.zeladoriaChecklistItem.findMany({
      where: { tenantId, weekStartAt },
      orderBy: [{ diaSemana: 'asc' }, { categoria: 'asc' }, { titulo: 'asc' }],
    });

    const userIds = Array.from(
      new Set(
        items
          .map((item) => item.concluidaPorId)
          .filter((value): value is string => typeof value === 'string' && value.length > 0),
      ),
    );

    const users = userIds.length
      ? await this.prisma.user.findMany({
          where: { tenantId, id: { in: userIds } },
          select: { id: true, nome: true },
        })
      : [];

    const userMap = new Map(users.map((user) => [user.id, user.nome]));
    const mappedItems: ZeladoriaChecklistItemOutput[] = items.map((item) =>
      this.mapChecklistItemOutput(item, item.concluidaPorId ? userMap.get(item.concluidaPorId) || null : null),
    );

    const total = mappedItems.length;
    const concluidas = mappedItems.filter((item) => item.concluida).length;
    const pendentes = total - concluidas;

    const categoriaEntries = Array.from(
      mappedItems.reduce(
        (acc, item) => {
          const current = acc.get(item.categoria) || { total: 0, concluidas: 0, pendentes: 0 };
          current.total += 1;
          if (item.concluida) {
            current.concluidas += 1;
          } else {
            current.pendentes += 1;
          }
          acc.set(item.categoria, current);
          return acc;
        },
        new Map<string, { total: number; concluidas: number; pendentes: number }>(),
      ),
    ).map(([categoria, value]) => ({
      categoria,
      ...value,
    }));

    return {
      weekStartAt: weekStartAt.toISOString(),
      weekEndAt: this.resolveWeekEnd(weekStartAt).toISOString(),
      items: mappedItems,
      summary: {
        total,
        concluidas,
        pendentes,
        categorias: categoriaEntries,
      },
    };
  }

  async listarRotinas(tenantId: string): Promise<ZeladoriaRotinaOutput[]> {
    const items = await this.prisma.zeladoriaRotina.findMany({
      where: { tenantId },
      orderBy: [{ diaSemana: 'asc' }, { categoria: 'asc' }, { titulo: 'asc' }],
    });

    return items.map((item) => ({
      id: item.id,
      diaSemana: item.diaSemana,
      categoria: item.categoria,
      titulo: item.titulo,
      descricao: item.descricao,
      ativa: item.ativa,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }));
  }

  async criarRotina(dto: CreateRotinaDto, tenantId: string): Promise<ZeladoriaRotinaOutput> {
    const rotina = await this.prisma.zeladoriaRotina.create({
      data: {
        tenantId,
        diaSemana: dto.diaSemana,
        categoria: dto.categoria.trim().toUpperCase(),
        titulo: dto.titulo.trim(),
        descricao: dto.descricao?.trim() || null,
        ativa: dto.ativa ?? true,
      },
    });

    return {
      id: rotina.id,
      diaSemana: rotina.diaSemana,
      categoria: rotina.categoria,
      titulo: rotina.titulo,
      descricao: rotina.descricao,
      ativa: rotina.ativa,
      createdAt: rotina.createdAt.toISOString(),
      updatedAt: rotina.updatedAt.toISOString(),
    };
  }

  async atualizarRotina(rotinaId: string, dto: UpdateRotinaDto, tenantId: string): Promise<ZeladoriaRotinaOutput> {
    const rotinaAtual = await this.prisma.zeladoriaRotina.findFirst({
      where: { id: rotinaId, tenantId },
    });

    if (!rotinaAtual) {
      throw new NotFoundException('Rotina não encontrada.');
    }

    const rotina = await this.prisma.zeladoriaRotina.update({
      where: { id: rotinaAtual.id },
      data: {
        diaSemana: typeof dto.diaSemana === 'number' ? dto.diaSemana : undefined,
        categoria: typeof dto.categoria === 'string' ? dto.categoria.trim().toUpperCase() : undefined,
        titulo: typeof dto.titulo === 'string' ? dto.titulo.trim() : undefined,
        descricao: typeof dto.descricao === 'string' ? dto.descricao.trim() : undefined,
        ativa: typeof dto.ativa === 'boolean' ? dto.ativa : undefined,
      },
    });

    return {
      id: rotina.id,
      diaSemana: rotina.diaSemana,
      categoria: rotina.categoria,
      titulo: rotina.titulo,
      descricao: rotina.descricao,
      ativa: rotina.ativa,
      createdAt: rotina.createdAt.toISOString(),
      updatedAt: rotina.updatedAt.toISOString(),
    };
  }

  async alternarChecklistItem(checklistItemId: string, executorId: string, tenantId: string) {
    const checklistItem = await this.prisma.zeladoriaChecklistItem.findFirst({
      where: { id: checklistItemId, tenantId },
    });

    if (!checklistItem) {
      throw new NotFoundException('Item de checklist não encontrado.');
    }

    const concluida = !checklistItem.concluida;
    const anexosConclusao = checklistItem.anexosDepois || [];

    if (concluida && anexosConclusao.length === 0) {
      throw new BadRequestException('Anexe uma foto da tarefa concluída antes de marcar a rotina como realizada.');
    }

    const now = new Date();

    const updatedItem = await this.prisma.zeladoriaChecklistItem.update({
      where: { id: checklistItem.id },
      data: {
        concluida,
        concluidaAt: concluida ? now : null,
        concluidaPorId: concluida ? executorId : null,
      },
    });

    const executor = await this.prisma.user.findFirst({
      where: { id: executorId, tenantId },
      select: { nome: true },
    });

    await this.notificacaoService.notificarChecklistAtualizado({
      tenantId,
      checklistItemId: updatedItem.id,
      weekStartAt: updatedItem.weekStartAt.toISOString(),
      categoria: updatedItem.categoria,
      titulo: updatedItem.titulo,
      concluida: updatedItem.concluida,
      atualizadoPorNome: executor?.nome || null,
    });

    return {
      id: updatedItem.id,
      rotinaId: updatedItem.rotinaId,
      weekStartAt: updatedItem.weekStartAt.toISOString(),
      diaSemana: updatedItem.diaSemana,
      categoria: updatedItem.categoria,
      titulo: updatedItem.titulo,
      descricao: updatedItem.descricao,
      concluida: updatedItem.concluida,
      concluidaAt: updatedItem.concluidaAt ? updatedItem.concluidaAt.toISOString() : null,
      concluidaPorId: updatedItem.concluidaPorId,
      concluidaPorNome: executor?.nome || null,
      anexosConclusao,
      updatedAt: updatedItem.updatedAt.toISOString(),
    };
  }

  async atualizarChecklistEvidencias(
    checklistItemId: string,
    executorId: string,
    tenantId: string,
    uploads: UploadGroups = {},
  ) {
    const checklistItem = await this.prisma.zeladoriaChecklistItem.findFirst({
      where: { id: checklistItemId, tenantId },
    });

    if (!checklistItem) {
      throw new NotFoundException('Item de checklist não encontrado.');
    }

    const novosAnexosConclusao = (uploads.anexosConclusao || []).map((file) => `/uploads/zeladoria/${file.filename}`);

    if (novosAnexosConclusao.length === 0) {
      const executor = await this.prisma.user.findFirst({
        where: { id: executorId, tenantId },
        select: { nome: true },
      });

      return this.mapChecklistItemOutput(checklistItem, executor?.nome || null);
    }

    const updatedItem = await this.prisma.zeladoriaChecklistItem.update({
      where: { id: checklistItem.id },
      data: {
        anexosDepois: [...(checklistItem.anexosDepois || []), ...novosAnexosConclusao],
      },
    });

    const executor = await this.prisma.user.findFirst({
      where: { id: executorId, tenantId },
      select: { nome: true },
    });

    await this.notificacaoService.notificarChecklistAtualizado({
      tenantId,
      checklistItemId: updatedItem.id,
      weekStartAt: updatedItem.weekStartAt.toISOString(),
      categoria: updatedItem.categoria,
      titulo: updatedItem.titulo,
      concluida: updatedItem.concluida,
      atualizadoPorNome: executor?.nome || null,
      tipoAtualizacao: 'EVIDENCIAS',
      anexosAntesTotal: 0,
      anexosDepoisTotal: updatedItem.anexosDepois.length,
    });

    return this.mapChecklistItemOutput(updatedItem, executor?.nome || null);
  }

  async update(tarefaId: string, dto: UpdateTarefaDto, tenantId: string) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId, tenantId);

    const data: Prisma.ZeladoriaTarefaUpdateInput = {};
    if (typeof dto.titulo !== 'undefined') data.titulo = dto.titulo;
    if (typeof dto.descricao !== 'undefined') data.descricao = dto.descricao;
    if (typeof dto.local !== 'undefined') data.local = dto.local;
    if (typeof dto.prioridade !== 'undefined') data.prioridade = this.normalizePrioridade(dto.prioridade);
    if (typeof dto.status !== 'undefined') {
      const statusInfo = this.resolveStatusLifecycle(dto.status, tarefaAtual);
      data.status = statusInfo.status;
      data.startedAt = statusInfo.startedAt;
      data.finishedAt = statusInfo.finishedAt;
    }

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data,
    });

    if (dto.enviarPush !== false) {
      await this.publicarAtualizacao(tarefa, 'TAREFA_CRIADA', ['ZELADOR']);
    }
    return tarefa;
  }

  async receber(tarefaId: string, executorId: string, tenantId: string) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId, tenantId);

    if (tarefaAtual.status === 'RECEBIDA') {
      if (tarefaAtual.funcionarioId && tarefaAtual.funcionarioId !== executorId) {
        throw new ForbiddenException('Tarefa já está atribuída para outro zelador.');
      }

      if (!tarefaAtual.funcionarioId) {
        const updated = await this.prisma.zeladoriaTarefa.update({
          where: { id: tarefaAtual.id },
          data: { funcionarioId: executorId },
        });
        await this.publicarAtualizacao(updated, 'TAREFA_RECEBIDA', ['ADMIN', 'SINDICO_PROFISSIONAL']);
        return updated;
      }

      return tarefaAtual;
    }

    if (tarefaAtual.status !== 'CRIADA') {
      throw new BadRequestException('A tarefa precisa estar em status CRIADA para ser recebida.');
    }

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data: {
        status: 'RECEBIDA',
        funcionarioId: executorId,
      },
    });

    await this.publicarAtualizacao(tarefa, 'TAREFA_RECEBIDA', ['ADMIN', 'SINDICO_PROFISSIONAL']);
    return tarefa;
  }

  async iniciar(tarefaId: string, executorId: string, tenantId: string, uploads: UploadGroups = {}) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId, tenantId);
    const novosAnexosAntes = (uploads.anexosAntes || []).map((file) => `/uploads/zeladoria/${file.filename}`);

    if (tarefaAtual.status === 'TRABALHANDO') {
      if (tarefaAtual.funcionarioId === executorId) {
        if (novosAnexosAntes.length === 0) {
          return tarefaAtual;
        }

        const updated = await this.prisma.zeladoriaTarefa.update({
          where: { id: tarefaAtual.id },
          data: {
            anexosAntes: [...(tarefaAtual.anexosAntes || []), ...novosAnexosAntes],
          },
        });
        await this.publicarAtualizacao(updated, 'TAREFA_TRABALHANDO', ['ADMIN', 'SINDICO_PROFISSIONAL']);
        return updated;
      }
      throw new ForbiddenException('Tarefa já está em execução por outro zelador.');
    }

    if (!['CRIADA', 'RECEBIDA'].includes(tarefaAtual.status)) {
      throw new BadRequestException('A tarefa precisa estar aberta para iniciar.');
    }

    if (tarefaAtual.funcionarioId && tarefaAtual.funcionarioId !== executorId) {
      throw new ForbiddenException('Somente o zelador que recebeu pode iniciar a tarefa.');
    }

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data: {
        status: 'TRABALHANDO',
        funcionarioId: executorId,
        anexosAntes: [...(tarefaAtual.anexosAntes || []), ...novosAnexosAntes],
        startedAt: tarefaAtual.startedAt ?? new Date(),
      },
    });

    await this.publicarAtualizacao(tarefa, 'TAREFA_TRABALHANDO', ['ADMIN', 'SINDICO_PROFISSIONAL']);
    return tarefa;
  }

  async finalizar(tarefaId: string, dto: FinalizarTarefaDto, executorId: string, tenantId: string, uploads: UploadGroups = {}) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId, tenantId);

    if (tarefaAtual.status === 'FINALIZADA') {
      return tarefaAtual;
    }

    if (tarefaAtual.status === 'AVALIADA') {
      throw new BadRequestException('A tarefa já foi avaliada.');
    }

    if (tarefaAtual.status !== 'TRABALHANDO') {
      throw new BadRequestException('A tarefa precisa estar em andamento para ser finalizada.');
    }

    if (tarefaAtual.funcionarioId && tarefaAtual.funcionarioId !== executorId) {
      throw new ForbiddenException('Somente o zelador responsável pode finalizar a tarefa.');
    }

    const novosAnexosAntes = (uploads.anexosAntes || []).map((file) => `/uploads/zeladoria/${file.filename}`);
    const novosAnexosDepois = (uploads.anexosDepois || []).map((file) => `/uploads/zeladoria/${file.filename}`);

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data: {
        status: 'FINALIZADA',
        funcionarioId: tarefaAtual.funcionarioId ?? executorId,
        observacaoFinal: dto.observacaoFinal?.trim() || null,
        anexosAntes: [...(tarefaAtual.anexosAntes || []), ...novosAnexosAntes],
        anexosDepois: [...(tarefaAtual.anexosDepois || []), ...novosAnexosDepois],
        startedAt: tarefaAtual.startedAt ?? new Date(),
        finishedAt: new Date(),
      },
    });

    await this.publicarAtualizacao(tarefa, 'TAREFA_FINALIZADA', ['ADMIN', 'SINDICO_PROFISSIONAL']);
    return tarefa;
  }

  async avaliar(tarefaId: string, dto: AvaliarTarefaDto, tenantId: string) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId, tenantId);

    if (tarefaAtual.status !== 'FINALIZADA') {
      throw new BadRequestException('Somente tarefas FINALIZADAS podem ser avaliadas.');
    }

    const comentario = dto.comentario?.trim() || null;
    if (dto.nota === 'BOM' && !comentario) {
      throw new BadRequestException('Comentário é obrigatório quando a nota for BOM.');
    }

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data: {
        status: 'AVALIADA',
        avaliacaoNota: dto.nota,
        avaliacaoComentario: comentario,
        avaliadoAt: new Date(),
      },
    });

    await this.publicarAtualizacao(tarefa, 'TAREFA_AVALIADA', ['ZELADOR']);
    return tarefa;
  }

  private async getTarefaOrFail(tarefaId: string, tenantId: string) {
    const tarefa = await this.prisma.zeladoriaTarefa.findFirst({
      where: { id: tarefaId, tenantId },
    });

    if (!tarefa) {
      throw new NotFoundException('Tarefa não encontrada');
    }

    return tarefa;
  }

  private normalizePrioridade(prioridade?: string | null): PrioridadeTarefa {
    const value = (prioridade || 'MEDIA').trim().toUpperCase();
    return value === 'BAIXA' || value === 'ALTA' ? value : 'MEDIA';
  }

  private buildStatusFilter(status: string): Prisma.StringFilter | string {
    const normalized = status.trim().toUpperCase();

    if (normalized === 'ABERTA') {
      return { in: ['CRIADA', 'RECEBIDA'] };
    }

    if (normalized === 'EM_ANDAMENTO') {
      return 'TRABALHANDO';
    }

    if (normalized === 'CONCLUIDO') {
      return { in: ['FINALIZADA', 'AVALIADA'] };
    }

    return normalized;
  }

  private resolveStatusLifecycle(status?: StatusTarefaInput | null, currentTask?: { startedAt?: Date | null; finishedAt?: Date | null }) {
    const normalized = (status || 'ABERTA').trim().toUpperCase();
    const now = new Date();

    if (normalized === 'EM_ANDAMENTO' || normalized === 'TRABALHANDO') {
      return {
        status: 'TRABALHANDO',
        startedAt: currentTask?.startedAt ?? now,
        finishedAt: null,
      };
    }

    if (normalized === 'CONCLUIDO' || normalized === 'FINALIZADA' || normalized === 'AVALIADA') {
      return {
        status: 'FINALIZADA',
        startedAt: currentTask?.startedAt ?? now,
        finishedAt: currentTask?.finishedAt ?? now,
      };
    }

    return {
      status: normalized === 'RECEBIDA' ? 'RECEBIDA' : 'CRIADA',
      startedAt: null,
      finishedAt: null,
    };
  }

  private async ensureChecklistSemanal(tenantId: string, weekStartAt: Date) {
    const rotinas = await this.prisma.zeladoriaRotina.findMany({
      where: { tenantId, ativa: true },
      orderBy: [{ diaSemana: 'asc' }, { categoria: 'asc' }, { titulo: 'asc' }],
    });

    const checklistBase = (rotinas.length > 0 ? rotinas : CHECKLIST_SEMANAL_TEMPLATE).map((item) => ({
      tenantId,
      rotinaId: 'id' in item ? item.id : null,
      weekStartAt,
      diaSemana: item.diaSemana,
      categoria: item.categoria,
      titulo: item.titulo,
      descricao: item.descricao ?? null,
      concluida: false,
    }));

    await this.prisma.zeladoriaChecklistItem.createMany({
      data: checklistBase,
      skipDuplicates: true,
    });
  }

  private mapChecklistItemOutput(
    item: {
      id: string;
      rotinaId: string | null;
      weekStartAt: Date;
      diaSemana: number;
      categoria: string;
      titulo: string;
      descricao: string | null;
      concluida: boolean;
      concluidaAt: Date | null;
      concluidaPorId: string | null;
      anexosDepois: string[];
      updatedAt: Date;
    },
    concluidaPorNome: string | null,
  ): ZeladoriaChecklistItemOutput {
    return {
      id: item.id,
      rotinaId: item.rotinaId,
      weekStartAt: item.weekStartAt.toISOString(),
      diaSemana: item.diaSemana,
      categoria: item.categoria,
      titulo: item.titulo,
      descricao: item.descricao,
      concluida: item.concluida,
      concluidaAt: item.concluidaAt ? item.concluidaAt.toISOString() : null,
      concluidaPorId: item.concluidaPorId,
      concluidaPorNome,
      anexosConclusao: item.anexosDepois || [],
      updatedAt: item.updatedAt.toISOString(),
    };
  }

  private resolveWeekStart(weekStartInput?: string): Date {
    const baseDate = weekStartInput ? new Date(weekStartInput) : new Date();
    if (Number.isNaN(baseDate.getTime())) {
      throw new BadRequestException('Data da semana inválida.');
    }

    const start = new Date(baseDate);
    start.setHours(0, 0, 0, 0);

    const currentDay = start.getDay();
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    start.setDate(start.getDate() + diffToMonday);
    start.setHours(0, 0, 0, 0);

    return start;
  }

  private resolveWeekEnd(weekStartAt: Date): Date {
    const end = new Date(weekStartAt);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
  }

  private parseOptionalDate(value: string | undefined, invalidMessage: string): Date | null {
    if (!value) return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(invalidMessage);
    }
    return parsed;
  }

  private buildPrestadorComunicado(
    tarefa: {
      id: string;
      titulo: string;
      local: string | null;
      empresaNome: string | null;
      responsavelNome: string | null;
      servicoNome: string | null;
      previstoInicioAt: Date | null;
    },
  ) {
    const servico = tarefa.servicoNome || tarefa.titulo;
    const local = tarefa.local || 'Não informado';
    const empresa = tarefa.empresaNome || 'Não informado';
    const responsavel = tarefa.responsavelNome || 'Não informado';
    const servicoAgendado = tarefa.previstoInicioAt
      ? tarefa.previstoInicioAt.toLocaleString('pt-BR')
      : 'Não informado';

    const titulo = `Aviso de manutenção: ${servico}`;
    const conteudo = [
      'Comunicado automático de acompanhamento de prestador.',
      `Serviço: ${servico}`,
      `Empresa: ${empresa}`,
      `Responsável: ${responsavel}`,
      `Local da tarefa: ${local}`,
      `Serviço agendado: ${servicoAgendado}`,
      `Referência da tarefa: ${tarefa.id}`,
    ].join('\n');

    return {
      titulo,
      conteudo,
      tipo: 'MANUTENCAO' as const,
    };
  }

  private async publicarAtualizacao(
    tarefa: { id: string; tenantId: string; status: string; local?: string | null },
    evento: ZeladoriaEvento,
    targetRoles: Array<'ADMIN' | 'SINDICO_PROFISSIONAL' | 'ZELADOR'>,
  ): Promise<void> {
    const status = tarefa.status as ZeladoriaStatus;

    this.gateway.emitTarefaAtualizada({
      tenantId: tarefa.tenantId,
      id: tarefa.id,
      status,
    });

    await this.notificacaoService.notificarAtualizacaoTarefa({
      tenantId: tarefa.tenantId,
      tarefaId: tarefa.id,
      status,
      local: tarefa.local ?? null,
      evento,
      targetRoles,
    });
  }

  private startRetentionWorker() {
    const intervalMinutes = Number(process.env.ZELADORIA_RETENTION_SWEEP_INTERVAL_MINUTES || 360);
    const intervalMs = Math.max(1, intervalMinutes) * 60 * 1000;

    this.retentionInterval = setInterval(() => {
      void this.cleanupExpiredData();
    }, intervalMs);
  }

  private async cleanupExpiredData() {
    const retentionDays = Number(process.env.ZELADORIA_RETENTION_DAYS || 30);
    const cutoff = new Date(Date.now() - Math.max(1, retentionDays) * 24 * 60 * 60 * 1000);

    const tarefasExpiradas = await this.prisma.zeladoriaTarefa.findMany({
      where: {
        status: { in: ['FINALIZADA', 'AVALIADA'] },
        updatedAt: { lt: cutoff },
      },
      select: {
        id: true,
        anexosAntes: true,
        anexosDepois: true,
      },
    });

    for (const tarefa of tarefasExpiradas) {
      const arquivos = [...(tarefa.anexosAntes || []), ...(tarefa.anexosDepois || [])];
      for (const url of arquivos) {
        const filePath = this.resolveUploadedFilePath(url);
        if (filePath && fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch (error) {
            this.logger.warn(`Falha ao remover mídia expirada ${filePath}: ${String(error)}`);
          }
        }
      }
    }

    const result = await this.prisma.$transaction([
      this.prisma.notificacaoPush.deleteMany({
        where: {
          createdAt: { lt: cutoff },
        },
      }),
      this.prisma.zeladoriaTarefa.deleteMany({
        where: {
          status: { in: ['FINALIZADA', 'AVALIADA'] },
          updatedAt: { lt: cutoff },
        },
      }),
    ]);

    if (result[0].count > 0 || result[1].count > 0) {
      this.logger.log(
        `Retenção aplicada (${retentionDays} dias): notificações removidas=${result[0].count}, tarefas removidas=${result[1].count}`,
      );
    }
  }

  private isRetentionEnabled(): boolean {
    const explicit = (process.env.ZELADORIA_RETENTION_ENABLED || '').trim().toLowerCase();
    if (explicit === 'true') return true;
    if (explicit === 'false') return false;

    const nodeEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
    return nodeEnv !== 'test';
  }

  private resolveUploadedFilePath(url: string): string | null {
    if (!url || !url.startsWith('/uploads/zeladoria/')) return null;

    const fileName = url.replace('/uploads/zeladoria/', '');
    if (!fileName) return null;

    const uploadsDir = process.env.ZELADORIA_UPLOAD_DIR || 'uploads/zeladoria';
    return join(process.cwd(), uploadsDir, fileName);
  }
}
