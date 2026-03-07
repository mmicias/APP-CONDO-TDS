import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as nodemailer from 'nodemailer';

type MailMode = 'log' | 'smtp' | 'ses';
type ResetWhatsAppProvider = 'mock' | 'twilio';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly mailMode: MailMode;
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const nodeEnv = this.getEnv('NODE_ENV') || 'development';
    const configuredMode = (this.getEnv('MAIL_MODE') || '').toLowerCase();

    if (configuredMode === 'smtp' || configuredMode === 'ses' || configuredMode === 'log') {
      this.mailMode = configuredMode;
    } else {
      this.mailMode = nodeEnv === 'production' ? 'ses' : 'log';
    }

    if (this.mailMode === 'smtp') {
      this.transporter = this.buildSmtpTransport();
      if (!this.transporter) {
        this.logger.warn('MAIL_MODE=smtp sem configuração completa. Envio de e-mail ficará indisponível.');
      }
      return;
    }

    if (this.mailMode === 'ses') {
      this.transporter = this.buildSesSmtpTransport();
      if (!this.transporter) {
        this.logger.warn('MAIL_MODE=ses sem credenciais SMTP do SES. Envio de e-mail ficará indisponível.');
      } else {
        this.logger.log('MAIL_MODE=ses habilitado (SES SMTP).');
      }
      return;
    }

    this.logger.log('MAIL_MODE=log habilitado. E-mails não serão enviados externamente.');
  }

  async sendResetPassword(email: string, token: string) {
    const url = this.buildResetUrl(token);
    const from = this.getEnv('MAIL_FROM') || 'no-reply@localhost';

    if (this.mailMode === 'log') {
      this.logger.log(`Reset de senha por e-mail (modo log) para ${email}: ${url}`);
      return;
    }

    if (!this.transporter) {
      throw new Error('Serviço de e-mail não configurado para envio.');
    }

    try {
      await this.transporter.sendMail({
        from,
        to: email,
        subject: 'Recuperação de Senha - Condomínio App',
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
      this.logger.error(
        `Erro no envio de e-mail de recuperação para ${email}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new Error('Falha ao enviar e-mail de recuperação.');
    }
  }

  async sendResetPasswordWhatsApp(phone: string, token: string) {
    const normalizedPhone = this.normalizePhoneE164(phone);
    const url = this.buildResetUrl(token);
    const provider = this.resolveResetWhatsAppProvider();
    const message = `Condomínio Terra do Sol: redefina sua senha em ${url} (válido por 1 hora).`;

    if (provider === 'mock') {
      this.logger.log(`[RESET-WHATSAPP-MOCK] phone=${this.maskPhone(normalizedPhone)} link=${url}`);
      return;
    }

    await this.sendWhatsAppViaTwilio(normalizedPhone, message);
  }

  private buildSmtpTransport(): nodemailer.Transporter | null {
    const host = this.getEnv('MAIL_HOST');
    const port = Number(this.getEnv('MAIL_PORT') || 587);
    const secure = this.getEnv('MAIL_SECURE') === 'true';
    const user = this.getEnv('MAIL_USER');
    const pass = this.getEnv('MAIL_PASS');

    if (!host || !user || !pass) {
      return null;
    }

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  private buildSesSmtpTransport(): nodemailer.Transporter | null {
    const awsRegion = this.getEnv('MAIL_AWS_REGION') || this.getEnv('AWS_REGION') || 'us-east-1';
    const host = this.getEnv('MAIL_SES_SMTP_HOST') || `email-smtp.${awsRegion}.amazonaws.com`;
    const port = Number(this.getEnv('MAIL_SES_SMTP_PORT') || this.getEnv('MAIL_PORT') || 587);
    const secureRaw = this.getEnv('MAIL_SES_SMTP_SECURE');
    const secure = secureRaw ? secureRaw === 'true' : port === 465;
    const user = this.getEnv('MAIL_SES_SMTP_USER') || this.getEnv('MAIL_USER');
    const pass = this.getEnv('MAIL_SES_SMTP_PASS') || this.getEnv('MAIL_PASS');

    if (!host || !user || !pass) {
      return null;
    }

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  private resolveResetWhatsAppProvider(): ResetWhatsAppProvider {
    const preferred = (this.getEnv('RESET_WHATSAPP_PROVIDER') || '').trim().toLowerCase();
    if (preferred === 'twilio' || preferred === 'mock') {
      return preferred;
    }

    const otpProvider = (this.getEnv('OTP_PROVIDER') || '').trim().toLowerCase();
    if (otpProvider === 'twilio') {
      return 'twilio';
    }

    return 'mock';
  }

  private async sendWhatsAppViaTwilio(phoneE164: string, body: string) {
    const accountSid = this.requireConfig('TWILIO_ACCOUNT_SID');
    const authToken = this.requireConfig('TWILIO_AUTH_TOKEN');
    const from = this.normalizeTwilioWhatsAppFrom(this.requireConfig('TWILIO_WHATSAPP_FROM'));
    const to = `whatsapp:${phoneE164}`;
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    const form = new URLSearchParams();
    form.set('To', to);
    form.set('From', from);
    form.set('Body', body);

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
        throw new Error('Twilio não retornou SID');
      }

      this.logger.log(`[RESET-WHATSAPP-TWILIO] phone=${this.maskPhone(phoneE164)} sid=${sid}`);
    } catch (error) {
      const status = (error as any)?.response?.status;
      const detail = (error as any)?.response?.data?.message || (error as Error)?.message || 'erro desconhecido';
      throw new Error(`Falha no envio WhatsApp via Twilio (status=${status ?? 'n/a'}): ${detail}`);
    }
  }

  private buildResetUrl(token: string): string {
    const frontendUrl = (this.getEnv('FRONTEND_URL') || 'http://localhost:5173').replace(/\/$/, '');
    return `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
  }

  private normalizePhoneE164(phone: string): string {
    const input = (phone || '').trim();
    if (!input) {
      throw new Error('Telefone inválido');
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
      throw new Error('Telefone inválido');
    }

    return normalized;
  }

  private normalizeTwilioWhatsAppFrom(value: string): string {
    const normalized = (value || '').trim();
    return normalized.startsWith('whatsapp:') ? normalized : `whatsapp:${normalized}`;
  }

  private maskPhone(phoneE164: string): string {
    const digits = (phoneE164 || '').replace(/\D/g, '');
    if (digits.length <= 4) return phoneE164;
    const visibleTail = digits.slice(-4);
    const maskedHead = '*'.repeat(Math.max(0, digits.length - 4));
    return `+${maskedHead}${visibleTail}`;
  }

  private getEnv(key: string): string {
    return (this.configService.get<string>(key) || '').trim();
  }

  private requireConfig(key: string): string {
    const value = this.getEnv(key);
    if (!value) {
      throw new Error(`${key} não configurado`);
    }
    return value;
  }
}
