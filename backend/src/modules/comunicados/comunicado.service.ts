import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ComunicadosService {
  constructor(private prisma: PrismaService) {}

  async create(data: { titulo: string; conteudo: string; tipo: any }, tenantId: string) {
    return this.prisma.comunicado.create({
      data: {
        ...data,
        tenantId,
      },
    });
  }

  async findAll(tenantId: string, options?: { includeHidden?: boolean }) {
    const now = new Date();
    return this.prisma.comunicado.findMany({
      where: {
        tenantId,
        ...(options?.includeHidden
          ? {}
          : {
              OR: [{ removeAfterAt: null }, { removeAfterAt: { gt: now } }],
            }),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, data: any, tenantId: string) {
    const existing = await this.prisma.comunicado.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Comunicado não encontrado.');
    }

    return this.prisma.comunicado.update({
      where: { id },
      data,
    });
  }

  async remove(id: string, tenantId: string) {
    const existing = await this.prisma.comunicado.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Comunicado não encontrado.');
    }

    return this.prisma.comunicado.delete({
      where: { id },
    });
  }
}
