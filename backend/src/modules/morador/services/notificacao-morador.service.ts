import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

type MoradorAvisoEvento = 'AVISO_CRIADO' | 'AVISO_ATUALIZADO' | 'AVISO_STATUS';

@Injectable()
export class NotificacaoMoradorService {
  private readonly logger = new Logger(NotificacaoMoradorService.name);

  constructor(private readonly prisma: PrismaService) {}

  async notificarMudancaAviso(input: {
    tenantId: string;
    avisoId: string;
    titulo: string;
    tipo: string;
    status: string;
    action: 'created' | 'updated' | 'status_changed';
    actorRole: string;
  }): Promise<void> {
    const { tenantId, avisoId, titulo, tipo, status, action, actorRole } = input;
    const shouldNotifyResidentsOnly = action === 'created' && actorRole === 'MORADOR';
    const recipients = await this.prisma.user.findMany({
      where: {
        tenantId,
        role: shouldNotifyResidentsOnly ? 'MORADOR' : { in: ['ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR'] },
      },
      select: { id: true },
    });

    if (!recipients.length) {
      return;
    }

    const evento = this.resolveEvento(action);
    await this.prisma.notificacaoPush.createMany({
      data: recipients.map((user) => ({
        tenantId: input.tenantId,
        userId: user.id,
        modulo: 'MORADOR',
        evento,
        titulo: this.resolveTitulo(action),
        mensagem: this.resolveMensagem({ titulo, tipo, status, action }),
        payload: {
          avisoId,
          titulo,
          tipo,
          status,
          evento,
          timestamp: new Date().toISOString(),
        },
      })),
    });

    this.logger.log(
      `Push ${evento} persistido para aviso ${avisoId} (tenant ${tenantId}, status ${status}, recipients=${recipients.length})`,
    );
  }

  private resolveEvento(action: 'created' | 'updated' | 'status_changed'): MoradorAvisoEvento {
    if (action === 'created') return 'AVISO_CRIADO';
    if (action === 'updated') return 'AVISO_ATUALIZADO';
    return 'AVISO_STATUS';
  }

  private resolveTitulo(action: 'created' | 'updated' | 'status_changed') {
    if (action === 'created') return 'Novo aviso de morador';
    if (action === 'updated') return 'Aviso de morador atualizado';
    return 'Status de aviso atualizado';
  }

  private resolveMensagem(input: {
    titulo: string;
    tipo: string;
    status: string;
    action: 'created' | 'updated' | 'status_changed';
  }) {
    if (input.action === 'created') {
      return `Novo aviso (${input.tipo}): ${input.titulo}.`;
    }

    if (input.action === 'updated') {
      return `O aviso (${input.tipo}) ${input.titulo} recebeu atualização.`;
    }

    return `O aviso (${input.tipo}) ${input.titulo} está com status ${input.status}.`;
  }
}
