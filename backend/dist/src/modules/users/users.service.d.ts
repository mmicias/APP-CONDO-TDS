import { PrismaService } from '../../database/prisma.service';
export declare class UsersService {
    private prisma;
    constructor(prisma: PrismaService);
    create(data: any): Promise<{
        id: string;
        email: string;
        cpf: string;
        password: string;
        nome: string;
        apto: string;
        bloco: string;
        role: import(".prisma/client").$Enums.Role;
        resetToken: string | null;
        resetTokenExp: Date | null;
        createdAt: Date;
    }>;
    findAll(): Promise<{
        id: string;
        email: string;
        cpf: string;
        nome: string;
        apto: string;
        bloco: string;
        role: import(".prisma/client").$Enums.Role;
    }[]>;
    update(id: string, data: any): Promise<{
        id: string;
        email: string;
        cpf: string;
        password: string;
        nome: string;
        apto: string;
        bloco: string;
        role: import(".prisma/client").$Enums.Role;
        resetToken: string | null;
        resetTokenExp: Date | null;
        createdAt: Date;
    }>;
    remove(id: string): Promise<{
        id: string;
        email: string;
        cpf: string;
        password: string;
        nome: string;
        apto: string;
        bloco: string;
        role: import(".prisma/client").$Enums.Role;
        resetToken: string | null;
        resetTokenExp: Date | null;
        createdAt: Date;
    }>;
}
