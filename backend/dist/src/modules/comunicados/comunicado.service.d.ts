import { PrismaService } from '../../database/prisma.service';
export declare class ComunicadosService {
    private prisma;
    constructor(prisma: PrismaService);
    create(data: {
        titulo: string;
        conteudo: string;
        tipo: any;
    }): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }>;
    findAll(): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }[]>;
    update(id: string, data: any): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }>;
    remove(id: string): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }>;
}
