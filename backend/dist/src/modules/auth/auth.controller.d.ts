import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    signIn(loginDto: LoginDto): Promise<{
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
    resetPassword(data: {
        token: string;
        novaSenha: string;
    }): Promise<{
        message: string;
    }>;
    getProfile(req: any): any;
}
