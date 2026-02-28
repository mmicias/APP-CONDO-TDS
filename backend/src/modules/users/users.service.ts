import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateUserDto, tenantId: string) {
    const normalizedCpf = this.normalizeCpf(data.cpf);
    if (normalizedCpf.length !== 11) {
      throw new BadRequestException('CPF inválido');
    }

    try {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      return await this.prisma.user.create({
        data: {
          ...data,
          tenantId,
          email: this.normalizeEmail(data.email),
          cpf: normalizedCpf,
          role: data.role ?? 'MORADOR',
          password: hashedPassword,
        },
      });
    } catch (e) {
      if (e?.code === 'P2002') throw new ConflictException('E-mail ou CPF já existe.');
      throw e;
    }
  }

  async findAll(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      select: { id: true, nome: true, email: true, apto: true, bloco: true, cpf: true, role: true, tenantId: true },
    });
  }

  async update(id: string, data: UpdateUserDto, tenantId: string) {
    const existing = await this.prisma.user.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    const updateData: any = { ...data };

    if (updateData.email) {
      updateData.email = this.normalizeEmail(updateData.email);
    }

    if (updateData.cpf) {
      const normalizedCpf = this.normalizeCpf(updateData.cpf);
      if (normalizedCpf.length !== 11) {
        throw new BadRequestException('CPF inválido');
      }
      updateData.cpf = normalizedCpf;
    }

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    } else {
      delete updateData.password;
    }

    try {
      return await this.prisma.user.update({ where: { id }, data: updateData });
    } catch (e) {
      if (e?.code === 'P2002') throw new ConflictException('E-mail ou CPF já existe.');
      throw e;
    }
  }

  async remove(id: string, tenantId: string) {
    const existing = await this.prisma.user.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    return this.prisma.user.delete({ where: { id } });
  }

  private normalizeEmail(email: string): string {
    return (email || '').trim().toLowerCase();
  }

  private normalizeCpf(cpf: string): string {
    return (cpf || '').replace(/\D/g, '');
  }
}
