import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { OuvidoriaEvento, OuvidoriaGateway, OuvidoriaRole } from '../gateways/ouvidoria.gateway';

interface OuvidoriaResumo {
  id: string;
  tipo: string;
  assunto: string;
  status: string;
}

@Injectable()
export class NotificacaoOuvidoriaService {
  private readonly logger = new Logger(NotificacaoOuvidoriaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: OuvidoriaGateway,
  ) {}

  async notificarSolicitacaoCriada(input: {
    tenantId: string;
    solicitacao: OuvidoriaResumo;
    criadorRole: Extract<OuvidoriaRole, 'MORADOR' | 'ZELADOR'>;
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
          modulo: 'OUVIDORIA',
          evento: 'SOLICITACAO_CRIADA',
          titulo: this.resolveTitulo('SOLICITACAO_CRIADA', input.criadorRole),
          mensagem: this.resolveMensagem('SOLICITACAO_CRIADA', input.solicitacao),
          payload: this.resolvePayload(input.solicitacao, 'SOLICITACAO_CRIADA'),
        })),
      });
    }

    this.gateway.emitEvento({
      tenantId: input.tenantId,
      targetRoles: ['ADMIN', 'SINDICO_PROFISSIONAL'],
      solicitacaoId: input.solicitacao.id,
      tipo: input.solicitacao.tipo,
      status: input.solicitacao.status,
      evento: 'SOLICITACAO_CRIADA',
      timestamp: new Date().toISOString(),
    });

    this.logger.log(
      `Notificação de solicitação criada enviada para perfis administrativos (solicitação ${input.solicitacao.id}).`,
    );
  }

  async notificarSolicitacaoRespondida(input: {
    tenantId: string;
    solicitacao: OuvidoriaResumo;
    targetUserId: string;
    targetRole: Extract<OuvidoriaRole, 'MORADOR' | 'ZELADOR'>;
  }): Promise<void> {
    await this.prisma.notificacaoPush.create({
      data: {
        tenantId: input.tenantId,
        userId: input.targetUserId,
        modulo: 'OUVIDORIA',
        evento: 'SOLICITACAO_RESPONDIDA',
        titulo: this.resolveTitulo('SOLICITACAO_RESPONDIDA', input.targetRole),
        mensagem: this.resolveMensagem('SOLICITACAO_RESPONDIDA', input.solicitacao),
        payload: this.resolvePayload(input.solicitacao, 'SOLICITACAO_RESPONDIDA'),
      },
    });

    this.gateway.emitEvento({
      tenantId: input.tenantId,
      targetRoles: [input.targetRole],
      targetUserId: input.targetUserId,
      solicitacaoId: input.solicitacao.id,
      tipo: input.solicitacao.tipo,
      status: input.solicitacao.status,
      evento: 'SOLICITACAO_RESPONDIDA',
      timestamp: new Date().toISOString(),
    });

    this.gateway.emitEvento({
      tenantId: input.tenantId,
      targetRoles: ['ADMIN', 'SINDICO_PROFISSIONAL'],
      solicitacaoId: input.solicitacao.id,
      tipo: input.solicitacao.tipo,
      status: input.solicitacao.status,
      evento: 'SOLICITACAO_RESPONDIDA',
      timestamp: new Date().toISOString(),
    });

    this.logger.log(
      `Notificação de solicitação respondida enviada para ${input.targetRole} (solicitação ${input.solicitacao.id}).`,
    );
  }

  private resolveTitulo(evento: OuvidoriaEvento, role: OuvidoriaRole): string {
    if (evento === 'SOLICITACAO_CRIADA') {
      return role === 'ZELADOR'
        ? 'Nova solicitação do zelador'
        : 'Nova mensagem de ouvidoria';
    }
    return role === 'ZELADOR'
      ? 'Resposta para solicitação do zelador'
      : 'Resposta da administração';
  }

  private resolveMensagem(evento: OuvidoriaEvento, solicitacao: OuvidoriaResumo): string {
    if (evento === 'SOLICITACAO_CRIADA') {
      return `Nova solicitação (${solicitacao.tipo}) recebida: ${solicitacao.assunto}.`;
    }
    return `Solicitação (${solicitacao.tipo}) respondida: ${solicitacao.assunto}.`;
  }

  private resolvePayload(solicitacao: OuvidoriaResumo, evento: OuvidoriaEvento) {
    return {
      solicitacaoId: solicitacao.id,
      tipo: solicitacao.tipo,
      status: solicitacao.status,
      evento,
      timestamp: new Date().toISOString(),
    };
  }
}
