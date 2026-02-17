import { PrismaService } from '../../database/prisma.service';
export declare class AnunciosService {
    private prisma;
    constructor(prisma: PrismaService);
    create(dto: any, adminId: string, fileUrl: string): Promise<{
        id: string;
        titulo: string;
        descricao: string;
        imagemUrl: string | null;
        whatsapp: string | null;
        categoria: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        adminId: string;
    }>;
    findAll(): Promise<{
        id: string;
        titulo: string;
        descricao: string;
        imagemUrl: string | null;
        whatsapp: string | null;
        categoria: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        adminId: string;
    }[]>;
}
