import { UsersService } from './users.service';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    findAll(): Promise<{
        id: string;
        email: string;
        cpf: string;
        nome: string;
        apto: string;
        bloco: string;
        role: import(".prisma/client").$Enums.Role;
    }[]>;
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
    update(id: string, updateData: any): Promise<{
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
