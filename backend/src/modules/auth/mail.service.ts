import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly mailMode: 'log' | 'smtp';
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const nodeEnv = this.configService.get<string>('NODE_ENV') ?? 'development';
    const configuredMode = this.configService.get<string>('MAIL_MODE');
    this.mailMode = configuredMode === 'smtp' ? 'smtp' : nodeEnv === 'production' ? 'smtp' : 'log';

    if (this.mailMode === 'smtp') {
      const host = this.configService.get<string>('MAIL_HOST');
      const port = Number(this.configService.get<string>('MAIL_PORT') ?? 587);
      const secure = this.configService.get<string>('MAIL_SECURE') === 'true';
      const user = this.configService.get<string>('MAIL_USER');
      const pass = this.configService.get<string>('MAIL_PASS');

      if (!host || !user || !pass) {
        this.logger.warn(
          'MAIL_MODE=smtp sem MAIL_HOST/MAIL_USER/MAIL_PASS completos. Envio de e-mail ficará indisponível.',
        );
        return;
      }

      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
      });
    } else {
      this.logger.log('MAIL_MODE=log habilitado. E-mails não serão enviados externamente.');
    }
  }

  async sendResetPassword(email: string, token: string) {
    const frontendUrl = (this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:5173').replace(/\/$/, '');
    const url = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    const from = this.configService.get<string>('MAIL_FROM') ?? 'no-reply@localhost';

    if (this.mailMode === 'log') {
      this.logger.log(`Reset de senha (modo log) para ${email}: ${url}`);
      return;
    }

    if (!this.transporter) {
      throw new Error('Serviço de e-mail não configurado para produção.');
    }

    try {
      await this.transporter.sendMail({
        from,
        to: email,
        subject: "Recuperação de Senha - Condomínio App",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
            <h2 style="color: #1e40af;">Recuperação de Senha</h2>
            <p>Olá,</p>
            <p>Recebemos um pedido para redefinir a senha da sua conta.</p>
            <p>Clique no botão abaixo para escolher uma nova senha:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${url}" style="background-color: #1e40af; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Redefinir Senha</a>
            </div>
            <p style="font-size: 12px; color: #666;">Este link é válido por 1 hora. Se não solicitou esta alteração, pode ignorar este e-mail.</p>
          </div>
        `,
      });
      this.logger.log(`E-mail de recuperação enviado para: ${email}`);
    } catch (error) {
      this.logger.error('Erro no MailService', error instanceof Error ? error.stack : String(error));
      throw new Error('Falha ao enviar e-mail de recuperação.');
    }
  }
}
