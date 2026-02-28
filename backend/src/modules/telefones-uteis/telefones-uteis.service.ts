import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateTelefoneUtilDto } from './dto/create-telefone-util.dto';
import { UpdateTelefoneUtilDto } from './dto/update-telefone-util.dto';

@Injectable()
export class TelefonesUteisService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTelefoneUtilDto, tenantId: string) {
    return this.prisma.telefoneUtil.create({
      data: {
        tenantId,
        categoria: dto.categoria.trim(),
        nome: dto.nome.trim(),
        profissao: dto.profissao.trim(),
        contato: dto.contato.trim(),
      },
    });
  }

  findAll(tenantId: string) {
    return this.prisma.telefoneUtil.findMany({
      where: { tenantId },
      orderBy: [{ categoria: 'asc' }, { nome: 'asc' }],
    });
  }

  async update(id: string, dto: UpdateTelefoneUtilDto, tenantId: string) {
    const data: { categoria?: string; nome?: string; profissao?: string; contato?: string } = {};
    if (typeof dto.categoria !== 'undefined') data.categoria = dto.categoria.trim();
    if (typeof dto.nome !== 'undefined') data.nome = dto.nome.trim();
    if (typeof dto.profissao !== 'undefined') data.profissao = dto.profissao.trim();
    if (typeof dto.contato !== 'undefined') data.contato = dto.contato.trim();

    const existing = await this.prisma.telefoneUtil.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Contato não encontrado');
    }

    return this.prisma.telefoneUtil.update({
      where: { id },
      data,
    });
  }

  async remove(id: string, tenantId: string) {
    const existing = await this.prisma.telefoneUtil.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Contato não encontrado');
    }

    return this.prisma.telefoneUtil.delete({
      where: { id },
    });
  }
}
