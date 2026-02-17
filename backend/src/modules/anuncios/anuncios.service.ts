import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AnunciosService {
  constructor(private prisma: PrismaService) {}

  async create(dto: any, adminId: string, fileUrl: string) {
    return this.prisma.anuncio.create({
      data: {
        titulo: dto.titulo,
        descricao: dto.descricao,
        whatsapp: dto.whatsapp,
        categoria: dto.categoria,
        status: dto.status,
        imagemUrl: fileUrl, // Campo mapeado no seu Schema
        adminId: adminId,   // Chave estrangeira obrigatória
      },
    });
  }

  async findAll() {
    return this.prisma.anuncio.findMany({
      where: { status: 'ATIVO' },
      orderBy: { createdAt: 'desc' },
    });
  }
}