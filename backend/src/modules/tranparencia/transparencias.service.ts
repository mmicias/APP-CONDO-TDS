import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateTransparenciaDto } from './dto/create-transparencia.dto';

@Injectable()
export class TransparenciasService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTransparenciaDto, tenantId: string) {
    return this.prisma.transparencia.create({
      data: {
        ...dto,
        tenantId,
      },
    });
  }

  findAll(tenantId: string) {
    return this.prisma.transparencia.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
