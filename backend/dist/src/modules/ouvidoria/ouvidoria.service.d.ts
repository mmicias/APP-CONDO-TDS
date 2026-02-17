import { PrismaService } from 'src/database/prisma.service';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';
export declare class OuvidoriaService {
    private prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateOuvidoriaDto, moradorId: string): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        moradorId: string;
        tipo: string;
        assunto: string;
        mensagem: string;
        respostaAdmin: string | null;
    }>;
    findAll(): Promise<({
        morador: {
            nome: string;
            apto: string;
            bloco: string;
        };
    } & {
        id: string;
        createdAt: Date;
        status: string;
        moradorId: string;
        tipo: string;
        assunto: string;
        mensagem: string;
        respostaAdmin: string | null;
    })[]>;
    findByMorador(moradorId: string): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        moradorId: string;
        tipo: string;
        assunto: string;
        mensagem: string;
        respostaAdmin: string | null;
    }[]>;
    responder(id: string, respostaAdmin: string): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        moradorId: string;
        tipo: string;
        assunto: string;
        mensagem: string;
        respostaAdmin: string | null;
    }>;
}
