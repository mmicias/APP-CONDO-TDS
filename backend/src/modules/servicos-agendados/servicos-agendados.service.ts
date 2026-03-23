import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TipoServicoAgendado } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { LOCAIS_CONDOMINIO, isKnownCondominioLocation, mergeCondominioLocations } from '../zeladoria/constants/locais-condominio';
import { CreateServicoAgendadoDto } from './dto/create-servico-agendado.dto';
import { FecharServicoAgendadoDto } from './dto/fechar-servico-agendado.dto';
import { ListServicosAgendadosDto } from './dto/list-servicos-agendados.dto';

type AuthUser = {
  sub: string;
  tenantId: string;
};

const tipoLabelMap: Record<TipoServicoAgendado, string> = {
  MANUTENCAO: 'Manutenção',
  LIMPEZA: 'Limpeza',
  DETETIZACAO: 'Detetização',
  JARDINAGEM: 'Jardinagem',
  ABASTECIMENTO: 'Abastecimento',
};

@Injectable()
export class ServicosAgendadosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateServicoAgendadoDto, user: AuthUser) {
    const areas = await this.normalizeAreas(dto.areas, user.tenantId);
    const fornecedorNome = dto.fornecedorNome?.trim() || null;
    const descricao = dto.descricao?.trim() || null;
    const agendadoPara = this.parseDateOrFail(dto.agendadoPara, 'Data/hora agendada inválida.');

    const createdServico = await this.prisma.$transaction(async (tx) => {
      const comunicado = await tx.comunicado.create({
        data: {
          tenantId: user.tenantId,
          titulo: `Serviço agendado: ${tipoLabelMap[dto.tipo as TipoServicoAgendado]}`,
          conteudo: this.buildConteudo({
            tipo: dto.tipo as TipoServicoAgendado,
            areas,
            fornecedorNome,
            descricao,
            agendadoPara,
            status: 'AGENDADO',
          }),
          tipo: 'MANUTENCAO',
          status: 'ATIVO',
          sourceModule: 'SERVICOS_AGENDADOS',
        },
      });

      const servico = await tx.servicoAgendado.create({
        data: {
          tenantId: user.tenantId,
          tipo: dto.tipo as TipoServicoAgendado,
          areas,
          fornecedorNome,
          descricao,
          agendadoPara,
          status: 'AGENDADO',
          comunicadoId: comunicado.id,
          criadoPorId: user.sub,
        },
      });

      await tx.comunicado.update({
        where: { id: comunicado.id },
        data: { sourceRefId: servico.id },
      });

      return servico;
    });

    return {
      ...createdServico,
      tipoLabel: tipoLabelMap[createdServico.tipo],
    };
  }

  async findAll(filters: ListServicosAgendadosDto, tenantId: string) {
    const where: Prisma.ServicoAgendadoWhereInput = { tenantId };
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy = filters.sortBy ?? 'agendadoPara';
    const sortOrder = filters.sortOrder ?? 'asc';

    if (filters.status) where.status = filters.status;
    if (filters.tipo) where.tipo = filters.tipo;
    if (filters.q) {
      where.OR = [
        { descricao: { contains: filters.q, mode: 'insensitive' } },
        { fornecedorNome: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.servicoAgendado.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
      }),
      this.prisma.servicoAgendado.count({ where }),
    ]);

    const comunicadoIds = items.map((item) => item.comunicadoId).filter(Boolean);
    const comunicados = comunicadoIds.length
      ? await this.prisma.comunicado.findMany({
          where: {
            tenantId,
            id: { in: comunicadoIds },
          },
          select: {
            id: true,
            titulo: true,
            status: true,
            createdAt: true,
            closedAt: true,
            removeAfterAt: true,
          },
        })
      : [];
    const comunicadosMap = new Map(comunicados.map((comunicado) => [comunicado.id, comunicado]));

    return {
      items: items.map((item) => ({
        ...item,
        tipoLabel: tipoLabelMap[item.tipo],
        comunicado: comunicadosMap.get(item.comunicadoId) || null,
      })),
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

  async fechar(servicoId: string, dto: FecharServicoAgendadoDto, user: AuthUser) {
    const servico = await this.prisma.servicoAgendado.findFirst({
      where: {
        id: servicoId,
        tenantId: user.tenantId,
      },
    });

    if (!servico) {
      throw new NotFoundException('Serviço agendado não encontrado.');
    }

    if (servico.status === 'FECHADO') {
      return servico;
    }

    const fechadoEm = new Date();
    const removeAfterAt = new Date(fechadoEm.getTime() + 2 * 60 * 60 * 1000);
    const observacaoFechamento = dto.observacaoFechamento?.trim() || null;

    const updatedServico = await this.prisma.$transaction(async (tx) => {
      const atualizado = await tx.servicoAgendado.update({
        where: { id: servico.id },
        data: {
          status: 'FECHADO',
          fechadoEm,
          fechadoPorId: user.sub,
          observacaoFechamento,
        },
      });

      await tx.comunicado.update({
        where: { id: servico.comunicadoId },
        data: {
          status: 'FECHADO',
          closedAt: fechadoEm,
          removeAfterAt,
          conteudo: this.buildConteudo({
            tipo: atualizado.tipo,
            areas: atualizado.areas,
            fornecedorNome: atualizado.fornecedorNome,
            descricao: atualizado.descricao,
            agendadoPara: atualizado.agendadoPara,
            status: 'FECHADO',
            fechadoEm,
            observacaoFechamento,
          }),
        },
      });

      return atualizado;
    });

    return updatedServico;
  }

  private async normalizeAreas(areas: string[], tenantId: string) {
    const cleaned = [...new Set((areas || []).map((area) => String(area || '').trim()).filter(Boolean))];
    if (!cleaned.length) {
      throw new BadRequestException('Selecione ao menos uma área do condomínio.');
    }

    const dynamicAreas = await this.prisma.areaComumLazer.findMany({
      where: { tenantId, ativo: true },
      orderBy: [{ ordemExibicao: 'asc' }, { nome: 'asc' }],
      select: { nome: true },
    });
    const knownLocations = mergeCondominioLocations(
      LOCAIS_CONDOMINIO,
      dynamicAreas.map((area) => area.nome),
    );
    const invalid = cleaned.filter((area) => !isKnownCondominioLocation(area, knownLocations));
    if (invalid.length) {
      throw new BadRequestException(
        `Área(s) inválida(s) para serviço agendado: ${invalid.join(', ')}.`,
      );
    }

    return cleaned;
  }

  private parseDateOrFail(value: string, message: string) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(message);
    }
    return parsed;
  }

  private buildConteudo(input: {
    tipo: TipoServicoAgendado;
    areas: string[];
    fornecedorNome: string | null;
    descricao: string | null;
    agendadoPara: Date;
    status: 'AGENDADO' | 'FECHADO';
    fechadoEm?: Date;
    observacaoFechamento?: string | null;
  }) {
    const linhas = [
      'Comunicado automático de serviço do condomínio.',
      `Tipo de serviço: ${tipoLabelMap[input.tipo]}`,
      `Áreas: ${input.areas.join(', ')}`,
      `Data agendada: ${input.agendadoPara.toLocaleString('pt-BR')}`,
      `Fornecedor: ${input.fornecedorNome || 'Não informado'}`,
      `Descrição: ${input.descricao || 'Não informada'}`,
      `Status: ${input.status}`,
    ];

    if (input.status === 'FECHADO') {
      linhas.push(`Fechado em: ${(input.fechadoEm || new Date()).toLocaleString('pt-BR')}`);
      if (input.observacaoFechamento) {
        linhas.push(`Observação de fechamento: ${input.observacaoFechamento}`);
      }
      linhas.push('Este aviso será removido automaticamente do mural em até 2 horas.');
    }

    return linhas.join('\n');
  }
}
