import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateUserDto, tenantId: string) {
    const role = this.normalizeRole(data.role);
    const nome = this.normalizeRequiredText(data.nome, 'Nome');
    const apto = this.normalizeRequiredText(data.apto, role === 'ZELADOR' ? 'Condomínio' : 'Apto');
    const bloco = this.normalizeRequiredText(data.bloco, role === 'ZELADOR' ? 'Empresa/Bloco' : 'Bloco');
    const normalizedEmail = this.normalizeEmail(data.email);
    const normalizedCpf = role === 'ZELADOR' ? this.normalizeMatricula(data.cpf) : this.normalizeCpf(data.cpf);

    if (role !== 'ZELADOR' && normalizedCpf.length !== 11) {
      throw new BadRequestException('CPF inválido');
    }

    if (role === 'ZELADOR' && !this.isValidMatricula(normalizedCpf)) {
      throw new BadRequestException('Matrícula inválida');
    }

    try {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      return await this.prisma.user.create({
        data: {
          nome,
          apto,
          bloco,
          tenantId,
          email: normalizedEmail,
          cpf: normalizedCpf,
          role,
          password: hashedPassword,
        },
      });
    } catch (e) {
      if (e?.code === 'P2002') {
        throw new ConflictException(this.buildConflictMessage(e, role));
      }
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
    const targetRole = this.normalizeRole(updateData.role ?? existing.role);
    const roleChanged = Boolean(updateData.role) && targetRole !== existing.role;

    if (roleChanged && !updateData.cpf) {
      throw new BadRequestException('Informe CPF/matrícula ao alterar o perfil do usuário');
    }

    if (typeof updateData.nome === 'string') {
      updateData.nome = this.normalizeRequiredText(updateData.nome, 'Nome');
    }

    if (typeof updateData.apto === 'string') {
      updateData.apto = this.normalizeRequiredText(updateData.apto, targetRole === 'ZELADOR' ? 'Condomínio' : 'Apto');
    }

    if (typeof updateData.bloco === 'string') {
      updateData.bloco = this.normalizeRequiredText(
        updateData.bloco,
        targetRole === 'ZELADOR' ? 'Empresa/Bloco' : 'Bloco',
      );
    }

    if (updateData.email) {
      updateData.email = this.normalizeEmail(updateData.email);
    }

    if (updateData.cpf) {
      if (targetRole === 'ZELADOR') {
        const normalizedMatricula = this.normalizeMatricula(updateData.cpf);
        if (!this.isValidMatricula(normalizedMatricula)) {
          throw new BadRequestException('Matrícula inválida');
        }
        updateData.cpf = normalizedMatricula;
      } else {
        const normalizedCpf = this.normalizeCpf(updateData.cpf);
        if (normalizedCpf.length !== 11) {
          throw new BadRequestException('CPF inválido');
        }
        updateData.cpf = normalizedCpf;
      }
    }

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    } else {
      delete updateData.password;
    }

    try {
      return await this.prisma.user.update({ where: { id }, data: updateData });
    } catch (e) {
      if (e?.code === 'P2002') {
        throw new ConflictException(this.buildConflictMessage(e, targetRole));
      }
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
    const normalized = (email || '').trim().toLowerCase();
    if (!normalized) {
      throw new BadRequestException('E-mail inválido');
    }
    return normalized;
  }

  private normalizeCpf(cpf: string): string {
    return (cpf || '').replace(/\D/g, '');
  }

  private normalizeMatricula(matricula: string): string {
    return (matricula || '').trim().toUpperCase();
  }

  private isValidMatricula(matricula: string): boolean {
    return /^[A-Z0-9._-]{3,40}$/.test(matricula);
  }

  private normalizeRole(role: unknown): 'ADMIN' | 'MORADOR' | 'ZELADOR' {
    const normalizedRole = String(role || 'MORADOR').trim().toUpperCase();
    if (normalizedRole === 'ADMIN' || normalizedRole === 'MORADOR' || normalizedRole === 'ZELADOR') {
      return normalizedRole;
    }
    return 'MORADOR';
  }

  private normalizeRequiredText(value: string, fieldLabel: string): string {
    const normalized = (value || '').trim();
    if (!normalized) {
      throw new BadRequestException(`${fieldLabel} é obrigatório`);
    }
    return normalized;
  }

  private buildConflictMessage(error: any, role: 'ADMIN' | 'MORADOR' | 'ZELADOR'): string {
    const targets = this.extractUniqueTargets(error);
    const hasEmail = this.hasUniqueTarget(targets, 'email');
    const hasCpf = this.hasUniqueTarget(targets, 'cpf');

    if (role === 'ZELADOR') {
      if (hasCpf || hasEmail) {
        return 'Matrícula (login) já cadastrada para outro zelador.';
      }
      return 'Já existe um zelador com os mesmos dados de acesso.';
    }

    if (hasEmail && hasCpf) {
      return 'E-mail e CPF já cadastrados.';
    }
    if (hasEmail) {
      return 'E-mail já cadastrado.';
    }
    if (hasCpf) {
      return 'CPF já cadastrado.';
    }

    return 'Já existe um usuário com os mesmos dados.';
  }

  private extractUniqueTargets(error: any): string[] {
    const target = error?.meta?.target;
    if (Array.isArray(target)) {
      return target.map((item) => String(item || '').toLowerCase());
    }
    if (typeof target === 'string') {
      return [target.toLowerCase()];
    }
    return [];
  }

  private hasUniqueTarget(targets: string[], field: string): boolean {
    const needle = field.toLowerCase();
    return targets.some((target) => target === needle || target.includes(needle));
  }
}
