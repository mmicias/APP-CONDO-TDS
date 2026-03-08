import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { ZeladoriaGateway, ZeladoriaStatus } from '../gateways/zeladoria.gateway';

type ZeladoriaEvento =
  | 'TAREFA_CRIADA'
  | 'TAREFA_RECEBIDA'
  | 'TAREFA_TRABALHANDO'
  | 'TAREFA_FINALIZADA'
  | 'TAREFA_AVALIADA'
  | 'CHECKLIST_ATUALIZADO';

@Injectable()
export class NotificacaoService {
  private readonly logger = new Logger(NotificacaoService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: ZeladoriaGateway,
  ) {}

  async notificarAtualizacaoTarefa(input: {
    tenantId: string;
    tarefaId: string;
    status: ZeladoriaStatus;
    local?: string | null;
    evento: ZeladoriaEvento;
    targetRoles: Array<'ADMIN' | 'SINDICO_PROFISSIONAL' | 'ZELADOR'>;
  }): Promise<void> {
    const recipients = await this.prisma.user.findMany({
      where: {
        tenantId: input.tenantId,
        role: { in: input.targetRoles },
      },
      select: { id: true },
    });

    if (recipients.length > 0) {
      await this.prisma.notificacaoPush.createMany({
        data: recipients.map((user) => ({
          tenantId: input.tenantId,
          userId: user.id,
          modulo: 'ZELADORIA',
          evento: input.evento,
          titulo: this.resolveTitulo(input.evento),
          mensagem: this.resolveMensagem(input.tarefaId, input.status, input.local),
          payload: {
            tarefaId: input.tarefaId,
            status: input.status,
            local: input.local || null,
            timestamp: new Date().toISOString(),
            tenantId: input.tenantId,
          },
        })),
      });
    }

    this.gateway.emitNotificacao({
      tenantId: input.tenantId,
      targetRoles: input.targetRoles,
      tarefaId: input.tarefaId,
      status: input.status,
      local: input.local || null,
      evento: input.evento,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(`Push zeladoria ${input.evento} emitido para tarefa ${input.tarefaId} (${input.status})`);
  }

  async notificarChecklistAtualizado(input: {
    tenantId: string;
    checklistItemId: string;
    weekStartAt: string;
    categoria: string;
    titulo: string;
    concluida: boolean;
    atualizadoPorNome: string | null;
    tipoAtualizacao?: 'STATUS' | 'EVIDENCIAS';
    anexosAntesTotal?: number;
    anexosDepoisTotal?: number;
  }): Promise<void> {
    const recipients = await this.prisma.user.findMany({
      where: {
        tenantId: input.tenantId,
        role: { in: ['ADMIN', 'SINDICO_PROFISSIONAL'] },
      },
      select: { id: true },
    });

    if (recipients.length > 0) {
      await this.prisma.notificacaoPush.createMany({
        data: recipients.map((user) => ({
          tenantId: input.tenantId,
          userId: user.id,
          modulo: 'ZELADORIA',
          evento: 'CHECKLIST_ATUALIZADO',
          titulo: 'Checklist diário atualizado',
          mensagem: this.resolveMensagemChecklist(input),
          payload: {
            checklistItemId: input.checklistItemId,
            weekStartAt: input.weekStartAt,
            categoria: input.categoria,
            titulo: input.titulo,
            concluida: input.concluida,
            atualizadoPorNome: input.atualizadoPorNome,
            tipoAtualizacao: input.tipoAtualizacao || 'STATUS',
            anexosAntesTotal: input.anexosAntesTotal ?? 0,
            anexosDepoisTotal: input.anexosDepoisTotal ?? 0,
            timestamp: new Date().toISOString(),
          },
        })),
      });
    }

    this.gateway.emitChecklistAtualizado({
      tenantId: input.tenantId,
      targetRoles: ['ADMIN', 'SINDICO_PROFISSIONAL'],
      checklistItemId: input.checklistItemId,
      weekStartAt: input.weekStartAt,
      categoria: input.categoria,
      titulo: input.titulo,
      concluida: input.concluida,
      atualizadoPorNome: input.atualizadoPorNome,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(`Push zeladoria CHECKLIST_ATUALIZADO emitido para item ${input.checklistItemId}`);
  }

  private resolveTitulo(evento: ZeladoriaEvento): string {
    switch (evento) {
      case 'TAREFA_CRIADA':
        return 'Nova tarefa de zeladoria';
      case 'TAREFA_RECEBIDA':
        return 'Tarefa recebida pelo zelador';
      case 'TAREFA_TRABALHANDO':
        return 'Tarefa em execução';
      case 'TAREFA_FINALIZADA':
        return 'Tarefa finalizada pelo zelador';
      case 'TAREFA_AVALIADA':
        return 'Tarefa avaliada pelo síndico';
      case 'CHECKLIST_ATUALIZADO':
        return 'Checklist diário atualizado';
      default:
        return 'Atualização de tarefa';
    }
  }

  private resolveMensagem(tarefaId: string, status: ZeladoriaStatus, local?: string | null): string {
    const statusLabel = this.resolveStatusLabel(status);
    const localLabel = local?.trim() ? ` no local ${local}` : '';
    return `Tarefa ${tarefaId} atualizada para ${statusLabel}${localLabel}.`;
  }

  private resolveStatusLabel(status: ZeladoriaStatus): string {
    switch (status) {
      case 'CRIADA':
      case 'RECEBIDA':
        return 'Aberta';
      case 'TRABALHANDO':
        return 'Em andamento';
      case 'FINALIZADA':
      case 'AVALIADA':
        return 'Concluída';
      default:
        return status;
    }
  }

  private resolveMensagemChecklist(input: {
    categoria: string;
    titulo: string;
    concluida: boolean;
    atualizadoPorNome: string | null;
    tipoAtualizacao?: 'STATUS' | 'EVIDENCIAS';
    anexosAntesTotal?: number;
    anexosDepoisTotal?: number;
  }): string {
    if (input.tipoAtualizacao === 'EVIDENCIAS') {
      const autor = input.atualizadoPorNome ? ` por ${input.atualizadoPorNome}` : '';
      return `${input.categoria}: ${input.titulo} recebeu evidências${autor}. Antes: ${input.anexosAntesTotal ?? 0}, depois: ${input.anexosDepoisTotal ?? 0}.`;
    }

    const autor = input.atualizadoPorNome ? ` por ${input.atualizadoPorNome}` : '';
    const status = input.concluida ? 'concluída' : 'reaberta';
    return `${input.categoria}: ${input.titulo} foi ${status}${autor}.`;
  }
}
