import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ComunicadosService {
  constructor(private prisma: PrismaService) {}

  async create(data: { titulo: string; conteudo: string; tipo: any}) {
    return this.prisma.comunicado.create({ data });
  }

  async findAll() {
    return this.prisma.comunicado.findMany({
      orderBy: { createdAt: 'desc' }, // Mais recentes primeiro
    });
  }

  async update(id: string, data: any) {
    return this.prisma.comunicado.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    return this.prisma.comunicado.delete({
      where: { id },
    });
  }
} 