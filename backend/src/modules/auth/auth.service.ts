import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from './mail.service';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { ConfigService } from '@nestjs/config';

type AuthPayload = {
  sub: string;
  email: string;
  role: string;
  tenantId: string;
};

type SsePayload = AuthPayload & {
  typ: 'sse';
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

  async signIn(email: string, password: string, portal?: 'MORADOR' | 'ZELADOR' | 'ADMIN') {
    const normalizedEmail = this.normalizeEmail(email);
    const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const moradorModuleEnabled = this.configService.get<string>('ENABLE_MORADOR_MODULE') !== 'false';
    if (!moradorModuleEnabled && String(user.role).toUpperCase() === 'MORADOR') {
      throw new UnauthorizedException('Portal do morador temporariamente indisponível');
    }

    if (portal && String(user.role).toUpperCase() !== String(portal).toUpperCase()) {
      throw new UnauthorizedException('Credenciais inválidas para o portal selecionado');
    }

    const tenantId = user.tenantId || this.getDefaultTenantId();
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
    const normalizedEmail = this.normalizeEmail(data.email);
    const normalizedCpf = this.normalizeCpf(data.cpf);

    if (normalizedCpf.length !== 11) {
      throw new BadRequestException('CPF inválido');
    }

    try {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await this.prisma.user.create({
        data: {
          nome: data.nome,
          email: normalizedEmail,
          cpf: normalizedCpf,
          apto: data.apto,
          bloco: data.bloco,
          password: hashedPassword,
          role: 'MORADOR',
          tenantId: this.getDefaultTenantId(),
        },
      });

      return {
        id: user.id,
        nome: user.nome,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      };
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new ConflictException('E-mail ou CPF já existe.');
      }
      throw error;
    }
  }

  async forgotPassword(email: string) {
    const genericResponse = { message: 'Se o e-mail existir, você receberá instruções para redefinir a senha.' };
    const normalizedEmail = this.normalizeEmail(email);

    if (!normalizedEmail) {
      return genericResponse;
    }

    try {
      const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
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

      await this.mailService.sendResetPassword(normalizedEmail, token);
    } catch (error) {
      this.logger.error(
        'Falha ao iniciar fluxo de recuperação de senha',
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

  private normalizeCpf(cpf: string): string {
    return (cpf || '').replace(/\D/g, '');
  }

  private hashResetToken(token: string): string {
    return createHash('sha256').update((token || '').trim()).digest('hex');
  }

  private getDefaultTenantId(): string {
    return (this.configService.get<string>('TENANT_DEFAULT_ID') || 'tenant-default').trim() || 'tenant-default';
  }
}
