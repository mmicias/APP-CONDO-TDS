import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateAreaDto } from './dto/create-area.dto';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AreasService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAreaDto, tenantId: string) {
    try {
      return await this.prisma.area.create({
        data: {
          tenantId,
          nome: dto.nome,
          descricao: dto.descricao,
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Já existe uma área com esse nome.');
      }
      throw error;
    }
  }

  async findAll(tenantId: string) {
    return this.prisma.area.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async remove(id: string, tenantId: string) {
    const existing = await this.prisma.area.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Área não encontrada');
    }

    return this.prisma.area.delete({
      where: { id },
    });
  }
}
