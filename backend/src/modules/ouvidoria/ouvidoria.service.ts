import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/database/prisma.service';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';

@Injectable()
export class OuvidoriaService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateOuvidoriaDto, moradorId: string, tenantId: string) {
    if (!moradorId) {
      throw new Error('ID do morador não encontrado no token');
    }

    return this.prisma.ouvidoria.create({
      data: {
        tenantId,
        assunto: dto.assunto,
        mensagem: dto.mensagem,
        tipo: dto.tipo,
        moradorId,
        status: 'PENDENTE',
      },
    });
  }

  async findAll(tenantId: string) {
    return this.prisma.ouvidoria.findMany({
      where: { tenantId },
      include: {
        morador: {
          select: { nome: true, apto: true, bloco: true },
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

  async responder(id: string, respostaAdmin: string, tenantId: string) {
    const existing = await this.prisma.ouvidoria.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Solicitação de ouvidoria não encontrada.');
    }

    return this.prisma.ouvidoria.update({
      where: { id },
      data: {
        respostaAdmin,
        status: 'RESPONDIDO',
      },
    });
  }
}
