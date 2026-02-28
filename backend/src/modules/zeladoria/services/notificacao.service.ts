import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { ZeladoriaGateway, ZeladoriaStatus } from '../gateways/zeladoria.gateway';

type ZeladoriaEvento =
  | 'TAREFA_CRIADA'
  | 'TAREFA_RECEBIDA'
  | 'TAREFA_TRABALHANDO'
  | 'TAREFA_FINALIZADA'
  | 'TAREFA_AVALIADA';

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
    targetRoles: Array<'ADMIN' | 'ZELADOR'>;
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
      default:
        return 'Atualização de tarefa';
    }
  }

  private resolveMensagem(tarefaId: string, status: ZeladoriaStatus, local?: string | null): string {
    const localLabel = local?.trim() ? ` no local ${local}` : '';
    return `Tarefa ${tarefaId} atualizada para ${status}${localLabel}.`;
  }
}
