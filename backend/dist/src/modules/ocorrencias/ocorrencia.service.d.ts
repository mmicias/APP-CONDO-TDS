import { PrismaService } from '../../database/prisma.service';
import { CreateOcorrenciaDto } from './dto/create-ocorrencia.dto';
export declare class OcorrenciasService {
    private prisma;
    constructor(prisma: PrismaService);
    createOcorrencia(userId: string, dto: CreateOcorrenciaDto, file?: any): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }>;
    create(data: any): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }>;
    findAll(): Promise<({
        morador: {
            nome: string;
            apto: string;
        };
    } & {
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    })[]>;
    findByUser(moradorId: string): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }[]>;
    updateStatus(id: string, status: string): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }>;
    remove(id: string): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        descricao: string;
        local: string;
        fotoURL: string | null;
        status: string;
        updatedAt: Date;
        moradorId: string;
    }>;
}
