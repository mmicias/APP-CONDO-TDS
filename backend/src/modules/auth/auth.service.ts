import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from './mail.service';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private MailService: MailService,
    private prisma: PrismaService,
  ) {}

  // LOGIN: Agora usando 'password' para bater com o DTO e Frontend
  async signIn(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: { id: user.id, nome: user.nome, role: user.role },
    };
  }

  async register(data: RegisterDto) {
    try {
      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await this.prisma.user.create({
        data: {
          nome: data.nome,
          email: data.email,
          cpf: data.cpf,
          apto: data.apto,
          bloco: data.bloco,
          password: hashedPassword,
          role: 'MORADOR',
        },
      });

      return {
        id: user.id,
        nome: user.nome,
        email: user.email,
        role: user.role,
      };
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('E-mail ou CPF já existe.');
      }
      throw error;
    }
  }

  // RESET DE SENHA: Lógica original preservada
  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return { message: "Instruções enviadas se o e-mail existir." };

    const token = uuidv4();
    const expires = new Date();
    expires.setHours(expires.getHours() + 1);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { resetToken: token, resetTokenExp: expires }
    });

    await this.MailService.sendResetPassword(email, token);
    return { message: "E-mail enviado com sucesso!" };
  }

  async resetPassword(token: string, novaSenha: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        resetToken: token,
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
}
