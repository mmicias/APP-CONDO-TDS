import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { MailService } from './mail.service';
export declare class AuthService {
    private jwtService;
    private MailService;
    private prisma;
    constructor(jwtService: JwtService, MailService: MailService, prisma: PrismaService);
    signIn(email: string, password: string): Promise<{
        access_token: string;
        user: {
            id: string;
            nome: string;
            role: import(".prisma/client").$Enums.Role;
        };
    }>;
    forgotPassword(email: string): Promise<{
        message: string;
    }>;
    resetPassword(token: string, novaSenha: string): Promise<{
        message: string;
    }>;
}
