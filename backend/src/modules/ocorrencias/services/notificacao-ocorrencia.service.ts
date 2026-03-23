import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { OcorrenciaEvento, OcorrenciaGateway } from '../gateways/ocorrencia.gateway';

type OcorrenciaResumo = {
  id: string;
  titulo: string;
  local: string;
  status: string;
  moradorId: string;
};

@Injectable()
export class NotificacaoOcorrenciaService {
  private readonly logger = new Logger(NotificacaoOcorrenciaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: OcorrenciaGateway,
  ) {}

  async notificarOcorrenciaCriada(input: {
    tenantId: string;
    ocorrencia: OcorrenciaResumo;
  }): Promise<void> {
    const recipients = await this.prisma.user.findMany({
      where: {
        tenantId: input.tenantId,
        role: { in: ['ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR'] },
      },
      select: { id: true },
    });

    if (recipients.length > 0) {
      await this.prisma.notificacaoPush.createMany({
        data: recipients.map((user) => ({
          tenantId: input.tenantId,
          userId: user.id,
          modulo: 'OCORRENCIAS',
          evento: 'OCORRENCIA_CRIADA',
          titulo: this.resolveTitulo('OCORRENCIA_CRIADA'),
          mensagem: this.resolveMensagem('OCORRENCIA_CRIADA', input.ocorrencia),
          payload: this.resolvePayload('OCORRENCIA_CRIADA', input.ocorrencia),
        })),
      });
    }

    this.gateway.emitEvento({
      tenantId: input.tenantId,
      targetRoles: ['ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR'],
      ocorrenciaId: input.ocorrencia.id,
      titulo: input.ocorrencia.titulo,
      status: input.ocorrencia.status,
      local: input.ocorrencia.local,
      evento: 'OCORRENCIA_CRIADA',
      timestamp: new Date().toISOString(),
    });

    this.logger.log(`Push OCORRENCIA_CRIADA emitido para ocorrência ${input.ocorrencia.id}`);
  }

  async notificarStatusAtualizado(input: {
    tenantId: string;
    ocorrencia: OcorrenciaResumo;
  }): Promise<void> {
    const teamRecipients = await this.prisma.user.findMany({
      where: {
        tenantId: input.tenantId,
        role: { in: ['ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR'] },
      },
      select: { id: true },
    });

    if (teamRecipients.length > 0) {
      await this.prisma.notificacaoPush.createMany({
        data: teamRecipients.map((user) => ({
          tenantId: input.tenantId,
          userId: user.id,
          modulo: 'OCORRENCIAS',
          evento: 'OCORRENCIA_STATUS_ATUALIZADO',
          titulo: this.resolveTitulo('OCORRENCIA_STATUS_ATUALIZADO'),
          mensagem: this.resolveMensagem('OCORRENCIA_STATUS_ATUALIZADO', input.ocorrencia),
          payload: this.resolvePayload('OCORRENCIA_STATUS_ATUALIZADO', input.ocorrencia),
        })),
      });
    }

    await this.prisma.notificacaoPush.create({
      data: {
        tenantId: input.tenantId,
        userId: input.ocorrencia.moradorId,
        modulo: 'OCORRENCIAS',
        evento: 'OCORRENCIA_STATUS_ATUALIZADO',
        titulo: 'Sua ocorrência foi atualizada',
        mensagem: this.resolveMensagem('OCORRENCIA_STATUS_ATUALIZADO', input.ocorrencia),
        payload: this.resolvePayload('OCORRENCIA_STATUS_ATUALIZADO', input.ocorrencia),
      },
    });

    this.gateway.emitEvento({
      tenantId: input.tenantId,
      targetRoles: ['ADMIN', 'SINDICO_PROFISSIONAL', 'ZELADOR'],
      ocorrenciaId: input.ocorrencia.id,
      titulo: input.ocorrencia.titulo,
      status: input.ocorrencia.status,
      local: input.ocorrencia.local,
      evento: 'OCORRENCIA_STATUS_ATUALIZADO',
      timestamp: new Date().toISOString(),
    });

    this.gateway.emitEvento({
      tenantId: input.tenantId,
      targetRoles: ['MORADOR'],
      targetUserId: input.ocorrencia.moradorId,
      ocorrenciaId: input.ocorrencia.id,
      titulo: input.ocorrencia.titulo,
      status: input.ocorrencia.status,
      local: input.ocorrencia.local,
      evento: 'OCORRENCIA_STATUS_ATUALIZADO',
      timestamp: new Date().toISOString(),
    });

    this.logger.log(`Push OCORRENCIA_STATUS_ATUALIZADO emitido para ocorrência ${input.ocorrencia.id}`);
  }

  private resolveTitulo(evento: OcorrenciaEvento): string {
    if (evento === 'OCORRENCIA_CRIADA') {
      return 'Nova ocorrência registrada';
    }

    return 'Ocorrência atualizada';
  }

  private resolveMensagem(evento: OcorrenciaEvento, ocorrencia: OcorrenciaResumo): string {
    if (evento === 'OCORRENCIA_CRIADA') {
      return `Ocorrência em ${ocorrencia.local}: ${ocorrencia.titulo}.`;
    }

    return `Ocorrência ${ocorrencia.id} atualizada para ${ocorrencia.status} (${ocorrencia.local}).`;
  }

  private resolvePayload(evento: OcorrenciaEvento, ocorrencia: OcorrenciaResumo) {
    return {
      ocorrenciaId: ocorrencia.id,
      titulo: ocorrencia.titulo,
      status: ocorrencia.status,
      local: ocorrencia.local,
      evento,
      timestamp: new Date().toISOString(),
    };
  }
}
