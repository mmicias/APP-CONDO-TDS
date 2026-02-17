import { OuvidoriaService } from './ouvidoria.service';
import { CreateOuvidoriaDto } from './dto/create-ouvidoria.dto';
export declare class OuvidoriaController {
    private readonly ouvidoriaService;
    constructor(ouvidoriaService: OuvidoriaService);
    create(createOuvidoriaDto: CreateOuvidoriaDto, req: any): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        moradorId: string;
        tipo: string;
        assunto: string;
        mensagem: string;
        respostaAdmin: string | null;
    }>;
    findAll(req: any): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        moradorId: string;
        tipo: string;
        assunto: string;
        mensagem: string;
        respostaAdmin: string | null;
    }[]>;
    findMyOrders(req: any): Promise<{
        id: string;
        createdAt: Date;
        status: string;
        moradorId: string;
        tipo: string;
        assunto: string;
        mensagem: string;
        respostaAdmin: string | null;
    }[]>;
    responder(id: string, resposta: string): Promise<{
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
