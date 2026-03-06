import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateEstoqueItemDto } from './dto/create-estoque-item.dto';
import { CreateEstoqueMovimentoDto } from './dto/create-estoque-movimento.dto';
import { CreateEstoqueSolicitacaoDto } from './dto/create-estoque-solicitacao.dto';
import { ListEstoqueItensDto } from './dto/list-estoque-itens.dto';
import { ListEstoqueMovimentosDto } from './dto/list-estoque-movimentos.dto';
import { ListEstoqueSolicitacoesDto } from './dto/list-estoque-solicitacoes.dto';
import { UpdateEstoqueItemDto } from './dto/update-estoque-item.dto';
import { UpdateEstoqueSolicitacaoStatusDto } from './dto/update-estoque-solicitacao-status.dto';

type AuthUser = {
  sub: string;
  role: 'ADMIN' | 'ZELADOR' | 'MORADOR';
  tenantId: string;
};

@Injectable()
export class EstoqueService {
  constructor(private readonly prisma: PrismaService) {}

  async createItem(dto: CreateEstoqueItemDto, user: AuthUser) {
    const nome = dto.nome.trim();
    if (!nome) {
      throw new BadRequestException('Nome do item e obrigatorio.');
    }

    try {
      return await this.prisma.estoqueItem.create({
        data: {
          tenantId: user.tenantId,
          nome,
          descricao: dto.descricao?.trim() || null,
          categoria: dto.categoria?.trim() || null,
          unidade: (dto.unidade || 'UN').trim().toUpperCase(),
          saldoAtual: this.toDecimal(dto.saldoInicial, 'Saldo inicial'),
          estoqueMinimo: this.toDecimal(dto.estoqueMinimo, 'Estoque minimo'),
          ativo: typeof dto.ativo === 'boolean' ? dto.ativo : true,
        },
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Ja existe item com este nome para este condominio.');
      }
      throw error;
    }
  }

  async listItens(filters: ListEstoqueItensDto, tenantId: string) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'updatedAt';
    const sortOrder = filters.sortOrder ?? 'desc';

    const where: Prisma.EstoqueItemWhereInput = {
      tenantId,
      ...(filters.q
        ? {
            OR: [
              { nome: { contains: filters.q, mode: 'insensitive' } },
              { categoria: { contains: filters.q, mode: 'insensitive' } },
              { descricao: { contains: filters.q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(typeof filters.ativo !== 'undefined' ? { ativo: filters.ativo === 'true' } : {}),
    };

    if (filters.baixoEstoque === 'true') {
      const allItems = await this.prisma.estoqueItem.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
      });

      const lowItems = allItems.filter(
        (item) => Number(item.saldoAtual) <= Number(item.estoqueMinimo),
      );

      const paged = lowItems.slice(skip, skip + limit);

      return {
        items: paged,
        meta: {
          page,
          limit,
          total: lowItems.length,
          totalPages: Math.max(1, Math.ceil(lowItems.length / limit)),
          sortBy,
          sortOrder,
        },
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.estoqueItem.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
      }),
      this.prisma.estoqueItem.count({ where }),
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

  async updateItem(itemId: string, dto: UpdateEstoqueItemDto, tenantId: string) {
    const item = await this.prisma.estoqueItem.findFirst({ where: { id: itemId, tenantId } });

    if (!item) {
      throw new NotFoundException('Item de estoque nao encontrado.');
    }

    if (typeof dto.nome !== 'undefined' && !dto.nome.trim()) {
      throw new BadRequestException('Nome do item nao pode ser vazio.');
    }

    const data: Prisma.EstoqueItemUpdateInput = {
      ...(typeof dto.nome !== 'undefined' ? { nome: dto.nome.trim() } : {}),
      ...(typeof dto.descricao !== 'undefined' ? { descricao: dto.descricao?.trim() || null } : {}),
      ...(typeof dto.categoria !== 'undefined' ? { categoria: dto.categoria?.trim() || null } : {}),
      ...(typeof dto.unidade !== 'undefined' ? { unidade: dto.unidade?.trim().toUpperCase() || 'UN' } : {}),
      ...(typeof dto.estoqueMinimo !== 'undefined'
        ? { estoqueMinimo: this.toDecimal(dto.estoqueMinimo, 'Estoque minimo') }
        : {}),
      ...(typeof dto.ativo === 'boolean' ? { ativo: dto.ativo } : {}),
    };

    try {
      return await this.prisma.estoqueItem.update({ where: { id: item.id }, data });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Ja existe item com este nome para este condominio.');
      }
      throw error;
    }
  }

  async createMovimento(dto: CreateEstoqueMovimentoDto, user: AuthUser) {
    const actor = await this.prisma.user.findFirst({
      where: { id: user.sub, tenantId: user.tenantId },
      select: { nome: true },
    });

    if (!actor) {
      throw new NotFoundException('Usuario autenticado nao encontrado.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id
        FROM "EstoqueItem"
        WHERE id = ${dto.itemId} AND "tenantId" = ${user.tenantId}
        FOR UPDATE
      `;

      const item = await tx.estoqueItem.findFirst({
        where: { id: dto.itemId, tenantId: user.tenantId },
      });

      if (!item) {
        throw new NotFoundException('Item de estoque nao encontrado.');
      }

      const saldoAnterior = new Prisma.Decimal(item.saldoAtual.toString());
      let saldoPosterior = new Prisma.Decimal(item.saldoAtual.toString());
      let quantidadeMovimento = new Prisma.Decimal(0);

      if (dto.tipo === 'ENTRADA' || dto.tipo === 'SAIDA') {
        if (typeof dto.quantidade === 'undefined') {
          throw new BadRequestException('Quantidade e obrigatoria para entrada ou saida.');
        }

        const quantidade = this.toDecimal(dto.quantidade, 'Quantidade');

        if (dto.tipo === 'SAIDA' && saldoAnterior.lessThan(quantidade)) {
          throw new BadRequestException('Saldo insuficiente para registrar a saida.');
        }

        saldoPosterior = dto.tipo === 'ENTRADA'
          ? saldoAnterior.plus(quantidade)
          : saldoAnterior.minus(quantidade);
        quantidadeMovimento = quantidade;
      }

      if (dto.tipo === 'AJUSTE') {
        if (typeof dto.saldoAjustado === 'undefined') {
          throw new BadRequestException('Saldo ajustado e obrigatorio para ajuste.');
        }

        const saldoAjustado = this.toDecimal(dto.saldoAjustado, 'Saldo ajustado');
        saldoPosterior = saldoAjustado;
        quantidadeMovimento = saldoPosterior.minus(saldoAnterior).abs();
      }

      const updatedItem = await tx.estoqueItem.update({
        where: { id: item.id },
        data: {
          saldoAtual: saldoPosterior,
        },
      });

      const movimento = await tx.estoqueMovimento.create({
        data: {
          tenantId: user.tenantId,
          itemId: item.id,
          tipo: dto.tipo,
          quantidade: quantidadeMovimento,
          saldoAnterior,
          saldoPosterior,
          motivo: dto.motivo?.trim() || null,
          origem: dto.origem?.trim() || null,
          origemRefId: dto.origemRefId?.trim() || null,
          actorId: user.sub,
          actorNome: actor.nome,
        },
        include: {
          item: {
            select: { id: true, nome: true, unidade: true },
          },
        },
      });

      return {
        movimento,
        item: updatedItem,
      };
    });
  }

  async listMovimentos(filters: ListEstoqueMovimentosDto, tenantId: string) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.EstoqueMovimentoWhereInput = {
      tenantId,
      ...(filters.itemId ? { itemId: filters.itemId } : {}),
      ...(filters.tipo ? { tipo: filters.tipo } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.estoqueMovimento.findMany({
        where,
        include: {
          item: {
            select: { id: true, nome: true, unidade: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.estoqueMovimento.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async listBaixoEstoque(tenantId: string) {
    const items = await this.prisma.estoqueItem.findMany({
      where: { tenantId, ativo: true },
      orderBy: { updatedAt: 'desc' },
    });

    return items.filter((item) => Number(item.saldoAtual) <= Number(item.estoqueMinimo));
  }

  async createSolicitacao(dto: CreateEstoqueSolicitacaoDto, user: AuthUser) {
    const [item, solicitante] = await Promise.all([
      this.prisma.estoqueItem.findFirst({
        where: { id: dto.itemId, tenantId: user.tenantId, ativo: true },
      }),
      this.prisma.user.findFirst({
        where: { id: user.sub, tenantId: user.tenantId },
        select: { nome: true },
      }),
    ]);

    if (!item) {
      throw new NotFoundException('Item de estoque nao encontrado ou inativo.');
    }

    if (!solicitante) {
      throw new NotFoundException('Usuario autenticado nao encontrado.');
    }

    const pendente = await this.prisma.estoqueSolicitacao.findFirst({
      where: {
        tenantId: user.tenantId,
        itemId: dto.itemId,
        solicitadoPorId: user.sub,
        status: 'PENDENTE',
      },
    });

    if (pendente) {
      throw new BadRequestException('Ja existe solicitacao pendente para este item.');
    }

    return this.prisma.estoqueSolicitacao.create({
      data: {
        tenantId: user.tenantId,
        itemId: dto.itemId,
        quantidadeSolicitada: this.toDecimal(dto.quantidadeSolicitada, 'Quantidade solicitada'),
        prioridade: dto.prioridade || 'MEDIA',
        justificativa: dto.justificativa?.trim() || null,
        status: 'PENDENTE',
        solicitadoPorId: user.sub,
        solicitadoPorNome: solicitante.nome,
      },
      include: {
        item: {
          select: { id: true, nome: true, unidade: true, saldoAtual: true, estoqueMinimo: true },
        },
      },
    });
  }

  async listSolicitacoes(filters: ListEstoqueSolicitacoesDto, user: AuthUser) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.EstoqueSolicitacaoWhereInput = {
      tenantId: user.tenantId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.itemId ? { itemId: filters.itemId } : {}),
      ...(user.role === 'ZELADOR' ? { solicitadoPorId: user.sub } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.estoqueSolicitacao.findMany({
        where,
        include: {
          item: {
            select: {
              id: true,
              nome: true,
              unidade: true,
              saldoAtual: true,
              estoqueMinimo: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.estoqueSolicitacao.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async updateSolicitacaoStatus(id: string, dto: UpdateEstoqueSolicitacaoStatusDto, user: AuthUser) {
    const solicitacao = await this.prisma.estoqueSolicitacao.findFirst({
      where: { id, tenantId: user.tenantId },
      include: {
        item: {
          select: { id: true, nome: true, unidade: true },
        },
      },
    });

    if (!solicitacao) {
      throw new NotFoundException('Solicitacao de reabastecimento nao encontrada.');
    }

    const actor = await this.prisma.user.findFirst({
      where: { id: user.sub, tenantId: user.tenantId },
      select: { nome: true },
    });

    if (!actor) {
      throw new NotFoundException('Usuario autenticado nao encontrado.');
    }

    if (dto.acao === 'APROVAR') {
      if (solicitacao.status !== 'PENDENTE') {
        throw new BadRequestException('Somente solicitacoes pendentes podem ser aprovadas.');
      }

      return this.prisma.estoqueSolicitacao.update({
        where: { id: solicitacao.id },
        data: {
          status: 'APROVADA',
          respostaAdmin: dto.respostaAdmin?.trim() || null,
          respondidoPorId: user.sub,
          respondidoPorNome: actor.nome,
          respondidoEm: new Date(),
        },
        include: {
          item: {
            select: {
              id: true,
              nome: true,
              unidade: true,
              saldoAtual: true,
              estoqueMinimo: true,
            },
          },
        },
      });
    }

    if (dto.acao === 'REJEITAR') {
      if (solicitacao.status !== 'PENDENTE') {
        throw new BadRequestException('Somente solicitacoes pendentes podem ser rejeitadas.');
      }

      const resposta = dto.respostaAdmin?.trim();
      if (!resposta) {
        throw new BadRequestException('Informe a justificativa para rejeicao.');
      }

      return this.prisma.estoqueSolicitacao.update({
        where: { id: solicitacao.id },
        data: {
          status: 'REJEITADA',
          respostaAdmin: resposta,
          respondidoPorId: user.sub,
          respondidoPorNome: actor.nome,
          respondidoEm: new Date(),
        },
        include: {
          item: {
            select: {
              id: true,
              nome: true,
              unidade: true,
              saldoAtual: true,
              estoqueMinimo: true,
            },
          },
        },
      });
    }

    if (solicitacao.status !== 'APROVADA') {
      throw new BadRequestException('Somente solicitacoes aprovadas podem ser concluidas.');
    }

    const quantidadeAtendida = this.toDecimal(
      typeof dto.quantidadeAtendida === 'number'
        ? dto.quantidadeAtendida
        : Number(solicitacao.quantidadeSolicitada),
      'Quantidade atendida',
    );

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id
        FROM "EstoqueItem"
        WHERE id = ${solicitacao.itemId} AND "tenantId" = ${user.tenantId}
        FOR UPDATE
      `;

      const item = await tx.estoqueItem.findFirst({
        where: { id: solicitacao.itemId, tenantId: user.tenantId },
      });

      if (!item) {
        throw new NotFoundException('Item de estoque da solicitacao nao encontrado.');
      }

      const saldoAnterior = new Prisma.Decimal(item.saldoAtual.toString());
      const saldoPosterior = saldoAnterior.plus(quantidadeAtendida);

      const updatedItem = await tx.estoqueItem.update({
        where: { id: item.id },
        data: { saldoAtual: saldoPosterior },
      });

      await tx.estoqueMovimento.create({
        data: {
          tenantId: user.tenantId,
          itemId: item.id,
          tipo: 'ENTRADA',
          quantidade: quantidadeAtendida,
          saldoAnterior,
          saldoPosterior,
          motivo: dto.motivoMovimento?.trim() || `Reposicao da solicitacao ${solicitacao.id}`,
          origem: 'SOLICITACAO_ESTOQUE',
          origemRefId: solicitacao.id,
          actorId: user.sub,
          actorNome: actor.nome,
        },
      });

      const updatedSolicitacao = await tx.estoqueSolicitacao.update({
        where: { id: solicitacao.id },
        data: {
          status: 'CONCLUIDA',
          respostaAdmin: dto.respostaAdmin?.trim() || solicitacao.respostaAdmin || 'Solicitacao concluida',
          respondidoPorId: user.sub,
          respondidoPorNome: actor.nome,
          respondidoEm: new Date(),
        },
        include: {
          item: {
            select: {
              id: true,
              nome: true,
              unidade: true,
              saldoAtual: true,
              estoqueMinimo: true,
            },
          },
        },
      });

      return {
        solicitacao: updatedSolicitacao,
        item: updatedItem,
      };
    });
  }

  private toDecimal(value: number, fieldName: string): Prisma.Decimal {
    if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
      throw new BadRequestException(`${fieldName} invalido.`);
    }

    if (value < 0) {
      throw new BadRequestException(`${fieldName} nao pode ser negativo.`);
    }

    return new Prisma.Decimal(value.toFixed(2));
  }
}
