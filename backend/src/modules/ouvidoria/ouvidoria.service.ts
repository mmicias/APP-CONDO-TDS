import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';
import { NotificacaoOuvidoriaService } from './services/notificacao-ouvidoria.service';
import { OuvidoriaRole } from './gateways/ouvidoria.gateway';

const TIPO_SOLICITACAO_ZELADOR = 'SOLICITACAO_ZELADOR';

@Injectable()
export class OuvidoriaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificacaoService: NotificacaoOuvidoriaService,
  ) {}

  async create(dto: CreateOuvidoriaDto, requesterId: string, tenantId: string, requesterRole: OuvidoriaRole) {
    if (!requesterId) {
      throw new BadRequestException('ID do usuário não encontrado no token.');
    }

    const normalizedRole = requesterRole.toUpperCase() as OuvidoriaRole;
    if (!['ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR', 'ZELADOR'].includes(normalizedRole)) {
      throw new BadRequestException('Perfil inválido para abrir solicitação de ouvidoria.');
    }

    const assunto = dto.assunto.trim();
    const mensagem = dto.mensagem.trim();
    const tipo = dto.tipo.trim().toUpperCase();
    if (!assunto || !mensagem || !tipo) {
      throw new BadRequestException('Assunto, mensagem e tipo são obrigatórios.');
    }

    const created = await this.prisma.ouvidoria.create({
      data: {
        tenantId,
        assunto,
        mensagem,
        tipo,
        moradorId: requesterId,
        status: 'PENDENTE',
      },
    });

    if (normalizedRole === 'MORADOR' || normalizedRole === 'ZELADOR') {
      await this.notificacaoService.notificarSolicitacaoCriada({
        tenantId,
        solicitacao: {
          id: created.id,
          tipo: created.tipo,
          assunto: created.assunto,
          status: created.status,
        },
        criadorRole: normalizedRole,
      });
    }

    return created;
  }

  async findAll(tenantId: string) {
    return this.prisma.ouvidoria.findMany({
      where: { tenantId },
      include: {
        morador: {
          select: { id: true, nome: true, apto: true, bloco: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByMorador(moradorId: string, tenantId: string) {
    return this.prisma.ouvidoria.findMany({
      where: { moradorId, tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listOuvidoriaMoradores(tenantId: string, role: string, userId: string) {
    const normalizedRole = role.toUpperCase();

    if (normalizedRole === 'ADMIN' || normalizedRole === 'SINDICO_PROFISSIONAL') {
      return this.prisma.ouvidoria.findMany({
        where: {
          tenantId,
          tipo: { not: TIPO_SOLICITACAO_ZELADOR },
        },
        include: {
          morador: {
            select: { id: true, nome: true, apto: true, bloco: true, role: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return this.prisma.ouvidoria.findMany({
      where: {
        tenantId,
        moradorId: userId,
        tipo: { not: TIPO_SOLICITACAO_ZELADOR },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listSolicitacoesZelador(tenantId: string, role: string, userId: string) {
    const normalizedRole = role.toUpperCase();

    return this.prisma.ouvidoria.findMany({
      where: {
        tenantId,
        tipo: TIPO_SOLICITACAO_ZELADOR,
        ...(normalizedRole === 'ZELADOR' ? { moradorId: userId } : {}),
      },
      include: {
        morador: {
          select: { id: true, nome: true, apto: true, bloco: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createOuvidoriaMorador(dto: CreateOuvidoriaDto, userId: string, tenantId: string) {
    const tipo = String(dto.tipo || '').trim().toUpperCase();
    if (tipo === TIPO_SOLICITACAO_ZELADOR) {
      throw new BadRequestException('Tipo inválido para ouvidoria de moradores.');
    }

    return this.create(
      {
        assunto: dto.assunto,
        mensagem: dto.mensagem,
        tipo,
      },
      userId,
      tenantId,
      'MORADOR',
    );
  }

  async createSolicitacaoZelador(dto: CreateOuvidoriaDto, userId: string, tenantId: string) {
    return this.create(
      {
        assunto: dto.assunto,
        mensagem: dto.mensagem,
        tipo: TIPO_SOLICITACAO_ZELADOR,
      },
      userId,
      tenantId,
      'ZELADOR',
    );
  }

  async responderOuvidoriaMorador(id: string, respostaAdmin: string, tenantId: string) {
    return this.responder(id, respostaAdmin, tenantId, {
      excludeTipo: TIPO_SOLICITACAO_ZELADOR,
    });
  }

  async responderSolicitacaoZelador(id: string, respostaAdmin: string, tenantId: string) {
    return this.responder(id, respostaAdmin, tenantId, {
      onlyTipo: TIPO_SOLICITACAO_ZELADOR,
    });
  }

  async responder(
    id: string,
    respostaAdmin: string,
    tenantId: string,
    options?: { onlyTipo?: string; excludeTipo?: string },
  ) {
    const resposta = (respostaAdmin || '').trim();
    if (!resposta) {
      throw new BadRequestException('A resposta da administração é obrigatória.');
    }

    const existing = await this.prisma.ouvidoria.findFirst({
      where: { id, tenantId },
      include: {
        morador: {
          select: { id: true, role: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Solicitação de ouvidoria não encontrada.');
    }

    const existingTipo = String(existing.tipo || '').toUpperCase();
    if (options?.onlyTipo && existingTipo !== options.onlyTipo.toUpperCase()) {
      throw new BadRequestException('Solicitação incompatível com este fluxo.');
    }
    if (options?.excludeTipo && existingTipo === options.excludeTipo.toUpperCase()) {
      throw new BadRequestException('Solicitação incompatível com este fluxo.');
    }

    const updated = await this.prisma.ouvidoria.update({
      where: { id },
      data: {
        respostaAdmin: resposta,
        status: 'RESPONDIDO',
      },
    });

    const targetRole = String(existing.morador?.role || '').toUpperCase() as OuvidoriaRole;
    if ((targetRole === 'MORADOR' || targetRole === 'ZELADOR') && existing.morador?.id) {
      await this.notificacaoService.notificarSolicitacaoRespondida({
        tenantId,
        solicitacao: {
          id: updated.id,
          tipo: updated.tipo,
          assunto: updated.assunto,
          status: updated.status,
        },
        targetUserId: existing.morador.id,
        targetRole,
      });
    }

    return updated;
  }
}
