import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateTransparenciaDto } from './dto/create-transparencia.dto';

@Injectable()
export class TransparenciasService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTransparenciaDto) {
    return this.prisma.transparencia.create({
      data: dto,
    });
  }

  findAll() {
    return this.prisma.transparencia.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}
