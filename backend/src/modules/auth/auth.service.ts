import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { User } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from './mail.service';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

type AuthPayload = {
  sub: string;
  email: string;
  role: string;
  tenantId: string;
};

type SsePayload = AuthPayload & {
  typ: 'sse';
};

type AppPortal = 'MORADOR' | 'ZELADOR' | 'ADMIN' | 'SINDICO_PROFISSIONAL' | 'SUPER_ADMIN';
type OtpChannel = 'SMS' | 'WHATSAPP';
type ForgotPasswordChannel = 'EMAIL' | 'WHATSAPP';

type OtpRequestContext = {
  ip?: string;
  userAgent?: string;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async signIn(identifier: string, password: string, portal?: AppPortal, tenantIdInput?: string) {
    const requestedPortal = portal ? this.normalizePortal(portal) : undefined;
    const tenantId =
      requestedPortal === 'SUPER_ADMIN' || requestedPortal === 'SINDICO_PROFISSIONAL'
        ? undefined
        : await this.resolveTenantId(tenantIdInput);
    const candidates = await this.findUsersForSignIn(identifier, requestedPortal, tenantId);
    const user = await this.resolveUserByPassword(candidates, password);

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const userRole = this.normalizePortal(user.role);

    const moradorModuleEnabled = this.configService.get<string>('ENABLE_MORADOR_MODULE') !== 'false';
    if (!moradorModuleEnabled && userRole === 'MORADOR') {
      throw new UnauthorizedException('Portal do morador temporariamente indisponível');
    }

    if (requestedPortal && userRole !== requestedPortal) {
      throw new UnauthorizedException('Credenciais inválidas para o portal selecionado');
    }

    const resolvedTenantId =
      requestedPortal === 'SINDICO_PROFISSIONAL'
        ? await this.resolveProfessionalTenantId(user.id, tenantIdInput)
        : user.tenantId || this.getDefaultTenantId();
    const payload: AuthPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: resolvedTenantId,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: { id: user.id, nome: user.nome, role: user.role, tenantId: resolvedTenantId },
    };
  }

  async getSessionUser(userId: string, tenantId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, nome: true, role: true },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    return {
      id: user.id,
      nome: user.nome,
      role: user.role,
      tenantId,
    };
  }

  async requestLoginOtp(
    phone: string,
    channel?: OtpChannel,
    portal?: 'MORADOR',
    context: OtpRequestContext = {},
    tenantIdInput?: string,
  ) {
    this.assertPhoneOtpEnabled();

    const normalizedPortal = this.normalizePortal(portal || 'MORADOR');
    if (normalizedPortal !== 'MORADOR') {
      throw new BadRequestException('Portal inválido para login por telefone');
    }

    const normalizedPhone = this.normalizePhoneE164(phone);
    const normalizedChannel = this.normalizeOtpChannel(channel || 'WHATSAPP');
    const otpProvider = this.getOtpProvider();
    const requestedTenantId = await this.resolveTenantId(tenantIdInput);
    const user = await this.findPreferredUserByPhone(normalizedPhone, normalizedPortal, requestedTenantId);
    const tenantId = user?.tenantId || requestedTenantId;
    const now = new Date();

    const requestIp = this.normalizeRequestIp(context.ip);
    const requestUa = this.truncateText(context.userAgent, 300);

    await this.assertOtpRateLimit({ tenantId, phoneE164: normalizedPhone, requestIp });

    const latestActiveChallenge = await this.findLatestActiveOtpChallenge({
      tenantId,
      phoneE164: normalizedPhone,
      portal: normalizedPortal,
    });
    this.assertOtpResendCooldown(latestActiveChallenge?.nextResendAt, now);

    const expiresInSec = this.getOtpTtlSeconds();
    const retryAfterSec = this.getOtpResendCooldownSeconds();
    const maxAttempts = this.getOtpMaxAttempts();

    const challengeId = randomUUID();
    const code = this.generateOtpCode();
    const codeHash = this.hashOtpCode(challengeId, code);

    await this.prisma.$transaction(async (tx) => {
      if (latestActiveChallenge) {
        await tx.authOtpChallenge.updateMany({
          where: {
            tenantId,
            phoneE164: normalizedPhone,
            portal: normalizedPortal,
            consumedAt: null,
            expiresAt: { gt: now },
          },
          data: { consumedAt: now },
        });
      }

      await tx.authOtpChallenge.create({
        data: {
          id: challengeId,
          tenantId,
          userId: user?.id,
          portal: normalizedPortal,
          phoneE164: normalizedPhone,
          channel: normalizedChannel,
          codeHash,
          expiresAt: new Date(now.getTime() + expiresInSec * 1000),
          maxAttempts,
          resendCount: latestActiveChallenge ? latestActiveChallenge.resendCount + 1 : 0,
          nextResendAt: new Date(now.getTime() + retryAfterSec * 1000),
          requestIp,
          requestUa,
        },
      });
    });

    if (user) {
      try {
        const providerMessageId = await this.sendOtpCode({
          challengeId,
          channel: normalizedChannel,
          phoneE164: normalizedPhone,
          code,
        });

        if (providerMessageId) {
          await this.prisma.authOtpChallenge.update({
            where: { id: challengeId },
            data: { providerMessageId },
          });
        }
      } catch (error) {
        this.logger.error(
          `Falha no envio OTP para ${this.maskPhone(normalizedPhone)}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    } else {
      this.logger.log(`Solicitação OTP para telefone não cadastrado: ${this.maskPhone(normalizedPhone)}`);
    }

    return {
      challengeId,
      expiresInSec,
      retryAfterSec,
      ...(otpProvider === 'mock' && this.shouldExposeDevOtpCode() ? { devCode: code } : {}),
    };
  }

  async verifyLoginOtp(challengeId: string, code: string, portal?: 'MORADOR') {
    this.assertPhoneOtpEnabled();

    const normalizedPortal = this.normalizePortal(portal || 'MORADOR');
    if (normalizedPortal !== 'MORADOR') {
      throw new UnauthorizedException('Código inválido ou expirado');
    }

    const challenge = await this.prisma.authOtpChallenge.findUnique({ where: { id: challengeId } });
    const now = new Date();

    if (
      !challenge ||
      challenge.portal !== normalizedPortal ||
      challenge.consumedAt ||
      challenge.expiresAt <= now ||
      challenge.attempts >= challenge.maxAttempts
    ) {
      throw new UnauthorizedException('Código inválido ou expirado');
    }

    const receivedCodeHash = this.hashOtpCode(challengeId, code);
    const validCode = this.safeHashEquals(receivedCodeHash, challenge.codeHash);

    if (!validCode) {
      const nextAttempts = challenge.attempts + 1;

      await this.prisma.authOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          attempts: nextAttempts,
          consumedAt: nextAttempts >= challenge.maxAttempts ? now : null,
        },
      });

      throw new UnauthorizedException('Código inválido ou expirado');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        tenantId: challenge.tenantId,
        phoneE164: challenge.phoneE164,
        role: normalizedPortal,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Código inválido ou expirado');
    }

    const moradorModuleEnabled = this.configService.get<string>('ENABLE_MORADOR_MODULE') !== 'false';
    if (!moradorModuleEnabled && normalizedPortal === 'MORADOR') {
      throw new UnauthorizedException('Portal do morador temporariamente indisponível');
    }

    const tenantId = user.tenantId || this.getDefaultTenantId();
    const verifiedAt = user.phoneVerifiedAt || now;

    await this.prisma.$transaction([
      this.prisma.authOtpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: now },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          phoneE164: challenge.phoneE164,
          phoneVerifiedAt: verifiedAt,
        },
      }),
    ]);

    const payload: AuthPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: { id: user.id, nome: user.nome, role: user.role, tenantId },
    };
  }

  async createSseToken(user: AuthPayload) {
    const sseTtl = this.configService.get<string>('SSE_TOKEN_TTL') || '10m';
    const payload: SsePayload = {
      sub: user.sub,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      typ: 'sse',
    };

    return {
      sse_token: await this.jwtService.signAsync(payload, { expiresIn: sseTtl as any }),
      expires_in: sseTtl,
    };
  }

  async verifySseToken(token: string): Promise<SsePayload> {
    let payload: SsePayload;

    try {
      payload = await this.jwtService.verifyAsync<SsePayload>(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Token SSE inválido');
    }

    if (payload.typ !== 'sse' || !payload.tenantId) {
      throw new UnauthorizedException('Token SSE inválido');
    }

    return payload;
  }

  async register(data: RegisterDto) {
    const moradorModuleEnabled = this.configService.get<string>('ENABLE_MORADOR_MODULE') !== 'false';
    if (!moradorModuleEnabled) {
      throw new UnauthorizedException('Cadastro de morador temporariamente indisponível');
    }

    const normalizedEmail = this.normalizeEmail(data.email);
    if (!normalizedEmail) {
      throw new BadRequestException('E-mail inválido');
    }
    const normalizedPhone = data.phone ? this.normalizePhoneE164(data.phone) : undefined;
    const normalizedCpf = this.normalizeCpf(data.cpf);
    const tenantId = await this.resolveTenantId(data.tenantId);
    const nome = this.normalizeRequiredText(data.nome, 'Nome');
    const apto = this.normalizeRequiredText(data.apto, 'Apartamento');
    const bloco = this.normalizeRequiredText(data.bloco, 'Bloco');

    if (normalizedCpf.length !== 11) {
      throw new BadRequestException('CPF inválido');
    }

    try {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await this.prisma.user.create({
        data: {
          nome,
          email: normalizedEmail,
          cpf: normalizedCpf,
          apto,
          bloco,
          phoneE164: normalizedPhone,
          password: hashedPassword,
          role: 'MORADOR',
          tenantId,
        },
      });

      return {
        id: user.id,
        nome: user.nome,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        phoneE164: user.phoneE164,
      };
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new ConflictException(this.buildMoradorRegisterConflictMessage(error));
      }
      throw error;
    }
  }

  async forgotPassword(email?: string, phone?: string, channel?: ForgotPasswordChannel, tenantIdInput?: string) {
    const selectedChannel = this.normalizeForgotPasswordChannel(channel);
    const genericResponse = {
      message:
        selectedChannel === 'WHATSAPP'
          ? 'Se o telefone existir, você receberá instruções para redefinir a senha.'
          : 'Se o e-mail existir, você receberá instruções para redefinir a senha.',
    };

    const normalizedEmail = this.normalizeEmail(email || '');
    const normalizedPhone = phone ? this.normalizePhoneE164(phone) : undefined;
    const tenantId = await this.resolveTenantId(tenantIdInput);

    if (selectedChannel === 'EMAIL' && !normalizedEmail) {
      return genericResponse;
    }
    if (selectedChannel === 'WHATSAPP' && !normalizedPhone) {
      return genericResponse;
    }

    try {
      const user =
        selectedChannel === 'WHATSAPP'
          ? await this.findUserForPasswordResetByPhone(normalizedPhone as string, tenantId)
          : await this.findUserForPasswordResetByEmail(normalizedEmail, tenantId);

      if (!user) {
        return genericResponse;
      }

      const token = randomBytes(32).toString('hex');
      const tokenHash = this.hashResetToken(token);
      const expires = new Date();
      expires.setHours(expires.getHours() + 1);

      await this.prisma.user.update({
        where: { id: user.id },
        data: { resetToken: tokenHash, resetTokenExp: expires },
      });

      if (selectedChannel === 'WHATSAPP') {
        await this.mailService.sendResetPasswordWhatsApp(user.phoneE164 || (normalizedPhone as string), token);
      } else {
        await this.mailService.sendResetPassword(user.email, token);
      }

      if (this.shouldExposeDevResetToken()) {
        return {
          ...genericResponse,
          devResetToken: token,
          devChannel: selectedChannel,
        };
      }
    } catch (error) {
      this.logger.error(
        `Falha ao iniciar fluxo de recuperação de senha (${selectedChannel})`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return genericResponse;
  }

  async resetPassword(token: string, novaSenha: string) {
    if (!token || !token.trim()) {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }

    const tokenHash = this.hashResetToken(token);
    const user = await this.prisma.user.findFirst({
      where: {
        resetToken: tokenHash,
        resetTokenExp: { gt: new Date() },
      },
    });

    if (!user) throw new UnauthorizedException('Token inválido ou expirado.');

    const hashedPassword = await bcrypt.hash(novaSenha, 10);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExp: null,
      },
    });

    return { message: 'Senha atualizada com sucesso!' };
  }

  private normalizeEmail(email: string): string {
    return (email || '').trim().toLowerCase();
  }

  private normalizeTenantId(tenantId?: string): string | undefined {
    const normalized = (tenantId || '').trim();
    return normalized || undefined;
  }

  private normalizeMatricula(matricula: string): string {
    return (matricula || '').trim().toUpperCase();
  }

  private async findUserForPasswordResetByEmail(email: string, preferredTenantId?: string): Promise<User | null> {
    if (!email) return null;

    const users = await this.prisma.user.findMany({
      where: {
        email,
        ...(preferredTenantId ? { tenantId: preferredTenantId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return this.prioritizeUsersByTenant(users, preferredTenantId)[0] ?? null;
  }

  private async findUserForPasswordResetByPhone(phoneE164: string, preferredTenantId?: string): Promise<User | null> {
    if (!phoneE164) return null;

    const users = await this.prisma.user.findMany({
      where: {
        phoneE164,
        role: 'MORADOR',
        ...(preferredTenantId ? { tenantId: preferredTenantId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return this.prioritizeUsersByTenant(users, preferredTenantId)[0] ?? null;
  }

  private async findUsersForSignIn(identifier: string, portal?: AppPortal, preferredTenantId?: string): Promise<User[]> {
    const rawIdentifier = (identifier || '').trim();

    if (!rawIdentifier) {
      return [];
    }

    if (portal === 'ZELADOR' && !rawIdentifier.includes('@')) {
      const matricula = this.normalizeMatricula(rawIdentifier);
      if (!matricula) return [];

      const users = await this.prisma.user.findMany({
        where: {
          role: 'ZELADOR',
          cpf: matricula,
          ...(preferredTenantId ? { tenantId: preferredTenantId } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });

      return this.prioritizeUsersByTenant(users, preferredTenantId);
    }

    const normalizedEmail = this.normalizeEmail(rawIdentifier);
    const users = await this.prisma.user.findMany({
      where: {
        email: normalizedEmail,
        ...(portal === 'SINDICO_PROFISSIONAL' ? { role: 'SINDICO_PROFISSIONAL' } : {}),
        ...(portal === 'SUPER_ADMIN' ? { role: 'SUPER_ADMIN' } : {}),
        ...(portal !== 'SUPER_ADMIN' && portal !== 'SINDICO_PROFISSIONAL' && preferredTenantId
          ? { tenantId: preferredTenantId }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return portal === 'SUPER_ADMIN' || portal === 'SINDICO_PROFISSIONAL'
      ? users
      : this.prioritizeUsersByTenant(users, preferredTenantId);
  }

  private async resolveUserByPassword(users: User[], password: string): Promise<User | null> {
    for (const user of users) {
      if (await bcrypt.compare(password, user.password)) {
        return user;
      }
    }

    return null;
  }

  private async findPreferredUserByPhone(
    phoneE164: string,
    role: AppPortal,
    preferredTenantId?: string,
  ): Promise<User | null> {
    const users = await this.prisma.user.findMany({
      where: {
        phoneE164,
        role,
        ...(preferredTenantId ? { tenantId: preferredTenantId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return this.prioritizeUsersByTenant(users, preferredTenantId)[0] ?? null;
  }

  private prioritizeUsersByTenant(users: User[], preferredTenantId?: string): User[] {
    const defaultTenantId = this.getDefaultTenantId();
    const uniqueUsers = new Map<string, User>();

    for (const user of users) {
      if (!uniqueUsers.has(user.id)) {
        uniqueUsers.set(user.id, user);
      }
    }

    return Array.from(uniqueUsers.values()).sort((left, right) => {
      const leftPriority = left.tenantId === preferredTenantId ? 0 : left.tenantId === defaultTenantId ? 1 : 2;
      const rightPriority = right.tenantId === preferredTenantId ? 0 : right.tenantId === defaultTenantId ? 1 : 2;

      if (leftPriority !== rightPriority) {
        return leftPriority - rightPriority;
      }

      return right.createdAt.getTime() - left.createdAt.getTime();
    });
  }

  private async resolveTenantId(tenantIdInput?: string): Promise<string> {
    const normalizedTenantId = this.normalizeTenantId(tenantIdInput);
    if (!normalizedTenantId) {
      return this.getDefaultTenantId();
    }

    const tenant = await this.prisma.condominio.findFirst({
      where: {
        id: normalizedTenantId,
        ativo: true,
      },
      select: { id: true },
    });

    if (!tenant) {
      throw new BadRequestException('Condomínio inválido');
    }

    return tenant.id;
  }

  private normalizeCpf(cpf: string): string {
    return (cpf || '').replace(/\D/g, '');
  }

  private normalizePortal(portal: unknown): AppPortal {
    const normalized = String(portal || '').trim().toUpperCase();
    if (
      normalized === 'MORADOR' ||
      normalized === 'ZELADOR' ||
      normalized === 'ADMIN' ||
      normalized === 'SINDICO_PROFISSIONAL' ||
      normalized === 'SUPER_ADMIN'
    ) {
      return normalized;
    }
    throw new BadRequestException('Portal inválido');
  }

  async switchTenant(userId: string, role: string, tenantIdInput: string) {
    const normalizedRole = String(role || '').trim().toUpperCase();
    const tenantId = await this.resolveTenantId(tenantIdInput);

    if (normalizedRole === 'SINDICO_PROFISSIONAL') {
      const allowed = await this.prisma.userCondominioAcesso.findFirst({
        where: { userId, tenantId },
        select: { id: true },
      });

      if (!allowed) {
        throw new UnauthorizedException('Você não possui acesso ao condomínio selecionado.');
      }
    } else if (normalizedRole !== 'SUPER_ADMIN') {
      throw new UnauthorizedException('Troca de condomínio não disponível para este perfil.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, nome: true, email: true, role: true },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    const payload: AuthPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: { id: user.id, nome: user.nome, role: user.role, tenantId },
    };
  }

  private async resolveProfessionalTenantId(userId: string, tenantIdInput?: string): Promise<string> {
    const requestedTenantId = this.normalizeTenantId(tenantIdInput);
    const accesses = await this.prisma.userCondominioAcesso.findMany({
      where: { userId },
      select: { tenantId: true },
      orderBy: { createdAt: 'asc' },
    });

    if (!accesses.length) {
      throw new UnauthorizedException('Nenhum condomínio vinculado ao perfil profissional.');
    }

    if (requestedTenantId) {
      const matched = accesses.find((item) => item.tenantId === requestedTenantId);
      if (!matched) {
        throw new UnauthorizedException('Condomínio inválido para a carteira da síndica profissional.');
      }
      return requestedTenantId;
    }

    if (accesses.length === 1) {
      return accesses[0].tenantId;
    }

    throw new BadRequestException('Selecione o condomínio para continuar.');
  }

  private normalizeForgotPasswordChannel(channel?: unknown): ForgotPasswordChannel {
    const normalized = String(channel || 'EMAIL').trim().toUpperCase();
    if (normalized === 'EMAIL' || normalized === 'WHATSAPP') {
      return normalized;
    }
    throw new BadRequestException('Canal inválido para recuperação de senha');
  }

  private normalizeOtpChannel(channel: unknown): OtpChannel {
    const normalized = String(channel || '').trim().toUpperCase();
    if (normalized !== 'SMS' && normalized !== 'WHATSAPP') {
      throw new BadRequestException('Canal OTP inválido');
    }

    const allowedChannels = this.getAllowedOtpChannels();
    if (!allowedChannels.includes(normalized as OtpChannel)) {
      throw new BadRequestException('Canal OTP indisponível no momento');
    }

    return normalized as OtpChannel;
  }

  private getAllowedOtpChannels(): OtpChannel[] {
    const raw = (this.configService.get<string>('OTP_ALLOWED_CHANNELS') || 'SMS,WHATSAPP')
      .split(',')
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean);

    const filtered = raw.filter((item): item is OtpChannel => item === 'SMS' || item === 'WHATSAPP');
    return filtered.length ? filtered : ['SMS', 'WHATSAPP'];
  }

  private normalizePhoneE164(phone: string): string {
    const input = (phone || '').trim();
    if (!input) {
      throw new BadRequestException('Telefone inválido');
    }

    let digits = input.replace(/\D/g, '');
    let hasInternationalPrefix = input.startsWith('+');

    if (digits.startsWith('00')) {
      digits = digits.slice(2);
      hasInternationalPrefix = true;
    }

    if (!hasInternationalPrefix && (digits.length === 10 || digits.length === 11)) {
      digits = `55${digits}`;
    }

    const normalized = `+${digits}`;
    if (!/^\+\d{10,15}$/.test(normalized)) {
      throw new BadRequestException('Telefone inválido');
    }

    return normalized;
  }

  private normalizeRequestIp(ip?: string): string | undefined {
    if (!ip) return undefined;
    const normalized = ip.split(',')[0]?.trim() || '';
    return this.truncateText(normalized, 80);
  }

  private buildMoradorRegisterConflictMessage(error: any): string {
    const targets = this.extractUniqueTargets(error);
    const hasEmail = this.hasUniqueTarget(targets, 'email');
    const hasCpf = this.hasUniqueTarget(targets, 'cpf');
    const hasPhone = this.hasUniqueTarget(targets, 'phonee164') || this.hasUniqueTarget(targets, 'phone');

    if (hasEmail && hasCpf && hasPhone) return 'E-mail, CPF e telefone já cadastrados.';
    if (hasEmail && hasCpf) return 'E-mail e CPF já cadastrados.';
    if (hasEmail && hasPhone) return 'E-mail e telefone já cadastrados.';
    if (hasCpf && hasPhone) return 'CPF e telefone já cadastrados.';
    if (hasEmail) return 'E-mail já cadastrado.';
    if (hasCpf) return 'CPF já cadastrado.';
    if (hasPhone) return 'Telefone já cadastrado.';
    return 'Já existe um cadastro com esses dados.';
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

  private truncateText(value?: string, max = 255): string | undefined {
    if (!value) return undefined;
    const normalized = value.trim();
    if (!normalized) return undefined;
    return normalized.length > max ? normalized.slice(0, max) : normalized;
  }

  private assertPhoneOtpEnabled() {
    const enabled = this.configService.get<string>('ENABLE_MORADOR_PHONE_OTP') !== 'false';
    if (!enabled) {
      throw new UnauthorizedException('Login por telefone temporariamente indisponível');
    }
  }

  private getOtpTtlSeconds(): number {
    return this.getEnvInt('OTP_TTL_SECONDS', 300, 60, 900);
  }

  private getOtpResendCooldownSeconds(): number {
    return this.getEnvInt('OTP_RESEND_COOLDOWN_SECONDS', 30, 10, 300);
  }

  private getOtpMaxAttempts(): number {
    return this.getEnvInt('OTP_MAX_ATTEMPTS', 5, 3, 10);
  }

  private getEnvInt(key: string, fallback: number, min: number, max: number): number {
    const raw = this.configService.get<string>(key);
    const parsed = Number(raw);

    if (!Number.isFinite(parsed)) {
      return fallback;
    }

    const bounded = Math.floor(parsed);
    return Math.max(min, Math.min(max, bounded));
  }

  private async findLatestActiveOtpChallenge(params: {
    tenantId: string;
    phoneE164: string;
    portal: 'MORADOR';
  }) {
    const now = new Date();

    return this.prisma.authOtpChallenge.findFirst({
      where: {
        tenantId: params.tenantId,
        phoneE164: params.phoneE164,
        portal: params.portal,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        nextResendAt: true,
        resendCount: true,
      },
    });
  }

  private assertOtpResendCooldown(nextResendAt?: Date | null, referenceDate = new Date()) {
    if (!nextResendAt || nextResendAt <= referenceDate) {
      return;
    }

    const retryAfterSec = Math.max(1, Math.ceil((nextResendAt.getTime() - referenceDate.getTime()) / 1000));
    throw new HttpException(
      {
        message: 'Aguarde antes de solicitar um novo código.',
        retryAfterSec,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private async assertOtpRateLimit(params: { tenantId: string; phoneE164: string; requestIp?: string }) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const perPhoneLimit = this.getEnvInt('OTP_MAX_REQUESTS_PER_PHONE_PER_HOUR', 10, 1, 500);
    const perIpLimit = this.getEnvInt('OTP_MAX_REQUESTS_PER_IP_PER_HOUR', 30, 1, 1000);

    const countByPhone = await this.prisma.authOtpChallenge.count({
      where: {
        tenantId: params.tenantId,
        phoneE164: params.phoneE164,
        createdAt: { gte: oneHourAgo },
      },
    });

    if (countByPhone >= perPhoneLimit) {
      throw new HttpException('Muitas tentativas. Tente novamente mais tarde.', HttpStatus.TOO_MANY_REQUESTS);
    }

    if (params.requestIp) {
      const countByIp = await this.prisma.authOtpChallenge.count({
        where: {
          tenantId: params.tenantId,
          requestIp: params.requestIp,
          createdAt: { gte: oneHourAgo },
        },
      });

      if (countByIp >= perIpLimit) {
        throw new HttpException('Muitas tentativas. Tente novamente mais tarde.', HttpStatus.TOO_MANY_REQUESTS);
      }
    }
  }

  private generateOtpCode(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  private hashOtpCode(challengeId: string, code: string): string {
    const pepper = this.configService.get<string>('OTP_CODE_PEPPER') || this.configService.get<string>('JWT_SECRET') || '';
    return createHash('sha256').update(`${challengeId}:${(code || '').trim()}:${pepper}`).digest('hex');
  }

  private safeHashEquals(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left || '', 'hex');
    const rightBuffer = Buffer.from(right || '', 'hex');

    if (!leftBuffer.length || !rightBuffer.length || leftBuffer.length !== rightBuffer.length) {
      return false;
    }

    return timingSafeEqual(leftBuffer, rightBuffer);
  }
  private async sendOtpCode(payload: {
    challengeId: string;
    phoneE164: string;
    channel: OtpChannel;
    code: string;
  }): Promise<string | undefined> {
    const provider = this.getOtpProvider();

    if (provider === 'mock') {
      return this.sendOtpCodeMock(payload);
    }

    if (provider === 'twilio') {
      return this.sendOtpCodeTwilio(payload);
    }

    this.logger.warn(`Provider OTP "${provider}" não configurado, usando fallback mock.`);
    return this.sendOtpCodeMock(payload);
  }

  private async sendOtpCodeTwilio(payload: {
    challengeId: string;
    phoneE164: string;
    channel: OtpChannel;
    code: string;
  }): Promise<string> {
    const accountSid = this.requireConfig('TWILIO_ACCOUNT_SID');
    const authToken = this.requireConfig('TWILIO_AUTH_TOKEN');

    const to = payload.channel === 'WHATSAPP' ? `whatsapp:${payload.phoneE164}` : payload.phoneE164;
    const from =
      payload.channel === 'WHATSAPP'
        ? this.normalizeTwilioWhatsAppFrom(this.requireConfig('TWILIO_WHATSAPP_FROM'))
        : this.requireConfig('TWILIO_FROM_SMS');

    const otpTtlMinutes = Math.max(1, Math.ceil(this.getOtpTtlSeconds() / 60));
    const messageBody = `Condomínio Terra do Sol: código ${payload.code}. Válido por ${otpTtlMinutes} minuto${otpTtlMinutes > 1 ? 's' : ''}.`;

    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const form = new URLSearchParams();
    form.set('To', to);
    form.set('From', from);
    form.set('Body', messageBody);

    try {
      const response = await axios.post(endpoint, form.toString(), {
        auth: {
          username: accountSid,
          password: authToken,
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        timeout: 10000,
      });

      const sid = String(response.data?.sid || '').trim();
      if (!sid) {
        throw new Error('Twilio não retornou SID da mensagem');
      }

      this.logger.log(
        `[OTP-TWILIO] challenge=${payload.challengeId} channel=${payload.channel} phone=${this.maskPhone(payload.phoneE164)} sid=${sid}`,
      );

      return sid;
    } catch (error) {
      const status = (error as any)?.response?.status;
      const detail = (error as any)?.response?.data?.message || (error as Error)?.message || 'erro desconhecido';
      throw new Error(`Falha no envio OTP via Twilio (status=${status ?? 'n/a'}): ${detail}`);
    }
  }

  private getOtpProvider(): string {
    return (this.configService.get<string>('OTP_PROVIDER') || 'mock').trim().toLowerCase();
  }

  private shouldExposeDevOtpCode(): boolean {
    const isProd = (this.configService.get<string>('NODE_ENV') || 'development').toLowerCase() === 'production';
    if (isProd) return false;

    return this.configService.get<string>('OTP_DEV_EXPOSE_CODE') === 'true';
  }

  private requireConfig(key: string): string {
    const value = (this.configService.get<string>(key) || '').trim();
    if (!value) {
      throw new Error(`${key} não configurado`);
    }

    return value;
  }

  private normalizeTwilioWhatsAppFrom(value: string): string {
    const normalized = value.trim();
    return normalized.startsWith('whatsapp:') ? normalized : `whatsapp:${normalized}`;
  }

  private async sendOtpCodeMock(payload: {
    challengeId: string;
    phoneE164: string;
    channel: OtpChannel;
    code: string;
  }): Promise<string> {
    const nodeEnv = (this.configService.get<string>('NODE_ENV') || 'development').toLowerCase();
    const target = this.maskPhone(payload.phoneE164);

    if (nodeEnv === 'production') {
      this.logger.log(`[OTP-MOCK] challenge=${payload.challengeId} channel=${payload.channel} phone=${target}`);
    } else {
      this.logger.log(
        `[OTP-MOCK] challenge=${payload.challengeId} channel=${payload.channel} phone=${target} code=${payload.code}`,
      );
    }

    return `mock-${payload.challengeId}`;
  }

  private maskPhone(phoneE164: string): string {
    const digits = (phoneE164 || '').replace(/\D/g, '');
    if (digits.length <= 4) return phoneE164;
    const visibleTail = digits.slice(-4);
    const maskedHead = '*'.repeat(Math.max(0, digits.length - 4));
    return `+${maskedHead}${visibleTail}`;
  }

  private hashResetToken(token: string): string {
    return createHash('sha256').update((token || '').trim()).digest('hex');
  }

  private getDefaultTenantId(): string {
    return (this.configService.get<string>('TENANT_DEFAULT_ID') || 'tenant-default').trim() || 'tenant-default';
  }

  private shouldExposeDevResetToken(): boolean {
    return this.configService.get<string>('RESET_DEV_EXPOSE_TOKEN') === 'true';
  }

  private normalizeRequiredText(value: string, fieldLabel: string): string {
    const normalized = (value || '').trim();
    if (!normalized) {
      throw new BadRequestException(`${fieldLabel} é obrigatório`);
    }
    return normalized;
  }
}
