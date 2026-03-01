import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateWhatsappGrupoSolicitacaoDto } from './dto/create-whatsapp-grupo-solicitacao.dto';
import { ListWhatsappGrupoSolicitacoesDto } from './dto/list-whatsapp-grupo-solicitacoes.dto';
import { UpdateWhatsappGrupoSolicitacaoStatusDto } from './dto/update-whatsapp-grupo-solicitacao-status.dto';

type AuthUser = {
  sub: string;
  role: 'ADMIN' | 'MORADOR' | 'ZELADOR';
  tenantId: string;
};

@Injectable()
export class WhatsappGrupoService {
  constructor(private readonly prisma: PrismaService) {}

  async criarSolicitacao(user: AuthUser, dto: CreateWhatsappGrupoSolicitacaoDto) {
    const telefoneContato = this.normalizePhone(dto.telefoneContato);
    const observacaoMorador = dto.observacaoMorador?.trim() || null;

    const pendenteExistente = await this.prisma.whatsappGrupoSolicitacao.findFirst({
      where: {
        tenantId: user.tenantId,
        moradorId: user.sub,
        status: 'PENDENTE',
      },
    });
    if (pendenteExistente) {
      throw new BadRequestException(
        'Já existe uma solicitação pendente. Aguarde a autorização do administrador.',
      );
    }

    return this.prisma.whatsappGrupoSolicitacao.create({
      data: {
        tenantId: user.tenantId,
        moradorId: user.sub,
        telefoneContato,
        observacaoMorador,
        status: 'PENDENTE',
      },
      include: {
        morador: {
          select: {
            id: true,
            nome: true,
            bloco: true,
            apto: true,
            email: true,
          },
        },
      },
    });
  }

  async listarSolicitacoesAdmin(user: AuthUser, filters: ListWhatsappGrupoSolicitacoesDto) {
    return this.prisma.whatsappGrupoSolicitacao.findMany({
      where: {
        tenantId: user.tenantId,
        ...(filters.status ? { status: filters.status } : {}),
      },
      include: {
        morador: {
          select: {
            id: true,
            nome: true,
            bloco: true,
            apto: true,
            email: true,
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 100,
    });
  }

  async listarMinhasSolicitacoes(user: AuthUser) {
    return this.prisma.whatsappGrupoSolicitacao.findMany({
      where: {
        tenantId: user.tenantId,
        moradorId: user.sub,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async atualizarStatus(id: string, dto: UpdateWhatsappGrupoSolicitacaoStatusDto, user: AuthUser) {
    const solicitacao = await this.prisma.whatsappGrupoSolicitacao.findFirst({
      where: {
        id,
        tenantId: user.tenantId,
      },
    });

    if (!solicitacao) {
      throw new NotFoundException('Solicitação não encontrada.');
    }

    if (solicitacao.status !== 'PENDENTE') {
      throw new BadRequestException('A solicitação já foi processada.');
    }

    return this.prisma.whatsappGrupoSolicitacao.update({
      where: { id: solicitacao.id },
      data: {
        status: dto.status,
        observacaoAdmin: dto.observacaoAdmin?.trim() || null,
        respondidoPorId: user.sub,
        respondidoEm: new Date(),
      },
      include: {
        morador: {
          select: {
            id: true,
            nome: true,
            bloco: true,
            apto: true,
            email: true,
          },
        },
      },
    });
  }

  private normalizePhone(value: string) {
    const digits = String(value || '').replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      throw new BadRequestException('Telefone inválido. Informe DDD e número.');
    }

    return `+${digits}`;
  }
}
