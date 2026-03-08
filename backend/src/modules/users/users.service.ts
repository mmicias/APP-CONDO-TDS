import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateProfissionalDto } from './dto/create-profissional.dto';
import { UpdateProfissionalDto } from './dto/update-profissional.dto';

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

    if (existing.role === 'MORADOR') {
      const blockerSummary = await this.getMoradorDeletionBlockerSummary(id, tenantId);
      if (blockerSummary) {
        throw new ConflictException(blockerSummary);
      }

      try {
        return await this.prisma.$transaction(async (tx) => {
          await tx.ouvidoria.deleteMany({ where: { tenantId, moradorId: id } });
          await tx.ocorrencia.deleteMany({ where: { tenantId, moradorId: id } });
          return tx.user.delete({ where: { id } });
        });
      } catch (e) {
        if (e?.code === 'P2003') {
          throw new ConflictException(
            'Não foi possível remover o morador porque ainda existem registros operacionais vinculados.',
          );
        }
        throw e;
      }
    }

    const dependencySummary = await this.getDeletionDependencySummary(id, tenantId);
    if (dependencySummary) {
      throw new ConflictException(dependencySummary);
    }

    try {
      return await this.prisma.user.delete({ where: { id } });
    } catch (e) {
      if (e?.code === 'P2003') {
        throw new ConflictException(
          'Não foi possível remover o usuário porque existem registros vinculados ao histórico operacional.',
        );
      }
      throw e;
    }
  }

  async findAllProfissionais() {
    const profissionais = await this.prisma.user.findMany({
      where: { role: 'SINDICO_PROFISSIONAL' },
      select: {
        id: true,
        nome: true,
        email: true,
        cpf: true,
        createdAt: true,
        acessosCondominio: {
          select: { tenantId: true },
        },
      },
      orderBy: { nome: 'asc' },
    });

    const tenantIds = Array.from(
      new Set(profissionais.flatMap((item) => item.acessosCondominio.map((acesso) => acesso.tenantId))),
    );

    const condominios = tenantIds.length
      ? await this.prisma.condominio.findMany({
          where: { id: { in: tenantIds } },
          select: { id: true, nome: true, slug: true, dominio: true, ativo: true },
        })
      : [];

    const byId = new Map(condominios.map((item) => [item.id, item]));

    return profissionais.map((item) => ({
      ...item,
      tenantIds: item.acessosCondominio.map((acesso) => acesso.tenantId),
      condominios: item.acessosCondominio
        .map((acesso) => byId.get(acesso.tenantId))
        .filter(Boolean),
    }));
  }

  async createProfissional(data: CreateProfissionalDto) {
    const nome = this.normalizeRequiredText(data.nome, 'Nome');
    const email = this.normalizeEmail(data.email);
    const cpf = this.normalizeCpf(data.cpf);
    const tenantIds = await this.validateTenantIds(data.tenantIds);
    const cargo = this.normalizeOptionalText(data.cargo) || 'Síndica Profissional';

    if (cpf.length !== 11) {
      throw new BadRequestException('CPF inválido');
    }

    try {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const profissional = await this.prisma.user.create({
        data: {
          nome,
          email,
          cpf,
          apto: 'Carteira',
          bloco: cargo,
          tenantId: 'platform',
          role: 'SINDICO_PROFISSIONAL',
          password: hashedPassword,
          acessosCondominio: {
            create: tenantIds.map((tenantId) => ({ tenantId })),
          },
        },
        select: {
          id: true,
          nome: true,
          email: true,
          cpf: true,
          role: true,
        },
      });

      return profissional;
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(this.buildConflictMessage(e, 'SINDICO_PROFISSIONAL'));
      }
      throw e;
    }
  }

  async updateProfissional(id: string, data: UpdateProfissionalDto) {
    const existing = await this.prisma.user.findFirst({
      where: { id, role: 'SINDICO_PROFISSIONAL' },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Síndica profissional não encontrada.');
    }

    const updateData: Record<string, any> = {};

    if (typeof data.nome === 'string') {
      updateData.nome = this.normalizeRequiredText(data.nome, 'Nome');
    }
    if (typeof data.email === 'string') {
      updateData.email = this.normalizeEmail(data.email);
    }
    if (typeof data.cpf === 'string') {
      const cpf = this.normalizeCpf(data.cpf);
      if (cpf.length !== 11) {
        throw new BadRequestException('CPF inválido');
      }
      updateData.cpf = cpf;
    }
    if (typeof data.cargo === 'string') {
      updateData.bloco = this.normalizeOptionalText(data.cargo) || 'Síndica Profissional';
    }
    if (typeof data.password === 'string' && data.password.trim()) {
      updateData.password = await bcrypt.hash(data.password, 10);
    }

    const tenantIds = Array.isArray(data.tenantIds) ? await this.validateTenantIds(data.tenantIds) : null;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const updated = await tx.user.update({
          where: { id },
          data: updateData,
          select: {
            id: true,
            nome: true,
            email: true,
            cpf: true,
            role: true,
          },
        });

        if (tenantIds) {
          await tx.userCondominioAcesso.deleteMany({ where: { userId: id } });
          if (tenantIds.length) {
            await tx.userCondominioAcesso.createMany({
              data: tenantIds.map((tenantId) => ({ userId: id, tenantId })),
            });
          }
        }

        return updated;
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(this.buildConflictMessage(e, 'SINDICO_PROFISSIONAL'));
      }
      throw e;
    }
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

  private normalizeRole(role: unknown): 'ADMIN' | 'MORADOR' | 'SINDICO_PROFISSIONAL' | 'ZELADOR' {
    const normalizedRole = String(role || 'MORADOR').trim().toUpperCase();
    if (
      normalizedRole === 'ADMIN' ||
      normalizedRole === 'MORADOR' ||
      normalizedRole === 'SINDICO_PROFISSIONAL' ||
      normalizedRole === 'ZELADOR'
    ) {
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

  private buildConflictMessage(error: any, role: 'ADMIN' | 'MORADOR' | 'SINDICO_PROFISSIONAL' | 'ZELADOR'): string {
    const targets = this.extractUniqueTargets(error);
    const hasEmail = this.hasUniqueTarget(targets, 'email');
    const hasCpf = this.hasUniqueTarget(targets, 'cpf');

    if (role === 'ZELADOR') {
      if (hasCpf || hasEmail) {
        return 'Matrícula (login) já cadastrada para outro zelador.';
      }
      return 'Já existe um zelador com os mesmos dados de acesso.';
    }

    if (role === 'SINDICO_PROFISSIONAL') {
      if (hasEmail && hasCpf) {
        return 'E-mail e CPF já cadastrados para outra síndica profissional.';
      }
      if (hasEmail) {
        return 'E-mail já cadastrado para outra síndica profissional.';
      }
      if (hasCpf) {
        return 'CPF já cadastrado para outra síndica profissional.';
      }
      return 'Já existe uma síndica profissional com os mesmos dados.';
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

  private normalizeOptionalText(value?: string): string {
    return (value || '').trim();
  }

  private async validateTenantIds(tenantIds: string[]): Promise<string[]> {
    const normalized = Array.from(new Set((tenantIds || []).map((item) => (item || '').trim()).filter(Boolean)));
    if (!normalized.length) {
      throw new BadRequestException('Selecione ao menos um condomínio para a carteira profissional.');
    }

    const found = await this.prisma.condominio.findMany({
      where: { id: { in: normalized } },
      select: { id: true },
    });

    const foundIds = new Set(found.map((item) => item.id));
    const missing = normalized.filter((item) => !foundIds.has(item));
    if (missing.length) {
      throw new BadRequestException(`Condomínios inválidos: ${missing.join(', ')}`);
    }

    return normalized;
  }

  private async getMoradorDeletionBlockerSummary(userId: string, tenantId: string): Promise<string | null> {
    const [ocorrenciasPendentes, ouvidoriasPendentes, avisosPendentes, whatsappPendente] = await Promise.all([
      this.prisma.ocorrencia.count({
        where: { tenantId, moradorId: userId, status: { in: ['ABERTO', 'EM_ANDAMENTO'] } },
      }),
      this.prisma.ouvidoria.count({
        where: { tenantId, moradorId: userId, status: 'PENDENTE' },
      }),
      this.prisma.moradorAviso.count({
        where: { tenantId, moradorId: userId, status: { in: ['INICIADO', 'EM_ANDAMENTO'] } },
      }),
      this.prisma.whatsappGrupoSolicitacao.count({
        where: { tenantId, moradorId: userId, status: 'PENDENTE' },
      }),
    ]);

    const blockers: string[] = [];

    if (ocorrenciasPendentes > 0) {
      blockers.push(`${ocorrenciasPendentes} ocorrência${ocorrenciasPendentes > 1 ? 's' : ''} pendente${ocorrenciasPendentes > 1 ? 's' : ''}`);
    }
    if (ouvidoriasPendentes > 0) {
      blockers.push(`${ouvidoriasPendentes} solicitação${ouvidoriasPendentes > 1 ? 'ões' : ''} de ouvidoria pendente${ouvidoriasPendentes > 1 ? 's' : ''}`);
    }
    if (avisosPendentes > 0) {
      blockers.push(`${avisosPendentes} aviso${avisosPendentes > 1 ? 's' : ''} em andamento`);
    }
    if (whatsappPendente > 0) {
      blockers.push(`${whatsappPendente} solicitação${whatsappPendente > 1 ? 'ões' : ''} de grupo WhatsApp pendente${whatsappPendente > 1 ? 's' : ''}`);
    }

    if (!blockers.length) {
      return null;
    }

    return `Não foi possível remover o morador porque ainda existem pendências: ${blockers.join(', ')}.`;
  }

  private async getDeletionDependencySummary(userId: string, tenantId: string): Promise<string | null> {
    const [
      ocorrencias,
      ouvidorias,
      anuncios,
      estoqueMovimentos,
      estoqueSolicitacoesSolicitadas,
      estoqueSolicitacoesRespondidas,
    ] = await Promise.all([
      this.prisma.ocorrencia.count({ where: { tenantId, moradorId: userId } }),
      this.prisma.ouvidoria.count({ where: { tenantId, moradorId: userId } }),
      this.prisma.anuncio.count({ where: { tenantId, adminId: userId } }),
      this.prisma.estoqueMovimento.count({ where: { tenantId, actorId: userId } }),
      this.prisma.estoqueSolicitacao.count({ where: { tenantId, solicitadoPorId: userId } }),
      this.prisma.estoqueSolicitacao.count({ where: { tenantId, respondidoPorId: userId } }),
    ]);

    const dependencies: string[] = [];

    if (ocorrencias > 0) dependencies.push(`${ocorrencias} ocorrencia${ocorrencias > 1 ? 's' : ''}`);
    if (ouvidorias > 0) dependencies.push(`${ouvidorias} solicitação${ouvidorias > 1 ? 'ões' : ''} de ouvidoria`);
    if (anuncios > 0) dependencies.push(`${anuncios} anúncio${anuncios > 1 ? 's' : ''}`);
    if (estoqueMovimentos > 0) dependencies.push(`${estoqueMovimentos} movimentação${estoqueMovimentos > 1 ? 'ões' : ''} de estoque`);
    if (estoqueSolicitacoesSolicitadas > 0) {
      dependencies.push(
        `${estoqueSolicitacoesSolicitadas} solicitação${estoqueSolicitacoesSolicitadas > 1 ? 'ões' : ''} de estoque criada${estoqueSolicitacoesSolicitadas > 1 ? 's' : ''}`,
      );
    }
    if (estoqueSolicitacoesRespondidas > 0) {
      dependencies.push(
        `${estoqueSolicitacoesRespondidas} solicitação${estoqueSolicitacoesRespondidas > 1 ? 'ões' : ''} de estoque respondida${estoqueSolicitacoesRespondidas > 1 ? 's' : ''}`,
      );
    }

    if (!dependencies.length) {
      return null;
    }

    return `Não foi possível remover o usuário porque existem registros vinculados: ${dependencies.join(', ')}.`;
  }
}
