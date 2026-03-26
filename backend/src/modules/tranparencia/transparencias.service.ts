import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateTransparenciaDto } from './dto/create-transparencia.dto';
import { sanitizePlainText } from '../../common/sanitize.util';

const TRANSPARENCIA_ALIAS_SOURCE = 'TRANSPARENCIA_ALIAS';

@Injectable()
export class TransparenciasService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTransparenciaDto, tenantId: string) {
    const titulo = sanitizePlainText(dto.titulo);
    const categoria = sanitizePlainText(dto.categoria);
    const descricao = dto.descricao?.trim() ? sanitizePlainText(dto.descricao) : null;
    const referencia = dto.referencia?.trim() ? sanitizePlainText(dto.referencia) : null;

    const comunicado = await this.prisma.comunicado.create({
      data: {
        tenantId,
        titulo,
        conteudo: this.buildAliasConteudo({ categoria, descricao, referencia }),
        tipo: 'INFORMATIVO',
        status: 'ATIVO',
        sourceModule: TRANSPARENCIA_ALIAS_SOURCE,
        sourceRefId: categoria,
      },
    });

    return this.toAliasResponse(comunicado);
  }

  async findAll(tenantId: string) {
    const aliasItems = await this.prisma.comunicado.findMany({
      where: {
        tenantId,
        sourceModule: TRANSPARENCIA_ALIAS_SOURCE,
      },
      orderBy: { createdAt: 'desc' },
    });

    return aliasItems.map((item) => this.toAliasResponse(item));
  }

  private buildAliasConteudo(input: { categoria: string; descricao: string | null; referencia: string | null }) {
    const lines = [
      'Publicacao oficial de transparencia do condominio.',
      `Categoria: ${input.categoria}`,
    ];

    if (input.descricao) {
      lines.push(`Descricao: ${input.descricao}`);
    }

    if (input.referencia) {
      lines.push(`Referencia: ${input.referencia}`);
    }

    return lines.join('\n');
  }

  private toAliasResponse(comunicado: {
    id: string;
    tenantId: string;
    titulo: string;
    conteudo: string;
    createdAt: Date;
  }) {
    const parsed = this.parseAliasConteudo(comunicado.conteudo);

    return {
      id: comunicado.id,
      tenantId: comunicado.tenantId,
      titulo: comunicado.titulo,
      categoria: parsed.categoria,
      descricao: parsed.descricao,
      referencia: parsed.referencia,
      createdAt: comunicado.createdAt,
      updatedAt: comunicado.createdAt,
      legacySource: 'COMUNICADO_ALIAS',
    };
  }

  private parseAliasConteudo(conteudo: string) {
    const lines = String(conteudo || '')
      .split('\n')
      .map((line) => line.trim());

    const readField = (prefix: string) =>
      lines.find((line) => line.startsWith(prefix))?.slice(prefix.length).trim() || null;

    return {
      categoria: readField('Categoria:') || 'GERAL',
      descricao: readField('Descricao:'),
      referencia: readField('Referencia:'),
    };
  }
}
