import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class NotificacaoMoradorService {
  private readonly logger = new Logger(NotificacaoMoradorService.name);

  constructor(private readonly prisma: PrismaService) {}

  async notificarTodosUsuarios(avisoId: string, status: string, tenantId: string): Promise<void> {
    const recipients = await this.prisma.user.findMany({
      where: {
        tenantId,
        role: { in: ['ADMIN', 'MORADOR'] },
      },
      select: { id: true },
    });

    if (!recipients.length) {
      return;
    }

    await this.prisma.notificacaoPush.createMany({
      data: recipients.map((user) => ({
        tenantId,
        userId: user.id,
        modulo: 'MORADOR',
        evento: 'AVISO_STATUS',
        titulo: 'Atualização de aviso de morador',
        mensagem: `Aviso ${avisoId} atualizado para status ${status}`,
      })),
    });

    this.logger.log(`Push persistido para aviso ${avisoId} (tenant ${tenantId}, status ${status})`);
  }
}
