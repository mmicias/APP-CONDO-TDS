"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailService = void 0;
const common_1 = require("@nestjs/common");
const nodemailer = require("nodemailer");
let MailService = class MailService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: 'digitalinvetsigation10@gmail.com',
                pass: 'yykjmgumpmrrklms',
            },
        });
    }
    async sendResetPassword(email, token) {
        const url = `http://localhost:5173/reset-password?token=${token}`;
        try {
            await this.transporter.sendMail({
                from: '"Suporte Condomínio" <TEU_EMAIL_AQUI@gmail.com>',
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
            console.log('✅ E-mail enviado com sucesso para:', email);
        }
        catch (error) {
            console.error('❌ Erro no MailService:', error);
            throw new Error('Falha ao enviar e-mail de recuperação.');
        }
    }
};
exports.MailService = MailService;
exports.MailService = MailService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], MailService);
//# sourceMappingURL=mail.service.js.map