import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateAreaDto } from './dto/create-area.dto';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AreasService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAreaDto) {
    try {
      return await this.prisma.area.create({
        data: {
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

  async findAll() {
    return this.prisma.area.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async remove(id: string) {
    try {
      return await this.prisma.area.delete({
        where: { id },
      });
    } catch {
      throw new NotFoundException('Área não encontrada');
    }
  }
}
