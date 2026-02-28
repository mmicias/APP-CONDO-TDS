import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AnunciosService {
  constructor(private prisma: PrismaService) {}

  async create(dto: any, adminId: string, fileUrl: string, tenantId: string) {
    return this.prisma.anuncio.create({
      data: {
        tenantId,
        titulo: dto.titulo,
        descricao: dto.descricao,
        whatsapp: dto.whatsapp,
        categoria: dto.categoria,
        status: dto.status,
        imagemUrl: fileUrl,
        adminId,
      },
    });
  }

  async findAll(tenantId: string) {
    return this.prisma.anuncio.findMany({
      where: { tenantId, status: 'ATIVO' },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, data: any, tenantId: string, fileUrl?: string) {
    const existing = await this.prisma.anuncio.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Anúncio não encontrado.');
    }

    return this.prisma.anuncio.update({
      where: { id },
      data: {
        titulo: data.titulo,
        descricao: data.descricao,
        whatsapp: data.whatsapp,
        categoria: data.categoria,
        status: data.status,
        ...(fileUrl ? { imagemUrl: fileUrl } : {}),
      },
    });
  }

  async remove(id: string, tenantId: string) {
    const existing = await this.prisma.anuncio.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Anúncio não encontrado.');
    }

    return this.prisma.anuncio.delete({
      where: { id },
    });
  }
}
