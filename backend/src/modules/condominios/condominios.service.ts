import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CondominiosService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic() {
    return this.prisma.condominio.findMany({
      where: { ativo: true },
      select: {
        id: true,
        slug: true,
        nome: true,
        dominio: true,
      },
      orderBy: [{ nome: 'asc' }],
    });
  }
}
