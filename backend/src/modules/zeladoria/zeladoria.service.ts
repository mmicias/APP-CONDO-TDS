import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateTarefaDto } from './dto/create-tarefa.dto';
import { FinalizarTarefaDto } from './dto/finalizar-tarefa.dto';
import { IniciarTarefaDto } from './dto/iniciar-tarefa.dto';
import { ListTarefasDto } from './dto/list-tarefas.dto';
import { UpdateTarefaDto } from './dto/update-tarefa.dto';
import { ZeladoriaGateway } from './gateways/zeladoria.gateway';
import { NotificacaoService } from './services/notificacao.service';
import { PrismaService } from '../../database/prisma.service';

type StatusTarefa = 'PENDENTE' | 'EM_ANDAMENTO' | 'FINALIZADA';

@Injectable()
export class ZeladoriaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: ZeladoriaGateway,
    private readonly notificacaoService: NotificacaoService,
  ) {}

  async create(dto: CreateTarefaDto) {
    const tarefa = await this.prisma.zeladoriaTarefa.create({
      data: {
        titulo: dto.titulo,
        descricao: dto.descricao,
        local: dto.local,
        status: 'PENDENTE',
      },
    });

    await this.publicarAtualizacao(tarefa.id, tarefa.status as StatusTarefa);
    return tarefa;
  }

  async findAll(filters: ListTarefasDto) {
    const where: Prisma.ZeladoriaTarefaWhereInput = {};
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'createdAt';
    const sortOrder = filters.sortOrder ?? 'desc';

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.funcionarioId) {
      where.funcionarioId = filters.funcionarioId;
    }

    if (filters.q) {
      where.OR = [
        { titulo: { contains: filters.q, mode: 'insensitive' } },
        { descricao: { contains: filters.q, mode: 'insensitive' } },
        { local: { contains: filters.q, mode: 'insensitive' } },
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

  async update(tarefaId: string, dto: UpdateTarefaDto) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId);

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data: dto,
    });

    await this.publicarAtualizacao(tarefa.id, tarefa.status as StatusTarefa);
    return tarefa;
  }

  async iniciar(tarefaId: string, dto: IniciarTarefaDto) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId);

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data: {
        status: 'EM_ANDAMENTO',
        funcionarioId: dto.funcionarioId,
        startedAt: new Date(),
      },
    });

    await this.publicarAtualizacao(tarefa.id, tarefa.status as StatusTarefa);
    return tarefa;
  }

  async finalizar(tarefaId: string, dto: FinalizarTarefaDto) {
    const tarefaAtual = await this.getTarefaOrFail(tarefaId);

    const tarefa = await this.prisma.zeladoriaTarefa.update({
      where: { id: tarefaAtual.id },
      data: {
        status: 'FINALIZADA',
        observacaoFinal: dto.observacaoFinal,
        finishedAt: new Date(),
      },
    });

    await this.publicarAtualizacao(tarefa.id, tarefa.status as StatusTarefa);
    return tarefa;
  }

  private async getTarefaOrFail(tarefaId: string) {
    const tarefa = await this.prisma.zeladoriaTarefa.findUnique({
      where: { id: tarefaId },
    });

    if (!tarefa) {
      throw new NotFoundException('Tarefa não encontrada');
    }

    return tarefa;
  }

  private async publicarAtualizacao(tarefaId: string, status: StatusTarefa): Promise<void> {
    this.gateway.emitTarefaAtualizada({
      id: tarefaId,
      status,
    });
    await this.notificacaoService.notificarAtualizacaoTarefa(tarefaId, status);
  }
}
