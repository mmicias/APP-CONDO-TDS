// users.service.ts
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    try {
      const hashedPassword = await bcrypt.hash(data.password || '123456', 10);
      return await this.prisma.user.create({
        data: { ...data, password: hashedPassword }
      });
    } catch (e) {
      if (e.code === 'P2002') throw new ConflictException('E-mail ou CPF já existe.');
      throw e;
    }
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: { id: true, nome: true, email: true, apto: true, bloco: true, cpf: true, role: true }
    });
  }

  async update(id: string, data: any) {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    } else {
      delete data.password; // Não sobrescreve a senha se não enviada
    }
    return this.prisma.user.update({ where: { id }, data });
  }

  async remove(id: string) {
    try {
      return await this.prisma.user.delete({ where: { id } });
    } catch {
      throw new NotFoundException('Usuário não encontrado.');
    }
  }
}